<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Room availability and room status.
 *
 * A room is taken by every booking with status Pending, Confirmed or Checked In
 * for the dates of its stay. It is free again from the check-out date, so the next
 * guest may check in on the day the previous guest checks out.
 */
class RoomService
{
    public const ACTIVE_STATUSES = ['Pending', 'Confirmed', 'Checked In'];

    public function __construct(private EntityManager $entityManager) {}


    public const BED_SHARING = ['Male Sharing', 'Female Sharing'];

    /** All active bookings overlapping a period in a room (direct link and the multi-room link). @return Entity[] */
    public function overlapping(Entity $room, array $where): array
    {
        $found = [];

        foreach ($this->entityManager->getRDBRepository('CBooking')->where(array_merge($where, ['roomId' => $room->getId()]))->find() as $b) {
            $found[$b->getId()] = $b;
        }

        try {
            foreach ($this->entityManager->getRDBRepository('CRoom')->getRelation($room, 'bookingsMulti')->where($where)->find() as $b) {
                $found[$b->getId()] = $b;
            }
        } catch (\Throwable $e) {
            // link not available
        }

        return array_values($found);
    }

    /** Beds in use in a room (and the gender of the group) for a period. @return array{used: int, kind: string, mixed: bool, count: int} */
    public function bedsInUse(Entity $room, array $where): array
    {
        $used = 0;
        $kinds = [];
        $list = $this->overlapping($room, $where);

        foreach ($list as $b) {
            $k = (string) $b->get('sharingType');
            $kinds[$k] = true;
            $used += in_array($k, self::BED_SHARING, true) ? max(1, (int) $b->get('pax')) : max(1, (int) $room->get('bedCapacity'));
        }

        $kind = count($kinds) === 1 ? (string) array_key_first($kinds) : '';

        return ['used' => $used, 'kind' => $kind, 'mixed' => count($kinds) > 1, 'count' => count($list)];
    }

    /** Spare beds when this bed-sharing group may join the room, otherwise null. */
    public function canShare(Entity $room, array $where, string $sharingType, int $pax): ?int
    {
        if (!in_array($sharingType, self::BED_SHARING, true) || $pax < 1) {
            return null;
        }

        $u = $this->bedsInUse($room, $where);
        $cap = (int) $room->get('bedCapacity');

        if ($u['count'] === 0 || $u['mixed'] || $u['kind'] !== $sharingType) {
            return null;
        }

        $spare = $cap - $u['used'];

        return $spare >= $pax ? $spare : null;
    }

    /** Message when one of the rooms is already taken in that period, otherwise null. */
    public function findConflict(array $roomIds, ?string $checkIn, ?string $checkOut, ?string $exceptBookingId, string $sharingType = '', int $pax = 0): ?string
    {
        if (!$roomIds || !$checkIn || !$checkOut) {
            return null;
        }

        foreach (array_unique($roomIds) as $roomId) {
            $room = $this->entityManager->getEntityById('CRoom', (string) $roomId);

            if (!$room) {
                continue;
            }

            $where = [
                'bookingStatus' => self::ACTIVE_STATUSES,
                'checkIn<' => $checkOut,
                'checkOut>' => $checkIn,
            ];

            if ($exceptBookingId) {
                $where['id!='] = $exceptBookingId;
            }

            if ($this->canShare($room, $where, $sharingType, $pax) !== null) {
                continue; // gender sharing: the room still has beds for this group
            }

            $booking = $this->firstBooking($room, $where);

            if ($booking) {
                return sprintf(
                    'Room %s is already booked from %s to %s (%s). It is free again after check-out.',
                    (string) $room->get('roomNumber'),
                    (string) $booking->get('checkIn'),
                    (string) $booking->get('checkOut'),
                    (string) $booking->get('bookingNumber')
                );
            }
        }

        $held = $this->heldRooms($checkIn, $checkOut);

        foreach (array_unique($roomIds) as $roomId) {
            if (isset($held[(string) $roomId])) {
                $h = $held[(string) $roomId];
                $room = $this->entityManager->getEntityById('CRoom', (string) $roomId);

                return sprintf('Room %s is held from %s to %s for UB# %s. It is free again if that booking is cancelled or changed.', $room ? (string) $room->get('roomNumber') : (string) $roomId, $h['in'], $h['out'], $h['ub']);
            }
        }

        return null;
    }

    /**
     * HKHOLD190: rooms held by Umrah bookings that are at the UB stage (no confirmation number yet), room id => [ub number, in, out].
     * A hold ends when the booking leaves UB (UV issued, cancelled, expired), so it is read live from the bookings themselves.
     *
     * @return array<string, array{ub: string, in: string, out: string}>
     */
    public function heldRooms(?string $in, ?string $out, string $exceptPkg = ''): array
    {
        $map = [];

        if (!$in || !$out) {
            return $map;
        }

        try {
            $where = ['stage' => 'UB', 'status!=' => ['Cancelled', 'Expired'], 'flowStatus!=' => ['Cancelled', 'Expired'], 'spaceHold*' => '%roomIds%'];

            if ($exceptPkg !== '') {
                $where['id!='] = $exceptPkg;
            }

            foreach ($this->entityManager->getRDBRepository('CPackageBooking')->where($where)->find() as $b) {
                $d = json_decode((string) $b->get('spaceHold'), true);

                foreach (is_array($d) ? ($d['lines'] ?? []) : [] as $l) {
                    if (($l['state'] ?? '') !== 'Held' || (string) ($l['in'] ?? '') >= $out || (string) ($l['out'] ?? '') <= $in) {
                        continue;
                    }

                    foreach ((array) ($l['roomIds'] ?? []) as $rid) {
                        $map[(string) $rid] = ['ub' => (string) $b->get('name'), 'in' => (string) $l['in'], 'out' => (string) $l['out']];
                    }
                }
            }
        } catch (\Throwable $x) {
            return [];
        }

        return $map;
    }

