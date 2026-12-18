<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\Custom\Classes\HotelKurki\Accounting\RateBook;
use Espo\Custom\Classes\HotelKurki\KsaAccess;
use Espo\Custom\Classes\HotelKurki\RoomOccupancy;
use Espo\Custom\Hooks\CBooking\RoomChange;
use Espo\Custom\Hooks\CBooking\RoomLock;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\Custom\Classes\HotelKurki\VoucherStays;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * KSA Kurki Board: rooms of one hotel with the beds in use on a date, the bookings still waiting for a room,
 * and the click actions (allocate / move). Every change goes onto the booking, the voucher line and the voucher,
 * and is written to the Room Moves log. Prices of a voucher are never touched here.
 */
class KsaBoard
{
    public function __construct(private EntityManager $em, private Acl $acl, private RoomService $rooms, private User $user, private VoucherStays $stays, private RateBook $rates, private AgentLedger $ledger) {}

    private function guard(string $action = 'read'): void
    {
        if (!$this->acl->checkScope('CRoom', 'read') || !$this->acl->checkScope('CBooking', $action === 'edit' ? 'edit' : 'read')) {
            throw new Forbidden();
        }

        if (\Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($this->user) === 'Sub Admin') {
            throw new Forbidden('This screen is not given to a Sub Admin.');
        }

        if (!KsaAccess::allows($this->user, ['kb', 'cio'])) {
            throw new Forbidden('This screen is not given to your login.');
        }

        if ($action === 'edit' && !KsaAccess::may($this->em, $this->user)) {
            throw new Forbidden('Rooms are changed by the KSA team only.');
        }
    }

    /** GET HotelKurki/KsaBoard {hotelId?, date?} */
    public function getActionBoard(Request $request, Response $response): array
    {
        $this->guard();

        $hotels = [];

        foreach ($this->em->getRDBRepository('CHotel')->order('name')->find() as $h) {
            if ($this->em->getRDBRepository('CRoom')->where(['hotelId' => $h->getId()])->count() === 0) {
                continue;
            }

            $hotels[] = [
                'id' => $h->getId(), 'name' => (string) $h->get('name'),
                'city' => RoomOccupancy::cityOf((string) $h->get('city'), (string) $h->get('name')),
            ];
        }

        $hotelId = (string) ($request->getQueryParam('hotelId') ?? '');
        $date = (string) ($request->getQueryParam('date') ?? '');

        if ($date === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            $date = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        }

        if ($hotelId === '' && $hotels) {
            $hotelId = $hotels[0]['id'];
        }

        $out = ['hotels' => $hotels, 'hotelId' => $hotelId, 'date' => $date, 'rooms' => [], 'waiting' => []];

        if ($hotelId === '') {
            return $out;
        }

        $active = RoomService::ACTIVE_STATUSES;
        $bookingsByRoom = [];

        $hotelBookings = $this->em->getRDBRepository('CBooking')
            ->where(['hotelId' => $hotelId, 'bookingStatus' => $active, 'checkOut>' => $date])
            ->order('checkIn')->find();

        $known = [];

        foreach ($this->em->getRDBRepository('CRoom')->select(['id'])->where(['hotelId' => $hotelId])->find() as $kr) {
            $known[(string) $kr->getId()] = true;
        }

        foreach ($hotelBookings as $b) {
            $all = $this->rooms->roomIdsOf($b);
            $ids = array_values(array_filter($all, fn($i) => isset($known[$i])));

            if (!$ids) {
                // no room, or only rooms that no longer exist in this hotel: the booking must be given a room again
                $row = $this->bookingRow($b);
                $row['lost'] = count($all) > 0;
                $out['waiting'][] = $row;

                continue;
            }

            foreach ($ids as $rid) {
                $bookingsByRoom[$rid][] = $b;
            }
        }

        $list = $this->em->getRDBRepository('CRoom')->where(['hotelId' => $hotelId])->order('roomNumber')->find();
        $rooms = [];

        foreach ($list as $r) {
            $rooms[] = $r;
        }

        usort($rooms, fn($a, $b) => [(string) $a->get('floor'), (int) $a->get('roomNumber'), (string) $a->get('roomNumber')] <=> [(string) $b->get('floor'), (int) $b->get('roomNumber'), (string) $b->get('roomNumber')]);

        foreach ($rooms as $r) {
            $cap = max(1, (int) $r->get('bedCapacity'));
            $stays = [];
            $used = 0;
            $upcoming = 0;

            foreach ($bookingsByRoom[$r->getId()] ?? [] as $b) {
                if ((string) $b->get('checkIn') > $date) {
                    $upcoming++;

                    continue;
                }

                $row = $this->bookingRow($b);
                $beds = in_array((string) $b->get('sharingType'), RoomService::BED_SHARING, true) ? max(1, (int) $b->get('pax')) : $cap;
                $row['beds'] = min($beds, $cap);
                $used += $row['beds'];
                $stays[] = $row;
            }

            $status = (string) $r->get('roomStatus');
            $out['rooms'][] = [
                'id' => $r->getId(), 'number' => (string) $r->get('roomNumber'), 'floor' => (string) $r->get('floor'),
                'type' => (string) $r->get('roomType'), 'beds' => $cap, 'used' => min($used, $cap),
                'sharing' => (string) $r->get('sharingType'), 'status' => $status,
                'blocked' => in_array($status, ['Maintenance', 'Out of Order'], true),
                'dirty' => in_array($status, ['Needs Cleaning', 'Cleaning'], true),
                'stays' => $stays, 'upcoming' => $upcoming,
            ];
        }

        return $out;
    }

