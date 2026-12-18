<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * HKHOLD190: space held in the Kurki for an Umrah booking at the UB stage. No confirmation number is made here:
 * the number comes with the Travel Voucher (TV), after the UV. A hold is the room ids the Kurki found free for the
 * booking's hotels and dates; RoomService::suggest / findConflict keep every other booking away from them.
 */
class UbHold
{
    public function __construct(private EntityManager $em, private RoomService $rooms) {}

    /** a booking holds space only while it is a live UB */
    public static function live(Entity $b): bool
    {
        return (string) $b->get('stage') === 'UB'
            && !in_array((string) $b->get('status'), ['Cancelled', 'Expired'], true)
            && !in_array((string) $b->get('flowStatus'), ['Cancelled', 'Expired'], true);
    }

    /** beds of the booking: everybody except infants */
    public function beds(Entity $b): int
    {
        $pax = json_decode((string) $b->get('passengers'), true);
        $n = 0;

        foreach (is_array($pax) ? $pax : [] as $p) {
            if (is_array($p) && ($p['type'] ?? 'Adult') !== 'Infant') {
                $n++;
            }
        }

        return $n;
    }

    private function trip($pkg): ?array
    {
        $key = $pkg ? (string) $pkg->get('umrahKey') : '';

        if ($key === '' || !str_contains($key, '|')) {
            return null;
        }

        try {
            $plan = \Espo\Custom\Classes\HotelKurki\Umrah\Pricer::load($this->em);
        } catch (\Throwable $x) {
            return null;
        }

        foreach ($plan['groups'] ?? [] as $g) {
            if ((string) ($g['id'] ?? '') === explode('|', $key)[0] && is_array($g['trip'] ?? null)) {
                return $g['trip'] + ['mkFirst' => 0];
            }
        }

        return null;
    }

    /** the hotel stays of the booking, worked out the same way as the Travel Voucher does later. @return array<int, array{name: string, city: string, in: string, out: string}> */
    public function plan(Entity $b): array
    {
        $pkg = $b->get('packageId') ? $this->em->getEntityById('CPackage', (string) $b->get('packageId')) : null;

        if (!$pkg) {
            return [];
        }

        $out = json_decode((string) $pkg->get('outbound'), true);
        $leg = is_array($out) && $out ? $out[0] : [];
        $cursor = (string) ($leg['arrDate'] ?? '') ?: (string) $pkg->get('departureDate');
        $cursor = $cursor !== '' ? substr($cursor, 0, 10) : '';

        if ($cursor === '') {
            return [];
        }

        $trip = $this->trip($pkg);
        $mkN = (int) $pkg->get('makkahNights');
        $mdN = (int) $pkg->get('madinahNights');
        $first = $trip ? (int) $trip['mkFirst'] : 0;

        if ($first === 0 && (string) $pkg->get('umrahKey') !== '' && (!$trip || (string) ($trip['stay'] ?? '') !== 'MK') && $mkN > 1) {
            $first = (int) ceil($mkN / 2);
        }

        if ($first > 0 && $first < $mkN && trim((string) $pkg->get('makkahHotel2')) === '') {
            $steps = [
                [trim((string) $pkg->get('makkahHotel')), $first, 'Makkah'],
                [trim((string) $pkg->get('madinahHotel')), $mdN, 'Madinah'],
                [trim((string) $pkg->get('makkahHotel')), $mkN - $first, 'Makkah'],
            ];
        } else {
            $steps = [
                [trim((string) $pkg->get('makkahHotel')), $mkN, 'Makkah'],
                [trim((string) $pkg->get('madinahHotel')), $mdN, 'Madinah'],
                [trim((string) $pkg->get('makkahHotel2')), (int) $pkg->get('makkahNights2'), 'Makkah'],
            ];
        }

        $lines = [];

        foreach ($steps as [$name, $nights, $city]) {
            if ($name === '' || $nights < 1) {
                continue;
            }

            $end = date('Y-m-d', strtotime($cursor . ' +' . $nights . ' days'));
            $lines[] = ['name' => $name, 'city' => $city, 'in' => $cursor, 'out' => $end];
            $cursor = $end;
        }

        return $lines;
    }

    /**
     * Holds (or re-holds) the space on the entity (spaceHold) and returns what changed for the history.
     *
     * @return array{state: string, notes: string[], full: string[]} state: held | partial | none
     */
    public function apply(Entity $b, bool $force = false): array
    {
        $beds = $this->beds($b);
        $plan = $this->plan($b);
        $sig = md5(json_encode([$plan, $beds]));
        $old = json_decode((string) $b->get('spaceHold'), true);
        $old = is_array($old) ? $old : [];

        /* nothing changed and everything is held: leave the rooms where they are */
        if (!$force && ($old['sig'] ?? '') === $sig && $old && !array_filter($old['lines'] ?? [], fn($l) => ($l['state'] ?? '') !== 'Held')) {
            return ['state' => 'held', 'notes' => [], 'full' => []];
        }

        $lines = [];
        $notes = [];
        $full = [];

        foreach ($plan as $s) {
            $line = ['hotel' => $s['name'], 'city' => $s['city'], 'in' => $s['in'], 'out' => $s['out'], 'beds' => $beds, 'roomIds' => [], 'roomNos' => '', 'state' => 'No space'];
            $hotel = $this->em->getRDBRepository('CHotel')->where(['name' => $s['name']])->findOne();

            if (!$hotel || !HouseHotels::isHouse($this->em, $hotel->getId())) {
                $line['state'] = 'Book by hand';
            } elseif ($beds < 1) {
                $line['state'] = 'No passengers';
            } else {
                $rooms = $this->rooms->suggest($hotel->getId(), $s['in'], $s['out'], $beds, '', (string) $b->getId());

                if ($rooms) {
                    $line['state'] = 'Held';
                    $line['roomIds'] = array_map(fn($r) => (string) $r->getId(), $rooms);
                    $line['roomNos'] = implode(', ', array_map(fn($r) => (string) $r->get('roomNumber'), $rooms));
                } else {
                    $full[] = $s['name'] . ' ' . $s['in'] . ' to ' . $s['out'];
                }
            }

            $lines[] = $line;
        }

        $held = count(array_filter($lines, fn($l) => $l['state'] === 'Held'));
        $notes = array_map(fn($l) => $l['hotel'] . ': ' . ($l['state'] === 'Held' ? 'space held (rooms ' . $l['roomNos'] . ')' : strtolower($l['state'])), $lines);

        $b->set('spaceHold', json_encode(['sig' => $sig, 'at' => gmdate('Y-m-d H:i:s'), 'lines' => $lines], JSON_UNESCAPED_UNICODE));

        return ['state' => $lines && $held === count($lines) ? 'held' : ($held ? 'partial' : 'none'), 'notes' => $notes, 'full' => $full];
    }
}
