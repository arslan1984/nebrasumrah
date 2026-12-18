<?php

namespace Espo\Custom\Classes\HotelKurki\Umrah;

use Espo\ORM\EntityManager;

/**
 * Website "custom package": the customer picks a flight group (date + airline) from Manage Groups, the nights in Makkah / Madinah and the hotels.
 * Prices use the same rule as the Umrah plan (Pricer): MROUND((room x nights + visa + ziarat) x R.O.E + fare, rounding) + transport.
 */
class CustomQuote
{
    public const ROOMS = ['Sharing', 'Quad', 'Triple', 'Double'];

    /** Open groups with their hotels and rates, for the website. */
    public static function feed(EntityManager $em): array
    {
        $plan = Pricer::load($em);
        $air = [];

        foreach ($em->getRDBRepository('CFlight')->find() as $f) {
            $air[$f->getId()] = ['name' => (string) $f->get('name'), 'code' => (string) $f->get('code')];
        }

        $out = [];

        foreach ($plan['groups'] ?? [] as $g) {
            if (self::usable($g) !== true) {
                continue;
            }

            $b = Pricer::bookFor($plan, $g);
            $hot = [];

            foreach ($b['hotels'] ?? [] as $h) {
                $hot[$h['id']] = $h;
            }

            $mkIds = [];
            $mdIds = [];

            foreach ($b['combos'] ?? [] as $c) {
                if (!empty($c['active']) && isset($hot[$c['mk']], $hot[$c['md']])) {
                    $mkIds[$c['mk']] = 1;
                    $mdIds[$c['md']] = 1;
                }
            }

            $pack = function (array $ids) use ($hot): array {
                $l = [];

                foreach (array_keys($ids) as $id) {
                    $h = $hot[$id];
                    $r = [];

                    foreach (self::ROOMS as $t) {
                        $v = Pricer::roomRate($h, $t);

                        if ($v > 0) {
                            $r[$t] = $v;
                        }
                    }

                    if ($r) {
                        $l[] = ['id' => (string) $h['id'], 'name' => (string) $h['name'], 'dist' => (string) ($h['distance'] ?? ''), 'r' => $r];
                    }
                }

                return $l;
            };

            $mk = $pack($mkIds);
            $md = $pack($mdIds);

            if (!$mk || !$md) {
                continue;
            }

            $a = $air[$g['airlineId'] ?? ''] ?? ['name' => '', 'code' => ''];
            $t = is_array($g['trip'] ?? null) ? $g['trip'] : [];
            $r = $b['rates'];
            $codes = array_values(array_filter(array_map('trim', explode('-', strtoupper((string) $g['sector'])))));
            $out[] = [
                'id' => (string) $g['id'], 'sector' => (string) $g['sector'], 'from' => $codes[0] ?? '', 'airline' => $a['name'], 'code' => $a['code'],
                'out' => (string) $g['outDate'], 'in' => (string) $g['inDate'], 'seats' => (int) $g['openSeats'], 'bag' => (string) ($g['baggage'] ?? ''),
                'mkN' => (int) $g['mkNights'], 'mdN' => (int) $g['mdNights'],
                'fare' => (float) $g['fare'], 'cfare' => (float) ($g['childFare'] ?: $g['fare']), 'ifare' => (float) ($g['infantFare'] ?: ($r['infant'] ?? 0)),
                'visa' => (float) $r['visa'], 'zi' => (float) $r['ziarat'], 'roe' => (float) $r['roe'], 'rd' => (float) $r['rounding'], 'tr' => (float) $r['transport'],
                'trip' => ['outNo' => (string) ($t['outNo'] ?? ''), 'outDep' => (string) ($t['outDep'] ?? ''), 'outArr' => (string) ($t['outArr'] ?? ''), 'inNo' => (string) ($t['inNo'] ?? ''), 'inDep' => (string) ($t['inDep'] ?? ''), 'inArr' => (string) ($t['inArr'] ?? '')],
                'mk' => $mk, 'md' => $md,
            ];
        }

        usort($out, fn ($x, $y) => strcmp($x['out'], $y['out']));

        return ['groups' => $out];
    }

    private static function usable(array $g): bool|string
    {
        if ((string) ($g['outDate'] ?? '') < date('Y-m-d') || (int) ($g['openSeats'] ?? 0) <= 0 || (float) ($g['fare'] ?? 0) <= 0) {
            return 'closed';
        }

        if ((int) ($g['mkNights'] ?? 0) < 1 || (int) ($g['mdNights'] ?? 0) < 1) {
            return 'nights';
        }

        return true;
    }