    /**
     * Free rooms of the hotel for the dates that together have enough beds.
     * Rooms made for this kind of group (Male / Female / Gender sharing) come first.
     *
     * @return Entity[]
     */
    public function suggest(string $hotelId, ?string $checkIn, ?string $checkOut, int $beds, string $sharingType = '', string $exceptPkg = ''): array
    {
        if ($hotelId === '' || $beds < 1 || !$checkIn || !$checkOut) {
            return [];
        }

        $free = [];
        $partial = [];
        $held = $this->heldRooms($checkIn, $checkOut, $exceptPkg); // HKHOLD190: space held for a UB is not offered to anybody else

        foreach ($this->entityManager->getRDBRepository('CRoom')->where(['hotelId' => $hotelId])->find() as $room) {
            if (isset($held[$room->getId()])) {
                continue;
            }

            if (in_array((string) $room->get('roomStatus'), ['Maintenance', 'Out of Order', 'Cleaning'], true)) {
                continue;
            }

            if ((int) $room->get('bedCapacity') < 1) {
                continue;
            }

            $period = ['bookingStatus' => self::ACTIVE_STATUSES, 'checkIn<' => $checkOut, 'checkOut>' => $checkIn];

            if ($this->firstBooking($room, $period)) {
                $spare = $this->canShare($room, $period, $sharingType, $beds);

                if ($spare !== null) {
                    $partial[$room->getId()] = $spare; // same-gender group already here, beds left
                    $free[] = $room;
                }

                continue;
            }

            $free[] = $room;
        }

        if (!$free) {
            return [];
        }

        $kind = fn(Entity $r): int => ($sharingType !== '' && (string) $r->get('sharingType') === $sharingType) ? 0 : 1;
        $capacity = fn(Entity $r): int => $partial[$r->getId()] ?? (int) $r->get('bedCapacity');
        $number = fn(Entity $r): string => (string) $r->get('roomNumber');

        // one room that fits everybody, with the fewest spare beds
        $single = array_values(array_filter($free, fn(Entity $r) => $capacity($r) >= $beds));

        if ($single) {
            $part = fn(Entity $r): int => isset($partial[$r->getId()]) ? 0 : 1; // fill a half-full room of the same gender first
            usort($single, fn($a, $b) => [$part($a), $kind($a), $capacity($a), $number($a)] <=> [$part($b), $kind($b), $capacity($b), $number($b)]);

            return [$single[0]];
        }

        // otherwise several rooms, biggest first, until everybody has a bed
        usort($free, fn($a, $b) => [$kind($a), -$capacity($a), $number($a)] <=> [$kind($b), -$capacity($b), $number($b)]);

        $picked = [];
        $total = 0;

        foreach ($free as $room) {
            if ($total >= $beds) {
                break;
            }

            $picked[] = $room;
            $total += $capacity($room);
        }

        // not enough free beds: leave it to a person
        return $total >= $beds ? $picked : [];
    }

    /** Sets Occupied / Reserved / Available on the rooms from their bookings. */
    public function refresh(array $roomIds): void
    {
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

        foreach (array_unique(array_filter(array_map('strval', $roomIds))) as $roomId) {
            $room = $this->entityManager->getEntityById('CRoom', $roomId);

            if (!$room) {
                continue;
            }

            $current = (string) $room->get('roomStatus');

            // never overwrite Cleaning / Maintenance / Out of Order
            if (!in_array($current, ['', 'Available', 'Occupied', 'Reserved'], true)) {
                continue;
            }

            $occupied = (bool) $this->firstBooking($room, ['bookingStatus' => 'Checked In']);

            $reserved = !$occupied && $this->firstBooking($room, [
                'bookingStatus' => ['Pending', 'Confirmed'],
                'checkOut>=' => $today,
            ]);

            $status = $occupied ? 'Occupied' : ($reserved ? 'Reserved' : 'Available');

            if ($status !== $current) {
                $room->set('roomStatus', $status);
                $this->entityManager->saveEntity($room);
            }
        }
    }

    /** All room ids of a booking: the "room" link, the "rooms" link, or what the form sends. */
    public function roomIdsOf(Entity $booking): array
    {
        $ids = [];

        if ($booking->get('roomId')) {
            $ids[] = (string) $booking->get('roomId');
        }

        $multi = $booking->has('roomsIds') ? $booking->get('roomsIds') : null;

        if (is_array($multi)) {
            $ids = array_merge($ids, array_map('strval', $multi));
        } elseif (!$booking->isNew() && $booking->hasRelation('rooms')) {
            try {
                $rooms = $this->entityManager->getRDBRepository('CBooking')->getRelation($booking, 'rooms')->select(['id'])->find();

                foreach ($rooms as $room) {
                    $ids[] = (string) $room->getId();
                }
            } catch (\Throwable $e) {
                // link not available
            }
        }

        return array_values(array_unique($ids));
    }

    private function firstBooking(Entity $room, array $where): ?Entity
    {
        $direct = $this->entityManager
            ->getRDBRepository('CBooking')
            ->where(array_merge($where, ['roomId' => $room->getId()]))
            ->findOne();

        if ($direct) {
            return $direct;
        }

        try {
            return $this->entityManager
                ->getRDBRepository('CRoom')
                ->getRelation($room, 'bookingsMulti')
                ->where($where)
                ->findOne();
        } catch (\Throwable $e) {
            return null;
        }
    }
}
