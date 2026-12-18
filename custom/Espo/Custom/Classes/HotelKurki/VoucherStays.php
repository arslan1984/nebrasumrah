<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Exceptions\BadRequest;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Keeps the hotel lines (CVoucherStay) of a voucher in step with the Accommodation table
 * of the voucher form (rows kept as JSON in the "accommodation" field).
 */
class VoucherStays
{
    public function __construct(private EntityManager $entityManager, private VoucherAccounts $accounts) {}

    /** Accommodation table -> hotel lines. Rows removed from the table are removed here too. */
    public function sync(Entity $voucher): void
    {
        $rows = json_decode((string) $voucher->get('accommodation'), true);

        if (!is_array($rows)) {
            return;
        }

        $repo = $this->entityManager->getRDBRepository('CVoucherStay');
        $existing = [];

        foreach ($repo->where(['voucherId' => $voucher->getId()])->find() as $stay) {
            $existing[$stay->getId()] = $stay;
        }

        VoucherAccounts::$suspend = true;

        try {
            $keep = [];

            foreach ($rows as $row) {
                $name = trim((string) ($row['hotelName'] ?? ''));
                $in = (string) ($row['checkIn'] ?? '');
                $out = (string) ($row['checkOut'] ?? '');

                if ($name === '' && $in === '' && $out === '') {
                    continue;
                }

                if ($name === '' || $in === '' || $out === '') {
                    throw new BadRequest('Each hotel needs a name, a check-in and a check-out date.');
                }

                if (strtotime(substr($out, 0, 10)) <= strtotime(substr($in, 0, 10))) {
                    throw new BadRequest('Check-out must be after check-in for "' . $name . '" (' . substr($in, 0, 10) . ' to ' . substr($out, 0, 10) . ').');
                }

                $id = (string) ($row['id'] ?? '');
                $stay = ($id !== '' && isset($existing[$id])) ? $existing[$id] : $this->entityManager->getNewEntity('CVoucherStay');

                $hotelId = (string) ($row['hotelId'] ?? '');

                if ($hotelId === '' || !$this->entityManager->getEntityById('CHotel', $hotelId)) {
                    $hotel = $this->entityManager->getRDBRepository('CHotel')->where(['name' => $name])->findOne();
                    $hotelId = $hotel ? $hotel->getId() : '';
                }

                $stay->set([
                    'voucherId' => $voucher->getId(),
                    'hotelId' => $hotelId !== '' ? $hotelId : null,
                    'name' => $name,
                    'city' => (string) ($row['city'] ?? ''),
                    'description' => (string) ($row['hotelNote'] ?? ''),
                    'brn' => (string) ($row['brn'] ?? ''),
                    'view' => (string) ($row['view'] ?? ''),
                    'meal' => in_array(($row['meal'] ?? ''), ['RO', 'BB', 'HB', 'FB'], true) ? $row['meal'] : 'RO',
                    'confirmationNo' => (string) ($row['confirmationNo'] ?? ''),
                    'roomType' => (string) ($row['roomType'] ?? ''),
                    'rooms' => max(1, (int) ($row['rooms'] ?? 1)),
                    'sharing' => in_array(($row['sharing'] ?? ''), ['Private (Whole Room)', 'Family', 'Male Sharing', 'Female Sharing'], true) ? $row['sharing'] : '',
                    'beds' => max(0, (int) ($row['beds'] ?? 0)),
                    'checkIn' => substr($in, 0, 10),
                    'checkOut' => substr($out, 0, 10),
                    'rateSelling' => ($row['rateSelling'] ?? '') === '' ? 0 : (float) $row['rateSelling'],
                    'rateBuying' => ($row['rateBuying'] ?? '') === '' ? 0 : (float) $row['rateBuying'],
                ]);

                $this->entityManager->saveEntity($stay);
                $keep[$stay->getId()] = true;
            }

            foreach ($existing as $id => $stay) {
                if (!isset($keep[$id])) {
                    $this->entityManager->removeEntity($stay);
                }
            }
        } finally {
            VoucherAccounts::$suspend = false;
        }

        $this->accounts->refresh($voucher->getId());
    }

    /** Hotel lines -> JSON rows for the Accommodation table. */
    public function toJson(string $voucherId): string
    {
        $rows = [];

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $voucherId])->order('checkIn')->find() as $s) {
            $rows[] = [
                'id' => $s->getId(), 'hotelId' => (string) $s->get('hotelId'), 'hotelName' => (string) $s->get('name'),
                'city' => (string) $s->get('city'), 'hotelNote' => (string) $s->get('description'), 'brn' => (string) $s->get('brn'), 'view' => (string) $s->get('view'), 'meal' => (string) $s->get('meal'),
                'confirmationNo' => (string) $s->get('confirmationNo'), 'roomNumbers' => (string) $s->get('roomNumbers'), 'inHouse' => (bool) $s->get('inHouse'), 'roomType' => (string) $s->get('roomType'),
                'rooms' => (int) $s->get('rooms'), 'sharing' => (string) $s->get('sharing'), 'beds' => (int) $s->get('beds') ?: '', 'checkIn' => (string) $s->get('checkIn'), 'checkOut' => (string) $s->get('checkOut'),
                'rateSelling' => (float) $s->get('rateSelling') ?: '', 'rateBuying' => (float) $s->get('rateBuying') ?: '',
            ];
        }

        return $rows ? json_encode($rows, JSON_UNESCAPED_UNICODE) : '';
    }
}
