<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * A Hotel Voucher drives the Hotel Kurki bookings. Every hotel line of the voucher that is a Hotel Kurki hotel
 * (Hotel Kurki's own hotel, see HouseHotels) has its own booking:
 *
 *   Approved        -> booking Confirmed, dates synced, free rooms assigned automatically, confirmation number given
 *   Draft / Pending -> booking Pending (nothing is created for a line that has no booking yet)
 *   Cancelled       -> booking Cancelled and its rooms become free again
 *
 * The booking linked to the voucher belongs to the line at its hotel; the other Hotel Kurki lines (for example a second
 * Makkah hotel) get a booking of their own, made from the linked one. The confirmation number and the room numbers
 * are written back to every hotel line (screen and print). Bookings that are already Checked In / Checked Out /
 * No Show are never touched.
 */
class VoucherBookingSync
{
    public static bool $running = false;

    private string $lastError = '';

    public function __construct(private EntityManager $entityManager, private RoomService $rooms, private VoucherAccounts $accounts) {}

    public function sync(Entity $voucher): void
    {
        if (self::$running) {
            return;
        }

        self::$running = true;

        try {
            $this->run($voucher);
            $this->accounts->refresh((string) $voucher->getId());
        } catch (\Throwable $e) {
            $this->remember($voucher, ['hkMessage' => 'Booking could not be updated: ' . $e->getMessage()]);
        } finally {
            self::$running = false;
        }
    }

    private function hasRooms(string $hotelId): bool
    {
        return HouseHotels::isHouse($this->entityManager, $hotelId);
    }

    private function run(Entity $voucher): void
    {
        $linked = $voucher->get('bookingId') ? $this->entityManager->getEntityById('CBooking', (string) $voucher->get('bookingId')) : null;
        $stays = [];

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $voucher->getId()])->order('checkIn')->find() as $s) {
            $stays[] = $s;
        }

        foreach ($stays as $s) {
            $hid = HouseHotels::hotelIdOf($this->entityManager, (string) $s->get('hotelId'), (string) $s->get('name'));

            if ($hid !== '' && $hid !== (string) $s->get('hotelId')) {
                $s->set('hotelId', $hid);
                VoucherAccounts::$suspend = true;

                try {
                    $this->entityManager->saveEntity($s, ['skipHooks' => true]);
                } finally {
                    VoucherAccounts::$suspend = false;
                }
            }
        }

        $house = array_values(array_filter($stays, fn(Entity $s) => $this->hasRooms((string) $s->get('hotelId'))));

        VoucherAccounts::$suspend = true;

        try {
            foreach ($stays as $s) {
                $flag = in_array($s->getId(), array_map(fn($h) => $h->getId(), $house), true);

                if ((bool) $s->get('inHouse') !== $flag) {
                    $s->set('inHouse', $flag);
                    $this->entityManager->saveEntity($s, ['skipHooks' => true]);
                }
            }
        } finally {
            VoucherAccounts::$suspend = false;
        }

        if (!$house) {
            $this->remember($voucher, [
                'hkConfirmation' => $linked ? (string) $linked->get('confirmationNumber') : '', 'hkRooms' => $linked ? (string) $linked->get('roomNumbers') : '',
                'hkStatus' => $linked ? (string) $linked->get('bookingStatus') : '',
                'hkMessage' => 'BOOK THE HOTEL BY HAND: no rooms are set up in Hotel Kurki for the hotel(s) of this voucher, so no room or confirmation number was assigned. The voucher is saved and can be posted; enter the confirmation number on the hotel line.',
            ]);

            return;
        }

        /* the linked booking belongs to the line at its hotel (otherwise to the first Hotel Kurki line) */
        $claim = null;

        if ($linked) {
            foreach ($house as $s) {
                if ((string) $linked->get('hotelId') !== '' && (string) $s->get('hotelId') === (string) $linked->get('hotelId')) {
                    $claim = $s;
                    break;
                }
            }

            $claim = $claim ?: $house[0];
        }

        $status = (string) $voucher->get('status');
        $confirmations = [];
        $roomsText = [];
        $messages = [];

        $houseIds = array_map(fn($h) => $h->getId(), $house);

        foreach ($stays as $s) {
            if (!in_array($s->getId(), $houseIds, true)) {
                $messages[] = $s->get('name') . ': BOOK THE HOTEL BY HAND (no rooms set up in Hotel Kurki for this hotel); enter its confirmation number on the hotel line.';
            }
        }
        $bookingStatus = '';
        $firstBooking = null;

        foreach ($house as $s) {
            $isClaim = $claim && $s->getId() === $claim->getId();
            $booking = $isClaim ? $linked : null;

            if (!$booking && (string) $s->get('hkBookingId') !== '') {
                $booking = $this->entityManager->getEntityById('CBooking', (string) $s->get('hkBookingId'));
            }

            if (!$booking) {
                if ($status !== 'Approved') {
                    $messages[] = $s->get('name') . ': no booking yet (it is made when the voucher is Approved).';

                    continue;
                }

                $booking = $this->newBooking($voucher, $linked, $s);

                if (!$booking) {
                    $messages[] = $s->get('name') . ': booking could not be created' . ($this->lastError !== '' ? ' (' . $this->lastError . ')' : '') . '.';

                    continue;
                }
            }

            $firstBooking = $firstBooking ?: $booking;

            [$conf, $rooms, $msg] = $this->apply($voucher, $s, $booking);

            if ($conf !== '') {
                $confirmations[] = $conf;
            }

            if ($rooms !== '') {
                $roomsText[] = count($house) > 1 ? $s->get('name') . ': ' . $rooms : $rooms;
            }

            if ($msg !== '') {
                $messages[] = (count($house) > 1 ? $s->get('name') . ': ' : '') . $msg;
            }

            if ($isClaim || $bookingStatus === '') {
                $bookingStatus = (string) $booking->get('bookingStatus');
            }
        }

        $label = ['Approved' => 'Voucher approved: bookings confirmed', 'Cancelled' => 'Voucher cancelled: bookings cancelled, rooms released'][$status]
            ?? 'Voucher not approved yet: bookings are Pending';

        if (preg_match_all('/^HOTEL CHANGED:.*$/m', (string) $voucher->get('description'), $mm) && $mm[0]) {
            $messages = array_merge(array_map('trim', $mm[0]), $messages);
        }

        $messages = array_values(array_unique($messages));

        $this->remember($voucher, [
            'bookingId' => $linked ? (string) $linked->getId() : ($firstBooking ? (string) $firstBooking->getId() : null),
            'hkConfirmation' => implode(', ', array_unique($confirmations)),
            'hkRooms' => implode(' | ', $roomsText),
            'hkStatus' => $bookingStatus,
            'hkMessage' => $messages ? implode("\n", $messages) : $label . ($roomsText ? '.' : ' (no rooms assigned yet).'),
        ]);
    }

    /**
     * Guests in the room(s) of this line. A male / female sharing line holds its own beds (applySharing sets that);
     * a family or private line holds everybody else of the voucher at that hotel and those dates.
     */
    private function paxOfLine(Entity $voucher, Entity $stay): int
    {
        $total = (int) $voucher->get('pax');

        if (in_array((string) $stay->get('sharing'), RoomService::BED_SHARING, true)) {
            return $total;
        }

        $inBeds = 0;

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where([
            'voucherId' => (string) $voucher->getId(), 'hotelId' => (string) $stay->get('hotelId'),
            'checkIn' => $stay->get('checkIn'), 'checkOut' => $stay->get('checkOut'),
        ])->find() as $other) {
            if ($other->getId() !== $stay->getId() && in_array((string) $other->get('sharing'), RoomService::BED_SHARING, true)) {
                $inBeds += (int) $other->get('beds');
            }
        }

        return max(1, $total - $inBeds);
    }

    /** Sharing Type of the voucher line -> booking sharing type and bed count (the bookings are what the room screens read). */
    private function applySharing(Entity $stay, Entity $booking): void
    {
        $map = ['Family' => 'Family Sharing', 'Male Sharing' => 'Male Sharing', 'Female Sharing' => 'Female Sharing', 'Private (Whole Room)' => 'No Sharing'];
        $sh = (string) $stay->get('sharing');

        if ($sh === '' || !isset($map[$sh])) {
            return;
        }

        $booking->set('sharingType', $map[$sh]);

        if (in_array($sh, RoomService::BED_SHARING, true) && (int) $stay->get('beds') > 0) {
            $booking->set('pax', (int) $stay->get('beds'));
        }
    }

    /** A booking of its own for a further Hotel Kurki hotel line, made from the booking linked to the voucher. */
    private function newBooking(Entity $voucher, ?Entity $linked, Entity $stay): ?Entity
    {
        $this->lastError = '';

        if (!$stay->get('checkIn') || !$stay->get('checkOut')) {
            $this->lastError = 'no dates';

            return null;
        }

        $booking = $this->entityManager->getNewEntity('CBooking');
        $booking->set([
            'hotelId' => $stay->get('hotelId'),
            'checkIn' => $stay->get('checkIn'),
            'checkOut' => $stay->get('checkOut'),
            'bookingStatus' => 'Pending',
            'pax' => (int) $voucher->get('pax') ?: ($linked ? (int) $linked->get('pax') : 1) ?: 1,
            'sharingType' => $linked ? ((string) $linked->get('sharingType') ?: 'No Sharing') : 'No Sharing',
            'voucherNo' => (string) $voucher->get('name'),
            'name' => trim((string) $voucher->get('familyHead')) ?: (string) $voucher->get('name'),
            'package' => (string) $voucher->get('packageName'),
            'sector' => (string) $voucher->get('sector'),
        ]);

        if ($linked) {
            foreach (['guestId', 'contactNumber', 'passportRef', 'assignedUserId'] as $k) {
                if ($linked->get($k)) {
                    $booking->set($k, $linked->get($k));
                }
            }
        }

        try {
            $this->entityManager->saveEntity($booking);
        } catch (\Throwable $e) {
            $this->lastError = $e->getMessage();

            return null;
        }

        return $booking;
    }

    /** Puts the voucher status and the line's hotel / dates on the booking, assigns rooms, returns [confirmation, rooms, message]. */
    private function apply(Entity $voucher, Entity $stay, Entity $booking): array
    {
        $hotelId = (string) $stay->get('hotelId');
        $status = (string) $voucher->get('status');
        $target = ['Approved' => 'Confirmed', 'Cancelled' => 'Cancelled'][$status] ?? 'Pending';
        $current = (string) $booking->get('bookingStatus');
        $touchable = in_array($current, ['', 'Pending', 'Confirmed', 'Cancelled'], true);
        $message = '';

        if ($touchable) {
            $booking->set('hotelId', $hotelId);
            $booking->set('bookingStatus', $target);

            if ($stay->get('checkIn') && $stay->get('checkOut')) {
                $booking->set('checkIn', $stay->get('checkIn'));
                $booking->set('checkOut', $stay->get('checkOut'));
            }

            if ((int) $voucher->get('pax') > 0) {
                $booking->set('pax', $this->paxOfLine($voucher, $stay));
            }

            $this->copyInfo($voucher, $booking);
            $this->applySharing($stay, $booking);

            try {
                $this->entityManager->saveEntity($booking);
            } catch (\Throwable $e) {
                $message = 'Booking not updated: ' . $e->getMessage();
                $booking = $this->entityManager->getEntityById('CBooking', (string) $booking->getId()) ?? $booking;
            }
        }

        if ($touchable && $target === 'Confirmed' && $message === '' && !$this->rooms->roomIdsOf($booking)) {
            $beds = (int) $voucher->get('beds') ?: (int) $voucher->get('pax') ?: (int) $booking->get('pax');

            if (in_array((string) $stay->get('sharing'), RoomService::BED_SHARING, true) && (int) $stay->get('beds') > 0) {
                $beds = (int) $stay->get('beds');
            } elseif ((string) $stay->get('sharing') === 'Family') {
                $beds = max($beds, 1); // a family takes a whole room: suggest() picks a fully empty one
            }

            $free = $this->rooms->suggest($hotelId, (string) $booking->get('checkIn'), (string) $booking->get('checkOut'), $beds, (string) $booking->get('sharingType'));

            if ($free) {
                $booking->set('roomId', $free[0]->getId());
                $booking->set('roomNumbers', implode(', ', array_map(fn($r) => (string) $r->get('roomNumber'), $free)));

                try {
                    $this->entityManager->saveEntity($booking);

                    $relation = $this->entityManager->getRDBRepository('CBooking')->getRelation($booking, 'rooms');

                    foreach ($free as $room) {
                        try {
                            $relation->relate($room);
                        } catch (\Throwable $e) {
                            // already related
                        }
                    }
                } catch (\Throwable $e) {
                    $message = 'Rooms not assigned: ' . $e->getMessage();
                }
            } else {
                $moved = $voucher->get('adminOverride') ? null : $this->moveToAlternative($voucher, $stay, $booking, $beds);

                if ($moved !== null) {
                    $message = $moved;
                    $booking = $this->entityManager->getEntityById('CBooking', (string) $booking->getId()) ?? $booking;
                } else {
                    $message = 'ASSIGN ROOM BY HAND: no free room for these dates and ' . $beds . ' beds' . ($voucher->get('adminOverride') ? ' (admin allowed this voucher).' : '.') . ' Open the booking and choose the room manually.';
                }
            }
        }

        /* the alert stays on the voucher for as long as the booking carries the "hotel changed" line */
        if ($message === '' && preg_match('/^HOTEL CHANGED:.*$/m', (string) $booking->get('notes'), $m)) {
            $message = trim($m[0]);
        }

        $this->rooms->refresh($this->rooms->roomIdsOf($booking));
        $booking = $this->entityManager->getEntityById('CBooking', (string) $booking->getId()) ?? $booking;

        if ($touchable) {
            $this->syncGuests($voucher, $booking);
        }

        $confirmation = (string) $booking->get('confirmationNumber');
        $roomNumbers = (string) $booking->get('roomNumbers');

        VoucherAccounts::$suspend = true;

        try {
            $fresh = $this->entityManager->getEntityById('CVoucherStay', (string) $stay->getId());

            if ($fresh) {
                $fresh->set(['confirmationNo' => $confirmation, 'roomNumbers' => $roomNumbers, 'hkBookingId' => (string) $booking->getId()]);
                $this->entityManager->saveEntity($fresh, ['skipHooks' => true]);
            }
        } finally {
            VoucherAccounts::$suspend = false;
        }

        return [$confirmation, $roomNumbers, $message];
    }

    private function flightText(Entity $v, string $pre, string $dep, string $arr): string
    {
        $raw = trim((string) $v->get($pre . 'Flight'));

        if (stripos($raw, 'Flight:') !== false || stripos($raw, 'Sector:') !== false) {
            return $raw;
        }

        $fmt = fn($d) => $d ? date('d-M H:i', strtotime((string) $d . ' UTC')) : '';
        $parts = [];
        $f = trim($raw . ' ' . trim((string) $v->get($pre . 'FlightNo')));

        if ($f !== '') {
            $parts[] = 'Flight: ' . $f;
        }

        if ((string) $v->get($pre . 'Sector') !== '') {
            $parts[] = 'Sector: ' . $v->get($pre . 'Sector');
        }

        if ($v->get($dep)) {
            $parts[] = 'Departure: ' . $fmt($v->get($dep));
        }

        if ($v->get($arr)) {
            $parts[] = 'Arrival: ' . $fmt($v->get($arr));
        }

        return implode(' | ', $parts);
    }

    /** Same person? Equal ignoring case / spacing, or one name inside the other, or at least 75% alike (spelling variants). */
    private function sameName(string $a, string $b): bool
    {
        $n = fn(string $x) => trim(preg_replace('/\s+/', ' ', mb_strtoupper($x)));
        $a = $n($a);
        $b = $n($b);

        if ($a === '' || $b === '' || $a === $b || str_contains($a, $b) || str_contains($b, $a)) {
            return true;
        }

        similar_text($a, $b, $pct);

        return $pct >= 75;
    }

    /** The guest record (CGuest) of a person: found by passport, else by name, else created. */
    private function guestOf(string $name, string $passport, array $extra = []): ?Entity
    {
        $name = trim($name);
        $passport = trim($passport);

        if ($name === '' && $passport === '') {
            return null;
        }

        $repo = $this->entityManager->getRDBRepository('CGuest');
        $guest = null;

        if ($passport !== '') {
            /* the same passport is the same person only when the name agrees too: a mistyped passport must never take over somebody else's record */
            foreach ($repo->where(['passportNumber' => $passport])->find() as $cand) {
                if ($name === '' || $this->sameName((string) $cand->get('name'), $name)) {
                    $guest = $cand;
                    break;
                }
            }
        } elseif ($name !== '') {
            /* no passport typed: the name alone is not enough to merge two people, so only a guest without any passport is reused */
            foreach ($repo->where(['name' => $name])->find() as $cand) {
                if (trim((string) $cand->get('passportNumber')) === '') {
                    $guest = $cand;
                    break;
                }
            }
        }

        if (!$guest) {
            $guest = $this->entityManager->getNewEntity('CGuest');
            $guest->set(['name' => $name ?: $passport, 'passportNumber' => $passport] + $extra);
            $this->entityManager->saveEntity($guest);
        }

        return $guest;
    }

    /** Everything the voucher knows goes onto the booking: guest, passport, package, sector, flights, transport. */
    private function copyInfo(Entity $voucher, Entity $booking): void
    {
        $set = function (string $k, $v) use ($booking): void {
            if ($v !== null && $v !== '' && $v !== 0) {
                $booking->set($k, $v);
            }
        };

        $head = trim((string) $voucher->get('familyHead'));
        $passport = trim((string) $voucher->get('passportNo'));
        try {
            $guest = $this->guestOf($head, $passport);
        } catch (\Throwable $e) {
            $guest = null;
        }

        if ($guest) {
            $booking->set('guestId', $guest->getId());
        }

        $set('hotelVoucherId', (string) $voucher->getId());
        $set('passportRef', $passport);
        $set('voucherNo', (string) ($voucher->get('manualNo') ?: $voucher->get('name')));
        $set('package', (string) $voucher->get('packageName'));
        $set('sector', (string) $voucher->get('sector'));
        $set('guestCount', (int) $voucher->get('pax'));
        $set('departureFlight', $this->flightText($voucher, 'departure', 'depDepartureAt', 'depArrivalAt'));
        $set('returnFlight', $this->flightText($voucher, 'return', 'retDepartureAt', 'retArrivalAt'));

        $rows = json_decode((string) $voucher->get('transportRows'), true);
        $rows = is_array($rows) ? array_values(array_filter($rows, fn($r) => is_array($r))) : [];
        $name = (string) $voucher->get('transporterName');
        $type = (string) $voucher->get('transportType');
        $lines = [];

        foreach ($rows as $r) {
            $name = $name !== '' ? $name : trim((string) ($r['supplierName'] ?? ''));
            $type = $type !== '' ? $type : trim((string) ($r['vehicleType'] ?? ''));
            $line = trim(($r['serviceType'] ?? '') . ': ' . ($r['route'] ?? '') . ($r['travelDate'] ?? '' ? ' (' . substr((string) $r['travelDate'], 0, 10) . ')' : '') . (($r['confirmed'] ?? '') === 'Yes' ? ' - confirmed' : ''), ' :');

            if ($line !== '') {
                $lines[] = $line;
            }
        }

        $set('transporterName', $name);
        $set('transporterType', $type);
        $set('transportDescription', $lines ? implode("\n", $lines) : (string) $voucher->get('transportDescription'));

        $notes = trim((string) $booking->get('notes'));

        if (preg_match_all('/^HOTEL CHANGED:.*$/m', (string) $voucher->get('description'), $mm) && $mm[0] && !str_contains($notes, 'HOTEL CHANGED:')) {
            $booking->set('notes', trim(implode("\n", $mm[0]) . "\n" . $notes));
            $notes = trim((string) $booking->get('notes'));
        }

        if ($notes === '' || str_starts_with($notes, 'Hotel Voucher ')) {
            $booking->set('notes', 'Hotel Voucher ' . $voucher->get('name') . "\nAgent: " . $voucher->get('agentName') . "\nFamily Head: " . $head
                . "\nPAX: " . (int) $voucher->get('pax') . ' (A:' . (int) $voucher->get('adults') . ',C:' . (int) $voucher->get('children') . ',I:' . (int) $voucher->get('infants') . ',Beds=' . (int) $voucher->get('beds') . ')');
        }
    }

    /** Every mutamer of the voucher is a guest of the booking. */
    private function syncGuests(Entity $voucher, Entity $booking): void
    {
        $rows = json_decode((string) $voucher->get('mutamers'), true);

        if (!is_array($rows) || !$rows) {
            return;
        }

        try {
            $relation = $this->entityManager->getRDBRepository('CBooking')->getRelation($booking, 'guests');
            $serial = 0;

            $numbers = [];

            foreach ($this->entityManager->getRDBRepository('CBooking')->where(['hotelVoucherId' => (string) $voucher->getId()])->find() as $b) {
                $numbers[] = (string) $b->get('bookingNumber');
            }

            $numbers = implode(', ', array_filter(array_unique($numbers)));
            $headIndex = 0;

            foreach ($rows as $i => $r) {
                if (is_array($r) && !empty($r['head'])) {
                    $headIndex = $i;
                    break;
                }
            }

            $rowKeys = array_keys($rows);

            foreach ($rows as $r) {
                $serial++;

                if (!is_array($r)) {
                    continue;
                }

                $guest = $this->guestOf((string) ($r['name'] ?? ''), (string) ($r['passport'] ?? ''), [
                    'gender' => (string) ($r['gender'] ?? ''), 'paxType' => (string) ($r['paxType'] ?? 'Adult'), 'bed' => (string) ($r['bed'] ?? 'Yes'),
                    'groupNo' => (string) ($r['groupNo'] ?? ''), 'serialNo' => $serial,
                ]);

                if ($guest && !$relation->isRelated($guest)) {
                    $relation->relate($guest);
                }

                if ($guest) {
                    $guest->set([
                        'hotelVoucherId' => (string) $voucher->getId(),
                        'voucherNo' => (string) $voucher->get('name'),
                        'bookingNo' => $numbers,
                        'familyHead' => (string) $voucher->get('familyHead'),
                        'agentName' => (string) $voucher->get('agentName'),
                        'isHead' => ($rowKeys[$serial - 1] ?? null) === $headIndex,
                        'serialNo' => $serial,
                        'groupNo' => (string) ($r['groupNo'] ?? $guest->get('groupNo')),
                    ]);

                    $this->entityManager->saveEntity($guest, ['skipHooks' => true]);
                }
            }
        } catch (\Throwable $e) {
            // guests are optional
        }
    }

    /**
     * The hotel is full for these dates: moves the stay to another free Hotel Kurki hotel of the same city, updates the booking
     * and the voucher line, leaves a note and alerts the users. Returns the alert text, or null when no hotel has room.
     */
    private function moveToAlternative(Entity $voucher, Entity $stay, Entity $booking, int $beds): ?string
    {
        try {
            $from = $this->entityManager->getEntityById('CHotel', (string) $stay->get('hotelId'));
            $city = RoomOccupancy::cityOf((string) ($from?->get('city')), (string) ($from?->get('name')));
            $in = (string) $booking->get('checkIn');
            $out = (string) $booking->get('checkOut');
            $target = null;
            $free = [];

            foreach ($this->entityManager->getRDBRepository('CHotel')->order('name')->find() as $h) {
                if ($h->getId() === (string) $stay->get('hotelId') || !$this->hasRooms((string) $h->getId())
                    || RoomOccupancy::cityOf((string) $h->get('city'), (string) $h->get('name')) !== $city) {
                    continue;
                }

                $rooms = $this->rooms->suggest((string) $h->getId(), $in, $out, $beds, (string) $booking->get('sharingType'));

                if ($rooms) {
                    $target = $h;
                    $free = $rooms;
                    break;
                }
            }

            if (!$target) {
                return null;
            }

            $text = sprintf(
                'HOTEL CHANGED: %s - guests moved from %s to %s (%s to %s) because %s is fully booked. Rooms: %s.',
                (string) $voucher->get('name'),
                (string) ($from?->get('name') ?? $stay->get('name')),
                (string) $target->get('name'),
                substr($in, 0, 10),
                substr($out, 0, 10),
                (string) ($from?->get('name') ?? 'the hotel'),
                implode(', ', array_map(fn($r) => (string) $r->get('roomNumber'), $free))
            );

            $booking->set('hotelId', $target->getId());
            $booking->set('roomId', $free[0]->getId());
            $booking->set('roomNumbers', implode(', ', array_map(fn($r) => (string) $r->get('roomNumber'), $free)));
            $booking->set('notes', trim($text . "\n" . (string) $booking->get('notes')));
            $this->entityManager->saveEntity($booking);

            $relation = $this->entityManager->getRDBRepository('CBooking')->getRelation($booking, 'rooms');

            foreach ($free as $room) {
                try {
                    $relation->relate($room);
                } catch (\Throwable $e) {
                    // already related
                }
            }

            /* the voucher line follows the booking (rates of the new hotel are applied by the line's own hooks) */
            $stay->set(['hotelId' => $target->getId(), 'name' => (string) $target->get('name')]);
            $this->entityManager->saveEntity($stay);

            $this->alert($voucher, $booking, $text);

            return $text;
        } catch (\Throwable $e) {
            return null;
        }
    }

    /** A notification for every active user, so everybody (and the agent\'s desk) sees that the hotel was changed. */
    private function alert(Entity $voucher, Entity $booking, string $text): void
    {
        $users = $this->entityManager->getRDBRepository('User')->where(['isActive' => true, 'type' => ['admin', 'regular']])->find();

        foreach ($users as $user) {
            $n = $this->entityManager->getNewEntity('Notification');
            $n->set(['type' => 'System', 'userId' => $user->getId(), 'message' => $text . ' (Agent: ' . (string) $voucher->get('agentName') . ', booking ' . (string) $booking->get('bookingNumber') . ')']);
            $this->entityManager->saveEntity($n);
        }
    }

    private function remember(Entity $voucher, array $values): void
    {
        $fresh = $this->entityManager->getEntityById('CHotelVoucher', (string) $voucher->getId());

        if (!$fresh) {
            return;
        }

        $fresh->set($values);

        if ($fresh->isAttributeChanged('bookingId') || $fresh->isAttributeChanged('hkConfirmation') || $fresh->isAttributeChanged('hkRooms') || $fresh->isAttributeChanged('hkStatus') || $fresh->isAttributeChanged('hkMessage')) {
            $this->entityManager->saveEntity($fresh, ['skipHooks' => true]);
        }

        $voucher->set($values);
    }
}
