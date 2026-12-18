<?php

namespace Espo\Custom\Classes\HotelKurki\Umrah;

use Espo\ORM\EntityManager;

/**
 * Umrah price calculator. Same rule as the UMRAH PACKAGES workbook:
 *   price = MROUND(((Makkah room x Makkah nights + Madinah room x Madinah nights + Visa + Ziarat) x R.O.E) + air fare, rounding) + transport
 * Room rates are SAR per person: Sharing is its own rate, Quad = room / 4, Quint = room / 5, Triple = room / 3, Double = room / 2.
 * Every Opened / Unopened Umrah package is rewritten from the plan, so a rate change shows up in Live Packages at once.
 */
class Pricer
{
    public const TYPES = ['Sharing', 'Quad', 'Quint', 'Triple', 'Double'];

    public static function defaults(): array
    {
        return ['pkr' => true, 'sar' => true, 'rates' => ['visa' => 550, 'roe' => 75, 'ziarat' => 16, 'transport' => 28000, 'rounding' => 500, 'infant' => 35000], 'hotels' => [], 'combos' => [], 'groups' => [], 'periods' => []];
    }

    public static function load(EntityManager $em): array
    {
        $r = $em->getRDBRepository('CUmrahPlan')->where(['name' => 'UMRAH'])->findOne();
        $d = $r ? json_decode((string) $r->get('data'), true) : null;

        if (is_array($d) && empty($d['pkr'])) {
            /* first plan was kept in SAR with a R.O.E: this section is PKR only, so convert once */
            $k = (float) ($d['rates']['roe'] ?? 1) ?: 1;

            foreach ($d['hotels'] ?? [] as $i => $h) {
                $d['hotels'][$i]['room'] = round((float) ($h['room'] ?? 0) * $k, 2);
                $d['hotels'][$i]['sharing'] = round((float) ($h['sharing'] ?? 0) * $k, 2);
            }

            $d['rates']['visa'] = round((float) ($d['rates']['visa'] ?? 0) * $k, 2);
            $d['rates']['ziarat'] = round((float) ($d['rates']['ziarat'] ?? 0) * $k, 2);
            $d['rates']['roe'] = 1;
            $d['pkr'] = true;
        }

        if (is_array($d) && empty($d['sar'])) {
            /* the sheet was kept in PKR: visa, hotel and ziarat rates go back to SAR (price in PKR stays the same, the R.O.E applies again) */
            $k = (float) ($d['rates']['roe'] ?? 1);
            $k = $k > 1 ? $k : 75.0;
            $toSar = static function (array $b) use ($k): array {
                foreach ($b['hotels'] ?? [] as $i => $h) {
                    $b['hotels'][$i]['room'] = round((float) ($h['room'] ?? 0) / $k, 2);
                    $b['hotels'][$i]['sharing'] = round((float) ($h['sharing'] ?? 0) / $k, 2);
                }

                $b['rates']['visa'] = round((float) ($b['rates']['visa'] ?? 0) / $k, 2);
                $b['rates']['ziarat'] = round((float) ($b['rates']['ziarat'] ?? 0) / $k, 2);
                $b['rates']['roe'] = $k;

                return $b;
            };

            $d = $toSar($d) + $d;

            foreach ($d['books'] ?? [] as $key => $bk) {
                if (is_array($bk)) {
                    $d['books'][$key] = $toSar($bk) + $bk;
                }
            }

            $d['sar'] = true;
        }

        if (is_array($d)) {
            foreach ($d['groups'] ?? [] as $i => $g) {
                if (!isset($g['openSeats'])) {
                    $d['groups'][$i]['openSeats'] = ($g['status'] ?? '') === 'Opened' ? (int) ($g['seats'] ?? 0) : 0;
                }
            }
        }

        return is_array($d) ? array_replace_recursive(self::defaults(), $d) : self::defaults();
    }

    public static function store(EntityManager $em, array $plan): void
    {
        $r = $em->getRDBRepository('CUmrahPlan')->where(['name' => 'UMRAH'])->findOne();

        if (!$r) {
            $r = $em->getNewEntity('CUmrahPlan');
            $r->set('name', 'UMRAH');
        }

        $r->set('data', json_encode($plan, JSON_UNESCAPED_UNICODE));
        $em->saveEntity($r);
    }

    public static function mround(float $x, float $m): float
    {
        return $m > 0 ? floor($x / $m + 0.5) * $m : $x;
    }

    /** Per-person SAR rate of a room type, rounded to a whole number: .49 and below goes down, .50 and above goes up. */
    public const DEFAULT_TYPES = ['Sharing', 'Double', 'Triple', 'Quad'];

