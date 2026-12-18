<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\EntityManager;

/**
 * Room state of a day (default today), worked out from the bookings - the single source for the dashboard cards,
 * their list filters and the availability page.
 *   blocked   : room status Maintenance / Out of Order
 *   cleaning  : room status Cleaning / Needs Cleaning
 *   occupied  : Checked In, or a Confirmed booking whose stay started before the day
 *   reserved  : Confirmed booking arriving on the day, or a Pending booking covering the day
 *   available : everything else
 */
class RoomOccupancy
{
    public const STATES = ['available', 'occupied', 'reserved', 'cleaning', 'blocked'];

    public function __construct(private EntityManager $entityManager, private RoomService $rooms) {}

    public static function cityOf(string $city, string $name): string
    {
        $t = strtolower($city . ' ' . $name);

        if (preg_match('/mak|mec/', $t)) {
            return 'Makkah';
        }

        if (preg_match('/madin|medin|hamouda|nebras/', $t)) {
            return 'Madinah';
        }

        return 'Other';
    }

    /** @return array{state: array<string, string[]>, hotel: array<string, string>, city: array<string, string>} room ids per state */
    public function states(?string $day = null): array
    {
        $day = $day ?: (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $cities = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->find() as $h) {
            $cities[$h->getId()] = self::cityOf((string) $h->get('city'), (string) $h->get('name'));
        }

        $held = [];

        $bookings = $this->entityManager->getRDBRepository('CBooking')->where([
            'bookingStatus' => RoomService::ACTIVE_STATUSES,
            'checkIn<=' => $day,
            'checkOut>=' => $day,
        ])->find();

        foreach ($bookings as $b) {
            $status = (string) $b->get('bookingStatus');
            $in = substr((string) $b->get('checkIn'), 0, 10);
            $out = substr((string) $b->get('checkOut'), 0, 10);

            if ($status === 'Checked In') {
                $kind = 'occupied';
            } elseif ($out <= $day) {
                continue; // leaves today, never checked in
            } elseif ($status === 'Confirmed') {
                $kind = $in < $day ? 'occupied' : 'reserved';
            } else {
                $kind = 'reserved';
            }

            foreach ($this->rooms->roomIdsOf($b) as $rid) {
                if (($held[$rid] ?? '') !== 'occupied') {
                    $held[$rid] = $kind;
                }
            }
        }

        $state = array_fill_keys(self::STATES, []);
        $hotel = [];
        $city = [];

        foreach ($this->entityManager->getRDBRepository('CRoom')->select(['id', 'hotelId', 'roomStatus'])->find() as $r) {
            $id = (string) $r->getId();
            $rs = (string) $r->get('roomStatus');
            $hotel[$id] = (string) $r->get('hotelId');
            $city[$id] = $cities[$hotel[$id]] ?? 'Other';

            if (in_array($rs, ['Maintenance', 'Out of Order'], true)) {
                $s = 'blocked';
            } elseif (in_array($rs, ['Cleaning', 'Needs Cleaning'], true)) {
                $s = 'cleaning';
            } else {
                $s = $held[$id] ?? 'available';
            }

            $state[$s][] = $id;
        }

        return ['state' => $state, 'hotel' => $hotel, 'city' => $city];
    }

    /**
     * Writes today's state into the stored room status, so the Status column and its filter agree with the
     * bed counts. Cleaning / Maintenance / Out of Order are never touched. One UPDATE per state.
     */
    public function syncStored(): int
    {
        $st = $this->states()['state'];
        $target = [];

        foreach (['available' => 'Available', 'occupied' => 'Occupied', 'reserved' => 'Reserved'] as $k => $label) {
            foreach ($st[$k] as $id) {
                $target[(string) $id] = $label;
            }
        }

        $change = [];

        foreach ($this->entityManager->getRDBRepository('CRoom')->select(['id', 'roomStatus'])->find() as $r) {
            $cur = (string) $r->get('roomStatus');
            $id = (string) $r->getId();

            if (!isset($target[$id]) || !in_array($cur, ['', 'Available', 'Occupied', 'Reserved'], true) || $cur === $target[$id]) {
                continue;
            }

            $change[$target[$id]][] = $id;
        }

        $n = 0;

        foreach ($change as $label => $ids) {
            $q = \Espo\ORM\Query\UpdateBuilder::create()->in('CRoom')->set(['roomStatus' => $label])->where(['id' => $ids])->build();
            $this->entityManager->getQueryExecutor()->execute($q);
            $n += count($ids);
        }

        return $n;
    }
}