    private function bookingRow($b): array
    {
        $numbers = (string) $b->get('roomNumbers');

        return [
            'id' => $b->getId(), 'number' => (string) $b->get('bookingNumber'), 'name' => (string) $b->get('name'),
            'voucher' => (string) $b->get('voucherNo'), 'pax' => (int) $b->get('pax'), 'status' => (string) $b->get('bookingStatus'),
            'sharing' => (string) $b->get('sharingType'), 'in' => (string) $b->get('checkIn'), 'out' => (string) $b->get('checkOut'),
            'rooms' => $numbers, 'conf' => (string) $b->get('confirmationNumber'), 'agent' => (string) ($b->get('createdByName') ?? ''),
        ];
    }

    /** POST HotelKurki/KsaBoard/allocate {bookingId, roomIds: [..], force?} - the booking now uses exactly these rooms. */
    public function postActionAllocate(Request $request, Response $response): array
    {
        $this->guard('edit');

        $d = json_decode(json_encode((array) $request->getParsedBody()), true);
        $booking = $this->em->getEntityById('CBooking', (string) ($d['bookingId'] ?? ''));

        if (!$booking) {
            throw new BadRequest('Booking not found.');
        }

        if (!$this->acl->checkEntity($booking, 'edit')) {
            throw new Forbidden();
        }

        $status = (string) $booking->get('bookingStatus');

        if (!in_array($status, ['Pending', 'Confirmed', 'Checked In'], true)) {
            throw new BadRequest('Only a live booking can get rooms.');
        }

        $ids = array_values(array_unique(array_filter(array_map('strval', (array) ($d['roomIds'] ?? [])))));

        if (!$ids) {
            throw new BadRequest('Choose at least one room.');
        }

        $in = (string) $booking->get('checkIn');
        $out = (string) $booking->get('checkOut');
        $sharing = (string) $booking->get('sharingType');
        $pax = (int) $booking->get('pax');
        $capacity = 0;
        $numbers = [];
        $newRooms = [];

        foreach ($ids as $id) {
            $room = $this->em->getEntityById('CRoom', $id);

            if (!$room) {
                throw new BadRequest('Room not found.');
            }

            if ($booking->get('hotelId') && $room->get('hotelId') && (string) $booking->get('hotelId') !== (string) $room->get('hotelId')) {
                throw new BadRequest('Room ' . $room->get('roomNumber') . ' is in another hotel. Use Switch Hotel for that.');
            }

            if (in_array((string) $room->get('roomStatus'), ['Maintenance', 'Out of Order'], true)) {
                throw new BadRequest('Room ' . $room->get('roomNumber') . ' is blocked (' . $room->get('roomStatus') . ').');
            }

            $capacity += max(1, (int) $room->get('bedCapacity'));
            $numbers[] = (string) $room->get('roomNumber');
            $newRooms[] = $room;
        }

        $conflict = $this->rooms->findConflict($ids, $in, $out, $booking->getId(), $sharing, $pax);

        if ($conflict) {
            throw new BadRequest($conflict);
        }

        if (empty($d['force']) && !in_array($sharing, RoomService::BED_SHARING, true) && $capacity < $pax) {
            throw new BadRequest("These rooms have $capacity beds for $pax guests. Add another room.");
        }

        $oldIds = $this->rooms->roomIdsOf($booking);

        $booking->set('roomId', $ids[0]);
        $booking->set('roomNumbers', implode(', ', $numbers));

        // the board does its own logging and never touches a price: switch off the "edited the booking" hooks for this save
        RoomLock::$allow = true;
        RoomChange::$skip = true;

        try {
            $this->em->saveEntity($booking);
        } finally {
            RoomLock::$allow = false;
            RoomChange::$skip = false;
        }

        // the multi-room link follows: take away rooms no longer used, add the new ones
        $relation = $this->em->getRDBRepository('CBooking')->getRelation($booking, 'rooms');

        foreach (array_diff($oldIds, $ids) as $gone) {
            try {
                $relation->unrelateById($gone);
            } catch (\Throwable $e) {
            }
        }

        foreach ($newRooms as $room) {
            try {
                $relation->relate($room);
            } catch (\Throwable $e) {
            }
        }

        // old rooms of a guest who was really in the house need cleaning
        foreach (array_diff($oldIds, $ids) as $goneId) {
            $old = $this->em->getEntityById('CRoom', $goneId);
            $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

            if ($old && $status === 'Checked In' && $in <= $today && in_array((string) $old->get('roomStatus'), ['', 'Available', 'Occupied', 'Reserved'], true)) {
                $old->set('roomStatus', 'Needs Cleaning');
                $this->em->saveEntity($old);
            }
        }

        $this->rooms->refresh(array_merge($oldIds, $ids));

        $voucherText = $this->writeBack($booking);

        $from = [];

        foreach ($oldIds as $oid) {
            $o = $this->em->getEntityById('CRoom', $oid);
            $from[] = $o ? (string) $o->get('roomNumber') : '?';
        }

        $this->log($booking, $oldIds[0] ?? null, $ids[0], $oldIds ? 'KSA moved rooms' : 'KSA allocated rooms', 'Rooms ' . ($from ? implode(', ', $from) : 'none') . ' -> ' . implode(', ', $numbers) . '. ' . $voucherText);

        return ['ok' => true, 'rooms' => implode(', ', $numbers), 'confirmation' => (string) $booking->get('confirmationNumber'), 'voucher' => $voucherText];
    }