    public static function full(array $b, float $mkRate, float $mdRate, int $mkN, int $mdN, float $fare): float
    {
        if ($mkRate <= 0 || $mdRate <= 0 || $fare <= 0) {
            return 0.0;
        }

        $r = $b['rates'];
        $sar = $mkRate * $mkN + $mdRate * $mdN + (float) $r['visa'] + (float) $r['ziarat'];
        $roe = (float) $r['roe'] > 0 ? (float) $r['roe'] : 1.0;

        return Pricer::mround($sar * $roe + $fare, (float) $r['rounding']) + (float) $r['transport'];
    }

    /**
     * A package record (never saved) that carries the custom choice, or an error text.
     * The caller prices it exactly like a normal package.
     */
    public static function make(EntityManager $em, array $c, string $room): mixed
    {
        $plan = Pricer::load($em);
        $gid = (string) ($c['gid'] ?? '');
        $g = null;

        foreach ($plan['groups'] ?? [] as $x) {
            if ((string) $x['id'] === $gid) {
                $g = $x;
            }
        }

        if (!$g || self::usable($g) !== true) {
            return 'This flight is no longer open. Please choose another.';
        }

        $b = Pricer::bookFor($plan, $g);
        $hot = [];

        foreach ($b['hotels'] ?? [] as $h) {
            $hot[$h['id']] = $h;
        }

        $mkId = (string) ($c['mk'] ?? '');
        $mdId = (string) ($c['md'] ?? '');
        $okMk = false;
        $okMd = false;

        foreach ($b['combos'] ?? [] as $x) {
            if (!empty($x['active']) && isset($hot[$x['mk']], $hot[$x['md']])) {
                $okMk = $okMk || $x['mk'] === $mkId;
                $okMd = $okMd || $x['md'] === $mdId;
            }
        }

        if (!$okMk || !$okMd) {
            return 'Please choose the hotels again.';
        }

        $total = (int) $g['mkNights'] + (int) $g['mdNights'];
        $mkN = (int) ($c['mkN'] ?? 0);
        $mdN = (int) ($c['mdN'] ?? 0);

        if ($mkN < 1 || $mdN < 1 || $mkN + $mdN !== $total) {
            return 'The nights must add up to ' . $total . '.';
        }

        $mk = $hot[$mkId];
        $md = $hot[$mdId];
        $fare = (float) $g['fare'];
        $cfare = (float) ($g['childFare'] ?: $g['fare']);
        $roe = (float) $b['rates']['roe'] > 0 ? (float) $b['rates']['roe'] : 1.0;
        $p = $em->getNewEntity('CPackage');
        $airName = '';

        if (!empty($g['airlineId'])) {
            $f = $em->getEntityById('CFlight', (string) $g['airlineId']);
            $airName = $f ? (string) $f->get('name') : '';
        }

        $p->set([
            'status' => 'Opened', 'departureDate' => (string) $g['outDate'], 'seatsLeft' => (int) $g['openSeats'], 'route' => (string) $g['sector'], 'name' => 'CUSTOM PACKAGE',
            'airlineName' => $airName, 'makkahHotel' => $mk['name'], 'madinahHotel' => $md['name'], 'makkahNights' => $mkN, 'madinahNights' => $mdN,
            'adultVisa' => (float) $b['rates']['visa'] * $roe, 'childVisa' => (float) $b['rates']['visa'] * $roe,
            'adultTicket' => $fare + (float) $b['rates']['transport'], 'childTicket' => $cfare + (float) $b['rates']['transport'],
            'infantTicket' => (float) ($g['infantFare'] ?: ($b['rates']['infant'] ?? 0)),
        ]);

        foreach (self::ROOMS as $t) {
            $p->set('adultTotal' . $t, self::full($b, Pricer::roomRate($mk, $t), Pricer::roomRate($md, $t), $mkN, $mdN, $fare));
            $p->set('childTotal' . $t, self::full($b, Pricer::roomRate($mk, $t), Pricer::roomRate($md, $t), $mkN, $mdN, $cfare));
        }

        $t = is_array($g['trip'] ?? null) ? $g['trip'] : [];
        $p->set('description', 'GROUP ' . $g['id'] . ' PNR ' . ($g['pnr'] ?? '') . ' | OUT ' . ($g['outDate']) . ' ' . ($t['outNo'] ?? '') . ' ' . ($t['outDep'] ?? '') . '-' . ($t['outArr'] ?? '')
            . ' | IN ' . ($g['inDate']) . ' ' . ($t['inNo'] ?? '') . ' ' . ($t['inDep'] ?? '') . '-' . ($t['inArr'] ?? '') . ' | MAKKAH ' . $mk['name'] . ' ' . $mkN . 'N | MADINAH ' . $md['name'] . ' ' . $mdN . 'N');

        return $p;
    }
}