    public static function roomRate(array $h, string $type): float
    {
        /* room types ticked for the hotel (default: all but Quint); a type that is not ticked is not sold */
        $allowed = isset($h['types']) && is_array($h['types']) ? $h['types'] : self::DEFAULT_TYPES;

        if (!in_array($type, $allowed, true)) {
            return 0.0;
        }

        return floor(self::rawRate($h, $type) + 0.5);
    }

    public static function rawRate(array $h, string $type): float
    {
        $room = (float) ($h['room'] ?? 0);
        /* an open rate typed for one room type wins over the room rate divided by the persons */
        $o = (float) ($h[['Double' => 'dbl', 'Triple' => 'tpl', 'Quad' => 'qd', 'Quint' => 'qn'][$type] ?? 'x'] ?? 0);

        if ($o > 0) {
            return $o;
        }

        return match ($type) {
            'Sharing' => (float) ($h['sharing'] ?? 0),
            'Quad' => $room / 4,
            'Quint' => $room / 5,
            'Triple' => $room / 3,
            default => $room / 2,
        };
    }

    /** Nights of a hotel pair for a flight group: a pair can carry its own split (for example Wedam 12 + 8) that is used by flights with the same total nights. */
    public static function nightsFor(array $g, array $c): array
    {
        $mk = (int) ($g['mkNights'] ?? 0);
        $md = (int) ($g['mdNights'] ?? 0);

        foreach ($c['nights'] ?? [] as $n) {
            if (is_array($n) && (int) ($n[0] ?? 0) + (int) ($n[1] ?? 0) === $mk + $md && $mk + $md > 0) {
                return [(int) $n[0], (int) $n[1]];
            }
        }

        return [$mk, $md];
    }

    /** @return array{S:float,Q:float,T:float,D:float} map indexed by type name */
    public static function prices(array $plan, array $g, array $mk, array $md, float $fare, ?array $nights = null): array
    {
        $r = $plan['rates'];
        $out = [];
        $nights = $nights ?? [(int) $g['mkNights'], (int) $g['mdNights']];

        foreach (self::TYPES as $t) {
            $a = self::roomRate($mk, $t);
            $b = self::roomRate($md, $t);

            if ($a <= 0 || $b <= 0 || $fare <= 0) {
                $out[$t] = 0;
                continue;
            }

            $sar = $a * $nights[0] + $b * $nights[1] + (float) $r['visa'] + (float) $r['ziarat'];
            $out[$t] = self::mround($sar * (float) $r['roe'] + $fare, (float) $r['rounding']) + (float) $r['transport'];
        }

        return $out;
    }

    /** Price set for a flight group: flights leaving before the current set starts keep the earlier saved set. */
    public static function bookFor(array $plan, array $g): array
    {
        if (!empty($plan['periods']) && is_array($plan['periods'])) {
            return self::periodBook($plan, $g);
        }

        $m = substr((string) ($g['outDate'] ?? ''), 0, 7);
        $cur = (string) ($plan['effFrom'] ?? '0000-00');
        $books = is_array($plan['books'] ?? null) ? $plan['books'] : [];

        if (!$books || $m === '' || $m >= $cur) {
            return $plan;
        }

        ksort($books);
        $pick = null;

        foreach (array_keys($books) as $k) {
            if ((string) $k <= $m) {
                $pick = $k;
            }
        }

        $b = $books[$pick ?? array_key_first($books)];

        return $b + ['rates' => $plan['rates'], 'hotels' => [], 'combos' => []];
    }

    /** The period (effective date .. close date, by outbound date) that prices a flight group. */
    public static function periodFor(array $plan, array $g): ?array
    {
        $d = (string) ($g['outDate'] ?? '');
        $ps = array_values(array_filter($plan['periods'] ?? [], 'is_array'));

        if (!$ps) {
            return null;
        }

        usort($ps, fn($a, $b) => strcmp((string) $a['from'], (string) $b['from']));
        $pick = null;

        foreach ($ps as $p) {
            if ($d >= (string) $p['from'] && $d <= (string) $p['to']) {
                return $p;
            }

            if ($d >= (string) $p['from']) {
                $pick = $p;
            }
        }

        return $pick ?? $ps[0];
    }

