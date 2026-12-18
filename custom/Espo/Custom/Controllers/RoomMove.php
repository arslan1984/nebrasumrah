<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\KsaAccess;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\Custom\Hooks\CBooking\RoomLock;
use Espo\Entities\User;
use Espo\Custom\Hooks\CBooking\RoomChange;
use Espo\ORM\EntityManager;

/** POST HotelKurki/RoomMove {bookingId, roomId, moveDate?, reason?, notes?, newRate?} - moves a guest to another room inside the stay and fixes the bill. */
class RoomMove
{
    public function __construct(private EntityManager $em, private Acl $acl, private RoomService $rooms, private User $user) {}

    public function postActionMove(Request $request): array
    {
        if (!KsaAccess::may($this->em, $this->user)) throw new Forbidden('Rooms are changed by the KSA team only.');

        $d = json_decode(json_encode((array) $request->getParsedBody()), true);

        $booking = $this->em->getEntityById('CBooking', (string) ($d['bookingId'] ?? ''));
        if (!$booking) throw new BadRequest('Booking not found.');
        if (!$this->acl->checkEntity($booking, 'edit')) throw new Forbidden();

        $status = (string) $booking->get('bookingStatus');
        if (!in_array($status, ['Confirmed', 'Checked In', 'Pending'], true)) {
            throw new BadRequest('Only a live booking can be moved.');
        }

        $newRoom = $this->em->getEntityById('CRoom', (string) ($d['roomId'] ?? ''));
        if (!$newRoom) throw new BadRequest('Choose the new room.');

        $oldRoomId = (string) $booking->get('roomId');
        if ($oldRoomId === $newRoom->getId()) throw new BadRequest('The guest is already in this room.');

        $in = (string) $booking->get('checkIn');
        $out = (string) $booking->get('checkOut');
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $date = (string) ($d['moveDate'] ?? '') ?: max($today, $in);

        if ($date < $in || $date >= $out) {
            throw new BadRequest("Move date must be from $in to the day before $out.");
        }
        if ($booking->get('hotelId') && $newRoom->get('hotelId') && $booking->get('hotelId') !== $newRoom->get('hotelId')) {
            throw new BadRequest('The new room is in another hotel.');
        }

        $conflict = $this->rooms->findConflict([$newRoom->getId()], $date, $out, $booking->getId(), (string) $booking->get('sharingType'), (int) $booking->get('pax'));
        if ($conflict) throw new BadRequest($conflict);

        $oldRoom = $oldRoomId ? $this->em->getEntityById('CRoom', $oldRoomId) : null;

        $days = fn(string $a, string $b) => (int) (new \DateTime($a))->diff(new \DateTime($b))->days;
        $before = $days($in, $date);
        $after = $days($date, $out);

        $oldRate = (float) $booking->get('roomRate');
        if ($oldRate <= 0 && $oldRoom) $oldRate = (float) $oldRoom->get('roomRate');
        $newRate = (float) $newRoom->get('roomRate'); // the booking rate always follows the room's price list rate
        if ($newRate <= 0) $newRate = $oldRate;
        $nights = $days($in, $out);

        $diff = round(($newRate - $oldRate) * $after, 2);
        $cur = (string) ($booking->get('totalAmountCurrency') ?: 'PKR');

        $booking->set('roomId', $newRoom->getId());
        // keep the printed "Room No" text in step with the real room
        $oldNo = $oldRoom ? trim((string) $oldRoom->get('roomNumber')) : '';
        $nums = array_values(array_filter(array_map('trim', explode(',', (string) $booking->get('roomNumbers')))));
        $nums = array_map(fn($n) => $n === $oldNo ? (string) $newRoom->get('roomNumber') : $n, $nums);
        if (!in_array((string) $newRoom->get('roomNumber'), $nums, true)) $nums[] = (string) $newRoom->get('roomNumber');
        $booking->set('roomNumbers', implode(', ', array_unique($nums)));
        // total = room rate x nights + adjustment, so the adjustment keeps old nights at the old rate
        $wanted = (float) $booking->get('totalAmount') + $diff;
        $booking->set('roomRate', $newRate);
        $booking->set('roomRateCurrency', $cur);
        $booking->set('moveAdjustment', round($wanted - $newRate * $nights, 2));
        $booking->set('moveAdjustmentCurrency', $cur);
        $booking->set('totalAmountCurrency', $cur);
        RoomChange::$skip = true;
        RoomLock::$allow = true;
        try { $this->em->saveEntity($booking); } finally { RoomChange::$skip = false; RoomLock::$allow = false; }

        // the old room is dirty only if the guest was really in it
        if ($oldRoom && $status === 'Checked In' && $date <= $today) {
            $fresh = $this->em->getEntityById('CRoom', $oldRoom->getId());
            if (in_array((string) $fresh->get('roomStatus'), ['', 'Available', 'Occupied', 'Reserved'], true)) {
                $fresh->set('roomStatus', 'Needs Cleaning');
                $this->em->saveEntity($fresh);
            }
        }
        $this->rooms->refresh([$newRoom->getId()]);

        $m = $this->em->getNewEntity('CRoomMove');
        $m->set([
            'name' => sprintf('%s: %s to %s', $booking->get('bookingNumber'), $oldRoom ? $oldRoom->get('roomNumber') : '-', $newRoom->get('roomNumber')),
            'bookingId' => $booking->getId(),
            'fromRoomId' => $oldRoom ? $oldRoom->getId() : null,
            'toRoomId' => $newRoom->getId(),
            'moveDate' => $date,
            'reason' => (string) ($d['reason'] ?? 'Guest request'),
            'notes' => (string) ($d['notes'] ?? ''),
            'nightsBefore' => $before,
            'nightsAfter' => $after,
            'rateBefore' => $oldRate, 'rateBeforeCurrency' => $cur,
            'rateAfter' => $newRate, 'rateAfterCurrency' => $cur,
            'difference' => $diff, 'differenceCurrency' => $cur,
        ]);
        $this->em->saveEntity($m);

        return ['ok' => true, 'difference' => $diff, 'total' => (float) $booking->get('totalAmount'), 'newRate' => $newRate, 'nightsAfter' => $after];
    }
}