    /**
     * POST HotelKurki/KsaBoard/switchHotel {bookingId, hotelId, roomIds: [..], reason, note?}
     * The guests go to another hotel of the SAME city. The voucher keeps its selling price; the hotel line, its name
     * "(CHANGED FROM ...)", the confirmation number and the rooms follow, and the cost difference is worked out for accounts.
     */
    public function postActionSwitchHotel(Request $request, Response $response): array
    {
        $this->guard('edit');

        $d = json_decode(json_encode((array) $request->getParsedBody()), true);
        $booking = $this->em->getEntityById('CBooking', (string) ($d['bookingId'] ?? ''));

        if (!$booking) {
            throw new BadRequest('Booking not found.');
        }

        if (!in_array((string) $booking->get('bookingStatus'), ['Pending', 'Confirmed', 'Checked In'], true)) {
            throw new BadRequest('Only a live booking can be moved to another hotel.');
        }

        $newHotel = $this->em->getEntityById('CHotel', (string) ($d['hotelId'] ?? ''));
        $oldHotel = $booking->get('hotelId') ? $this->em->getEntityById('CHotel', (string) $booking->get('hotelId')) : null;

        if (!$newHotel || !$oldHotel || $newHotel->getId() === $oldHotel->getId()) {
            throw new BadRequest('Choose another hotel.');
        }

        $cityOld = RoomOccupancy::cityOf((string) $oldHotel->get('city'), (string) $oldHotel->get('name'));
        $cityNew = RoomOccupancy::cityOf((string) $newHotel->get('city'), (string) $newHotel->get('name'));

        if ($cityOld !== $cityNew) {
            throw new BadRequest("Guests are never moved between cities ($cityOld to $cityNew).");
        }

        $ids = array_values(array_unique(array_filter(array_map('strval', (array) ($d['roomIds'] ?? [])))));

        if (!$ids) {
            throw new BadRequest('Choose the rooms in the new hotel.');
        }

        $in = (string) $booking->get('checkIn');
        $out = (string) $booking->get('checkOut');
        $sharing = (string) $booking->get('sharingType');
        $pax = (int) $booking->get('pax');
        $capacity = 0;
        $numbers = [];
        $newRooms = [];

        foreach ($ids as $id) {
            $room = $this->em->getEntityById('CRoom', $id);

            if (!$room || (string) $room->get('hotelId') !== $newHotel->getId()) {
                throw new BadRequest('Every room must be in ' . $newHotel->get('name') . '.');
            }

            if (in_array((string) $room->get('roomStatus'), ['Maintenance', 'Out of Order'], true)) {
                throw new BadRequest('Room ' . $room->get('roomNumber') . ' is blocked.');
            }

            $capacity += max(1, (int) $room->get('bedCapacity'));
            $numbers[] = (string) $room->get('roomNumber');
            $newRooms[] = $room;
        }

        $conflict = $this->rooms->findConflict($ids, $in, $out, $booking->getId(), $sharing, $pax);

        if ($conflict) {
            throw new BadRequest($conflict);
        }

        if (!in_array($sharing, RoomService::BED_SHARING, true) && $capacity < $pax) {
            throw new BadRequest("These rooms have $capacity beds for $pax guests. Add another room.");
        }

        $reasons = ['full' => 'NO SPACE', 'upgrade' => 'UPGRADE', 'request' => 'GUEST REQUEST', 'other' => 'OTHER'];
        $reasonKey = (string) ($d['reason'] ?? 'full');
        $reasonText = $reasons[$reasonKey] ?? 'OTHER';
        $oldName = (string) $oldHotel->get('name');
        $newName = (string) $newHotel->get('name');
        $oldIds = $this->rooms->roomIdsOf($booking);
        $oldNumbers = [];

        foreach ($oldIds as $oid) {
            $o = $this->em->getEntityById('CRoom', $oid);
            $oldNumbers[] = $o ? (string) $o->get('roomNumber') : '?';
        }

        $stay = $this->em->getRDBRepository('CVoucherStay')->where(['hkBookingId' => $booking->getId()])->findOne();
        $voucher = $stay ? $this->em->getEntityById('CHotelVoucher', (string) $stay->get('voucherId')) : null;
        $label = $voucher ? (string) $voucher->get('name') : (string) $booking->get('bookingNumber');

        $text = sprintf(
            'HOTEL CHANGED: %s - guests moved from %s to %s (%s to %s), %s. Rooms: %s. Price unchanged.',
            $label, $oldName, $newName, substr($in, 0, 10), substr($out, 0, 10), strtolower($reasonText), implode(', ', $numbers)
        );

        if (trim((string) ($d['note'] ?? '')) !== '') {
            $text .= ' Note: ' . trim((string) $d['note']);
        }

        /* the booking: new hotel, new rooms, new confirmation number */
        $booking->set([
            'hotelId' => $newHotel->getId(), 'roomId' => $ids[0], 'roomNumbers' => implode(', ', $numbers),
            'confirmationNumber' => '', 'notes' => trim($text . "\n" . (string) $booking->get('notes')),
        ]);

        RoomLock::$allow = true;
        RoomChange::$skip = true;

        try {
            $this->em->saveEntity($booking);
        } finally {
            RoomLock::$allow = false;
            RoomChange::$skip = false;
        }

        $relation = $this->em->getRDBRepository('CBooking')->getRelation($booking, 'rooms');

        foreach ($oldIds as $gone) {
            try {
                $relation->unrelateById($gone);
            } catch (\Throwable $e) {
            }
        }

        foreach ($newRooms as $room) {
            try {
                $relation->relate($room);
            } catch (\Throwable $e) {
            }
        }

        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

        foreach ($oldIds as $goneId) {
            $old = $this->em->getEntityById('CRoom', $goneId);

            if ($old && (string) $booking->get('bookingStatus') === 'Checked In' && $in <= $today && in_array((string) $old->get('roomStatus'), ['', 'Available', 'Occupied', 'Reserved'], true)) {
                $old->set('roomStatus', 'Needs Cleaning');
                $this->em->saveEntity($old);
            }
        }

        $this->rooms->refresh(array_merge($oldIds, $ids));

        $fresh = $this->em->getEntityById('CBooking', $booking->getId()) ?? $booking;
        $costNote = 'No voucher line linked.';

        if ($stay && $voucher) {
            $costNote = $this->switchVoucher($voucher, $stay, $fresh, $newHotel, $oldName, $reasonText, $text);
        }

        $this->log($fresh, $oldIds[0] ?? null, $ids[0], 'KSA changed hotel (' . strtolower($reasonText) . ')', $text . ' ' . $costNote);
        $this->notify($text . ' ' . $costNote . ' (Agent: ' . ($voucher ? (string) $voucher->get('agentName') : '-') . ')');

        return ['ok' => true, 'hotel' => $newName, 'rooms' => implode(', ', $numbers), 'confirmation' => (string) $fresh->get('confirmationNumber'), 'voucher' => $label, 'cost' => $costNote];
    }