    /** Plan as seen by one flight group: the period's rates and hotel rates over the master hotel list. */
    public static function periodBook(array $plan, array $g): array
    {
        $p = self::periodFor($plan, $g);

        if (!$p) {
            return $plan;
        }

        $by = [];

        foreach ($p['hotels'] ?? [] as $h) {
            $by[(string) $h['id']] = $h;
        }

        $hotels = [];

        foreach ($plan['hotels'] as $h) {
            if (isset($by[$h['id']])) {
                /* open rates left on the hotel by another period or an older save must not leak into this period */
                unset($h['dbl'], $h['tpl'], $h['qd'], $h['qn']);
                $h = array_merge($h, array_intersect_key($by[$h['id']], array_flip(['room', 'sharing', 'dbl', 'tpl', 'qd', 'qn'])));
            }

            $hotels[] = $h;
        }

        return ['rates' => array_merge($plan['rates'], $p['rates'] ?? []), 'hotels' => $hotels, 'combos' => $plan['combos'], 'period' => $p['id'] ?? ''];
    }

    private static function hotelMap(array $plan): array
    {
        $m = [];

        foreach ($plan['hotels'] as $h) {
            $m[$h['id']] = $h;
        }

        return $m;
    }

    private static function sectorId(EntityManager $em, string $code): array
    {
        $s = $em->getRDBRepository('CSector')->where(['code' => $code])->findOne();

        return $s ? [$s->getId(), (string) $s->get('name')] : ['', $code];
    }

    private static function legs(EntityManager $em, array $g, array $air): array
    {
        $codes = array_values(array_filter(array_map('trim', explode('-', strtoupper((string) $g['sector'])))));
        $hub = array_search('JED', $codes, true);
        $last = array_keys($codes, 'JED');

        if ($hub === false || count($codes) < 3) {
            return [[], []];
        }

        $lastHub = end($last);
        $mk = function (string $a, string $b, string $date) use ($em, $g, $air) {
            [$ai, $an] = self::sectorId($em, $a);
            [$bi, $bn] = self::sectorId($em, $b);

            return ['airlineId' => $air['id'] ?? '', 'airlineName' => $air['name'] ?? '', 'flightCode' => $air['code'] ?? '', 'flightNo' => '', 'baggage' => (string) ($g['baggage'] ?? ''), 'meal' => 'No',
                'depId' => $ai, 'depName' => $an, 'depCode' => $a, 'destId' => $bi, 'destName' => $bn, 'destCode' => $b, 'depDate' => $date, 'arrDate' => $date, 'depTime' => '', 'arrTime' => ''];
        };

        $out = [];

        for ($i = 0; $i < $hub; $i++) {
            $out[] = $mk($codes[$i], $codes[$i + 1], (string) $g['outDate']);
        }

        $in = [];

        for ($i = $lastHub; $i < count($codes) - 1; $i++) {
            $in[] = $mk($codes[$i], $codes[$i + 1], (string) $g['inDate']);
        }

        return [$out, $in];
    }

