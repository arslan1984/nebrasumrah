<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * A voucher for a Hotel Kurki hotel (a hotel that has rooms) cannot be confirmed when the hotel is full for those dates.
 *  - another hotel of the same city has room: the voucher stays Pending and carries a PROPOSAL (every available hotel
 *    with price difference and distance). Staff accept one (or reject) from the voucher; nothing is posted or booked before.
 *  - no hotel of the city has room: the voucher cannot be made. Only the admin can allow it ("Admin allowed - hotel full").
 */
class VoucherAvailability
{
    public function __construct(private EntityManager $entityManager, private RoomService $rooms, private User $user, private HotelFallback $fallback) {}

    public function check(Entity $voucher): void
    {
        $changedOverride = $voucher->isAttributeChanged('adminOverride');

        if ($changedOverride && $voucher->get('adminOverride') && !$this->user->isAdmin()) {
            throw new Forbidden('Only the admin can allow a voucher for a full hotel.');
        }

        if ($voucher->get('adminOverride') || (string) $voucher->get('status') === 'Cancelled') {
            return;
        }

        if (!$voucher->isNew() && !$voucher->isAttributeChanged('accommodation') && !$voucher->isAttributeChanged('status')) {
            return;
        }

        $rows = json_decode((string) $voucher->get('accommodation'), true);

        if (!is_array($rows)) {
            return;
        }

        $booking = $voucher->get('bookingId') ? $this->entityManager->getEntityById('CBooking', (string) $voucher->get('bookingId')) : null;
        $beds = max(1, (int) $voucher->get('beds') ?: (int) $voucher->get('pax'));
        $items = [];

        foreach ($rows as $row) {
            if (($row['on'] ?? true) === false) {
                continue;
            }

            $name = trim((string) ($row['hotelName'] ?? ''));
            $in = substr((string) ($row['checkIn'] ?? ''), 0, 10);
            $out = substr((string) ($row['checkOut'] ?? ''), 0, 10);

            if ($name === '' || $in === '' || $out === '' || strtotime($out) <= strtotime($in)) {
                continue;
            }

            $hotelId = (string) ($row['hotelId'] ?? '');
            $hotel = $hotelId !== '' ? $this->entityManager->getEntityById('CHotel', $hotelId) : null;

            if (!$hotel) {
                $hotel = $this->entityManager->getRDBRepository('CHotel')->where(['name' => $name])->findOne();
            }

            if (!$hotel || !HouseHotels::isHouse($this->entityManager, $hotel->getId())) {
                continue; // not a Hotel Kurki hotel
            }

            /* this voucher's own booking already holds rooms in this hotel */
            if ($booking && (string) $booking->get('hotelId') === $hotel->getId() && $this->rooms->roomIdsOf($booking)) {
                continue;
            }

            if ($this->rooms->suggest($hotel->getId(), $in, $out, $beds)) {
                continue;
            }

            $roomType = (string) ($row['roomType'] ?? '');
            $meal = (string) ($row['meal'] ?? 'RO');
            $originalRate = ($row['rateSelling'] ?? '') !== '' ? (float) $row['rateSelling']
                : (float) ($this->fallback->sellingRate($voucher, $hotel->getId(), $in, $out, $roomType, $meal, (string) ($voucher->get('sellCurrency') ?: 'PKR')) ?? 0);

            $options = $this->fallback->options($voucher, $hotel->getId(), $in, $out, $beds, $roomType, $meal, $originalRate);

            if (!$options) {
                throw new BadRequest(
                    'NO ROOMS AVAILABLE at "' . $hotel->get('name') . '" from ' . $in . ' to ' . $out . ' for ' . $beds
                    . ' beds, and no other hotel in the same city has room. This voucher cannot be made. Please contact the admin; only the admin can allow it, and then the room must be assigned by hand.'
                );
            }

            $items[] = [
                'rowId' => (string) ($row['id'] ?? ''),
                'hotelId' => $hotel->getId(),
                'hotelName' => (string) $hotel->get('name'),
                'checkIn' => $in,
                'checkOut' => $out,
                'beds' => $beds,
                'originalRate' => $originalRate,
                'currency' => (string) ($voucher->get('sellCurrency') ?: 'PKR'),
                'options' => $options,
                'done' => false,
            ];
        }

        $old = json_decode((string) $voucher->get('hotelProposal'), true);

        if (!$items) {
            /* nothing is full any more (for example the hotel was changed by hand): the open proposal is withdrawn */
            if (is_array($old) && ($old['status'] ?? '') === 'open') {
                $old['status'] = 'withdrawn';
                $voucher->set('hotelProposal', json_encode($old, JSON_UNESCAPED_UNICODE));
            }

            return;
        }

        $wanted = (string) $voucher->get('status');
        $wanted = ($wanted === 'Pending' && is_array($old) && ($old['status'] ?? '') === 'open') ? (string) ($old['wanted'] ?? 'Approved') : $wanted;

        $voucher->set('hotelProposal', json_encode([
            'status' => 'open',
            'wanted' => in_array($wanted, ['Approved', 'Pending', 'Draft'], true) ? $wanted : 'Approved',
            'createdAt' => date('Y-m-d H:i:s'),
            'items' => $items,
        ], JSON_UNESCAPED_UNICODE));

        if ((string) $voucher->get('status') === 'Approved') {
            $voucher->set('status', 'Pending');
        }

        $signature = md5(json_encode(array_map(fn($i) => [$i['hotelId'], $i['checkIn'], $i['checkOut']], $items)));

        if (!is_array($old) || ($old['status'] ?? '') !== 'open' || ($old['signature'] ?? '') !== $signature) {
            $this->fallback->alertStaff($voucher, sprintf(
                'HOTEL FULL: voucher %s (%s) - %s is fully booked for %s to %s. %d other hotel(s) in the same city have room: open the voucher to see price and distance and accept one.',
                (string) $voucher->get('name'),
                (string) $voucher->get('agentName'),
                $items[0]['hotelName'],
                $items[0]['checkIn'],
                $items[0]['checkOut'],
                count($items[0]['options'])
            ));
            $decoded = json_decode((string) $voucher->get('hotelProposal'), true);
            $decoded['signature'] = $signature;
            $voucher->set('hotelProposal', json_encode($decoded, JSON_UNESCAPED_UNICODE));
        }
    }
}