    /** Voucher line and voucher follow the move: name with the bracket, hotel, confirmation, rooms; selling stays, cost is worked out. */
    private function switchVoucher(\Espo\ORM\Entity $voucher, \Espo\ORM\Entity $stay, \Espo\ORM\Entity $booking, \Espo\ORM\Entity $newHotel, string $oldName, string $reason, string $text): string
    {
        $in = substr((string) $stay->get('checkIn'), 0, 10);
        $out = substr((string) $stay->get('checkOut'), 0, 10);
        $oldCost = (float) $stay->get('rateBuying');
        $newCost = $oldCost;
        $message = 'Hotel cost unchanged (no cost rate found for the new hotel; the admin was told to check it).';

        try {
            $agent = $this->ledger->agentByName((string) $voucher->get('agentName'), false);
            $direct = !$agent || $agent->get('name') === AgentLedger::DIRECT;
            $ctx = [
                'agentId' => $direct ? null : (string) $agent->getId(),
                'customerType' => $direct ? 'Direct' : 'Sale Agent',
                'package' => (string) $voucher->get('packageName'),
                'meal' => (string) ($stay->get('meal') ?: 'RO'),
            ];
            $buy = (string) ($voucher->get('buyCurrency') ?: 'SAR');
            $nights = $this->rates->stay($newHotel->getId(), 'Cost', $in, $out, (string) $stay->get('roomType'), $ctx);

            if ($nights) {
                $total = 0.0;

                foreach ($nights as $n) {
                    $total += (float) ($n['currency'] === $buy ? $n['rate'] : 0);
                }

                if ($total > 0) {
                    $newCost = round($total / count($nights), 2);
                    $diff = round(($newCost - $oldCost) * count($nights), 2);
                    $message = sprintf('Hotel cost %s per night -> %s per night (%s %s for the stay, %s).', $oldCost, $newCost, $diff >= 0 ? '+' : '', $diff, $buy);
                }
            }
        } catch (\Throwable $e) {
        }

        $name = $newHotel->get('name') . ' (CHANGED FROM ' . $oldName . ' - ' . $reason . ')';

        $stay->set([
            'hotelId' => $newHotel->getId(), 'name' => $name, 'confirmationNo' => (string) $booking->get('confirmationNumber'),
            'roomNumbers' => (string) $booking->get('roomNumbers'), 'rateBuying' => $newCost,
        ]);
        $this->em->saveEntity($stay);

        $fresh = $this->em->getEntityById('CHotelVoucher', $voucher->getId());
        $desc = trim($text . "\n" . (string) $voucher->get('description'));
        $fresh->set(['accommodation' => $this->stays->toJson($voucher->getId()), 'description' => $desc]);
        $this->em->saveEntity($fresh, ['skipHooks' => true]);

        $this->writeBack($booking);

        return $message;
    }