    /** Rewrites every Umrah package from the plan. Returns counts. */
    public static function recalc(EntityManager $em, array $plan): array
    {
        if (ApiSync::active()) {
            /* the live API is the source: the sheet does not touch the packages */
            return ['created' => 0, 'updated' => 0, 'closed' => 0];
        }

        @set_time_limit(600);
        $hot = self::hotelMap($plan);
        $airlines = [];

        foreach ($em->getRDBRepository('CFlight')->find() as $f) {
            $airlines[$f->getId()] = ['id' => $f->getId(), 'name' => (string) $f->get('name'), 'code' => (string) $f->get('code')];
        }

        $keep = [];
        $n = ['created' => 0, 'updated' => 0, 'closed' => 0];
        $r = $plan['rates'];

        foreach ($plan['groups'] as $g) {
            /* seats reserved from Manage Groups stay on the Flight Groups list only: no package is made until Open Seats is set */
            if (!empty($g['airGroupId']) && (int) ($g['openSeats'] ?? 0) <= 0) {
                continue;
            }

            $b = self::bookFor($plan, $g);
            $hot = self::hotelMap($b);
            $r = $b['rates'];
            $roe = (float) ($r['roe'] ?? 0) > 0 ? (float) $r['roe'] : 1.0;
            $departed = (string) ($g['outDate'] ?? '') < date('Y-m-d');
            $air = $airlines[$g['airlineId'] ?? ''] ?? [];
            [$out, $in] = self::legs($em, $g, $air);

            foreach ($b['combos'] as $c) {
                if (empty($c['active']) || !isset($hot[$c['mk']], $hot[$c['md']])) {
                    continue;
                }

                $mk = $hot[$c['mk']];
                $md = $hot[$c['md']];
                $nt = self::nightsFor($g, $c);
                $key = $g['id'] . '|' . $c['id'];
                $keep[$key] = 1;

                if ($departed) {
                    /* a flight that has left keeps the price it was sold at */
                    continue;
                }

                $p = $em->getRDBRepository('CPackage')->where(['umrahKey' => $key])->findOne();

                if ($p && $p->get('status') === 'Sold') {
                    continue;
                }

                $isNew = !$p;

                if ($isNew) {
                    $p = $em->getNewEntity('CPackage');
                    $p->set('umrahKey', $key);
                    $p->set('groupType', 'Return/Two way');
                }

                $p->set('outbound', json_encode($out));
                $p->set('inbound', json_encode($in));

                $adult = self::prices($b, $g, $mk, $md, (float) $g['fare'], $nt);
                $child = self::prices($b, $g, $mk, $md, (float) ($g['childFare'] ?: $g['fare']), $nt);
                $seats = (int) $g['seats'];
                $open = max(0, min($seats, (int) ($g['openSeats'] ?? 0)));
                $p->set([
                    'airlineId' => $g['airlineId'] ?? null, 'pnr' => (string) $g['pnr'], 'totalSeats' => $seats, 'maxChildSeat' => min($seats, 5),
                    'status' => $open > 0 ? 'Opened' : 'Unopened', 'roe' => 1,
                    'makkahHotel' => $mk['name'], 'madinahHotel' => $md['name'], 'makkahNights' => $nt[0], 'madinahNights' => $nt[1],
                    'makkahDistance' => (string) ($mk['distance'] ?? ''), 'madinahDistance' => (string) ($md['distance'] ?? ''),
                    'adultTicket' => (float) $g['fare'] + (float) $r['transport'], 'childTicket' => (float) ($g['childFare'] ?: $g['fare']) + (float) $r['transport'],
                    'infantTicket' => (float) ($g['infantFare'] ?: $r['infant']), 'adultVisa' => (float) $r['visa'] * $roe, 'childVisa' => (float) $r['visa'] * $roe,
                    'adultMkZiarat' => (float) $r['ziarat'] * $roe, 'childMkZiarat' => (float) $r['ziarat'] * $roe, 'adultMdZiarat' => 0, 'childMdZiarat' => 0,
                    'description' => 'UMRAH PLAN',
                ]);

                foreach (self::TYPES as $t) {
                    foreach (['adult', 'child'] as $w) {
                        $p->set($w . 'Mk' . $t, self::roomRate($mk, $t) * $nt[0] * $roe);
                        $p->set($w . 'Md' . $t, self::roomRate($md, $t) * $nt[1] * $roe);
                    }
                }

                $changed = $isNew;

                foreach ($p->getAttributeList() as $a) {
                    if ($p->isAttributeChanged($a)) {
                        $changed = true;
                        break;
                    }
                }

                if ($changed) {
                    $em->saveEntity($p);
                    $n[$isNew ? 'created' : 'updated']++;
                }

                $lot = $em->getRDBRepository('CPackageLot')->where(['packageId' => $p->getId()])->findOne();

                if (!$lot) {
                    $lot = $em->getNewEntity('CPackageLot');
                    $lot->set('packageId', $p->getId());
                    $lot->set('minAdultSeat', 1);
                }

                $lot->set('name', $p->get('name') . ' - ' . $open . ' SEATS');
                $lot->set('seatsOpened', $open);
                $lot->set('infantPrice', (float) ($g['infantFare'] ?: $r['infant']));

                foreach (self::TYPES as $t) {
                    $lot->set('adult' . $t, $adult[$t] ?: null);
                    $lot->set('child' . $t, $child[$t] ?: null);
                }

                $lotChanged = $lot->isNew();

                foreach ($lot->getAttributeList() as $a) {
                    if ($lot->isAttributeChanged($a)) {
                        $lotChanged = true;
                        break;
                    }
                }

                try {
                    if ($lotChanged) {
                        $em->saveEntity($lot);
                    }
                } catch (\Throwable $e) {
                    /* seats already booked: keep the old seat count, prices still follow on the next save */
                }
            }
        }

        foreach ($em->getRDBRepository('CPackage')->where(['umrahKey!=' => null, 'status' => ['Opened', 'Unopened']])->find() as $p) {
            if ($p->get('umrahKey') !== '' && !isset($keep[$p->get('umrahKey')]) && $p->get('status') === 'Opened') {
                $p->set('status', 'Unopened');
                $em->saveEntity($p);
                $n['closed']++;
            }
        }

        return $n;
    }
}