    private function notify(string $text): void
    {
        foreach ($this->em->getRDBRepository('User')->where(['isActive' => true, 'type' => ['admin', 'regular']])->find() as $u) {
            $n = $this->em->getNewEntity('Notification');
            $n->set(['type' => 'Message', 'userId' => $u->getId(), 'message' => $text]);
            $this->em->saveEntity($n);
        }
    }

    /** Room numbers and confirmation go onto the voucher line and the voucher, so the voucher shows the same as the board. */
    private function writeBack(\Espo\ORM\Entity $booking): string
    {
        $fresh = $this->em->getEntityById('CBooking', $booking->getId()) ?? $booking;
        $stay = $this->em->getRDBRepository('CVoucherStay')->where(['hkBookingId' => $fresh->getId()])->findOne();

        if (!$stay) {
            return 'No voucher line linked.';
        }

        $stay->set(['roomNumbers' => (string) $fresh->get('roomNumbers'), 'confirmationNo' => (string) $fresh->get('confirmationNumber')]);
        $this->em->saveEntity($stay, ['skipHooks' => true]);

        $voucher = $this->em->getEntityById('CHotelVoucher', (string) $stay->get('voucherId'));

        if (!$voucher) {
            return 'Voucher line updated.';
        }

        $house = [];
        $conf = [];

        foreach ($this->em->getRDBRepository('CVoucherStay')->where(['voucherId' => $voucher->getId()])->order('checkIn')->find() as $s) {
            if ((string) $s->get('hkBookingId') === '') {
                continue;
            }

            $house[] = $s;

            if ((string) $s->get('confirmationNo') !== '') {
                $conf[] = (string) $s->get('confirmationNo');
            }
        }

        $parts = [];

        foreach ($house as $s) {
            if ((string) $s->get('roomNumbers') !== '') {
                $parts[] = count($house) > 1 ? $s->get('name') . ': ' . $s->get('roomNumbers') : (string) $s->get('roomNumbers');
            }
        }

        $voucher->set(['hkRooms' => implode(' | ', $parts), 'hkConfirmation' => implode(', ', array_unique($conf))]);
        $this->em->saveEntity($voucher, ['skipHooks' => true]);

        return 'Voucher ' . $voucher->get('name') . ' updated.';
    }

    private function log(\Espo\ORM\Entity $booking, ?string $fromId, ?string $toId, string $reason, string $notes): void
    {
        $from = $fromId ? $this->em->getEntityById('CRoom', $fromId) : null;
        $to = $toId ? $this->em->getEntityById('CRoom', $toId) : null;
        $m = $this->em->getNewEntity('CRoomMove');
        $m->set([
            'name' => sprintf('%s: %s to %s', $booking->get('bookingNumber'), $from ? $from->get('roomNumber') : '-', $to ? $to->get('roomNumber') : '-'),
            'bookingId' => $booking->getId(),
            'fromRoomId' => $from ? $from->getId() : null,
            'toRoomId' => $to ? $to->getId() : null,
            'moveDate' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'),
            'reason' => $reason,
            'notes' => trim($notes . ' (by ' . ($this->user->get('name') ?: $this->user->get('userName')) . ')'),
            'difference' => 0, 'differenceCurrency' => 'SAR',
        ]);
        $this->em->saveEntity($m);
    }
}
