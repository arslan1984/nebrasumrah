<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * HKTS428: the transport lines the Travel Voucher shows for a booking, for the UR / UB documents.
 * When the booking already has its voucher, the voucher's own transport rows are returned.
 * Before that, the same lines the voucher will get (the standard transfers of the Umrah trip) are worked out the same way.
 */
class UrTransport
{
    private const SVC = ['ZIYARAT MAKKAH' => 'Ziarat Makkah', 'ZIYARAT MADINAH' => 'Ziarat Madinah', 'MAKKAH - MADINAH' => 'Makkah → Madinah', 'MADINAH - MAKKAH' => 'Madinah → Makkah', 'MAKKAH - JEDDAH AIRPORT' => 'Jeddah Airport', 'MADINAH - JEDDAH AIRPORT' => 'Jeddah Airport'];

    public static function rows(EntityManager $em, Entity $b): array
    {
        $v = $em->getRDBRepository('CHotelVoucher')->where(['description*' => '%[PKG-BK:' . $b->getId() . ']%'])->findOne();

        if ($v && $v->get('status') !== 'Cancelled') {
            $out = [];

            foreach ($em->getRDBRepository('CTransport')->where(['voucherId' => $v->getId(), 'status!=' => 'Cancelled'])->order('travelDate')->find() as $t) {
                $out[] = [
                    'date' => substr((string) $t->get('travelDate'), 0, 10), 'type' => strtoupper(trim((string) $t->get('vehicleType'))),
                    'service' => (string) $t->get('serviceType'),
                    'route' => (string) ($t->get('route') ?: trim($t->get('pickupLocation') . ($t->get('dropoffLocation') ? ' → ' . $t->get('dropoffLocation') : ''))),
                    'transporter' => strtoupper(trim((string) $t->get('supplierName'))),
                ];
            }

            if ($out) {
                return $out;
            }
        }

        $pkg = $b->get('packageId') ? $em->getEntityById('CPackage', (string) $b->get('packageId')) : null;

        if (!$pkg || (string) $pkg->get('umrahKey') === '') {
            return [];
        }

        $outb = json_decode((string) $pkg->get('outbound'), true);
        $leg = is_array($outb) && $outb ? $outb[0] : [];
        $arrive = (string) ($leg['arrDate'] ?? '') ?: (string) $pkg->get('departureDate');
        $arrive = $arrive !== '' ? substr($arrive, 0, 10) : '';

        if ($arrive === '') {
            return [];
        }

        $trip = self::trip($em, $pkg);
        $mkN = (int) $pkg->get('makkahNights');
        $mdN = (int) $pkg->get('madinahNights');
        $first = $trip ? (int) $trip['mkFirst'] : 0;

        if ($first === 0 && (!$trip || (string) ($trip['stay'] ?? '') !== 'MK') && $mkN > 1) {
            $first = (int) ceil($mkN / 2);
        }

        $legs = $trip && !empty($trip['legs']) ? $trip['legs'] : self::standardLegs($mkN, $mdN, $first);
        $on = fn($d, $n) => date('Y-m-d', strtotime(substr($d, 0, 10) . ' +' . (int) $n . ' days'));
        $rows = [];

        foreach ($legs as $l) {
            $r = (string) $l['route'];
            $rows[] = ['date' => $on($arrive, $l['day']), 'type' => strtoupper((string) ($l['vehicle'] ?? 'BUS')), 'service' => self::SVC[$r] ?? 'Airport Transfer', 'route' => $r, 'transporter' => ''];
        }

        return $rows;
    }

    /** HKHS429: the stays the voucher gets when the Makkah nights are split: Makkah, Madinah, Makkah. Empty when the plain layout already applies. */
    public static function hotels(EntityManager $em, Entity $b): array
    {
        $pkg = $b->get('packageId') ? $em->getEntityById('CPackage', (string) $b->get('packageId')) : null;

        if (!$pkg || (string) $pkg->get('umrahKey') === '' || trim((string) $pkg->get('makkahHotel2')) !== '') {
            return [];
        }

        $outb = json_decode((string) $pkg->get('outbound'), true);
        $leg = is_array($outb) && $outb ? $outb[0] : [];
        $arrive = substr((string) ($leg['arrDate'] ?? '') ?: (string) $pkg->get('departureDate'), 0, 10);
        $trip = self::trip($em, $pkg);
        $mkN = (int) $pkg->get('makkahNights');
        $mdN = (int) $pkg->get('madinahNights');
        $first = $trip ? (int) $trip['mkFirst'] : 0;

        if ($first === 0 && (!$trip || (string) ($trip['stay'] ?? '') !== 'MK') && $mkN > 1) {
            $first = (int) ceil($mkN / 2);
        }

        if ($arrive === '' || !($first > 0 && $first < $mkN)) {
            return [];
        }

        $mk = trim((string) $pkg->get('makkahHotel'));
        $md = trim((string) $pkg->get('madinahHotel'));
        $out = [];
        $cur = $arrive;

        foreach ([[$mk, $first, 'Makkah'], [$md, $mdN, 'Madinah'], [$mk, $mkN - $first, 'Makkah']] as [$name, $n, $city]) {
            if ($name === '' || $n < 1) {
                continue;
            }

            $z = date('Y-m-d', strtotime($cur . ' +' . $n . ' days'));
            $out[] = ['city' => $city, 'name' => $name, 'from' => $cur, 'to' => $z, 'nights' => $n];
            $cur = $z;
        }

        return $out;
    }

    private static function trip(EntityManager $em, $pkg): ?array
    {
        $key = (string) $pkg->get('umrahKey');

        if ($key === '' || !str_contains($key, '|')) {
            return null;
        }

        try {
            $plan = \Espo\Custom\Classes\HotelKurki\Umrah\Pricer::load($em);
        } catch (\Throwable $x) {
            return null;
        }

        foreach ($plan['groups'] ?? [] as $g) {
            if ((string) ($g['id'] ?? '') === explode('|', $key)[0] && is_array($g['trip'] ?? null)) {
                return $g['trip'] + ['mkFirst' => 0, 'legs' => []];
            }
        }

        return null;
    }

    private static function standardLegs(int $mk, int $md, int $first): array
    {
        $split = $first > 0 && $first < $mk;
        $d1 = $split ? $first : $mk;
        $L = [['route' => 'JEDDAH AIRPORT - MAKKAH', 'vehicle' => 'BUS', 'day' => 0]];

        if ($d1 >= 2) {
            $L[] = ['route' => 'ZIYARAT MAKKAH', 'vehicle' => 'BUS', 'day' => 1];
        }

        $L[] = ['route' => 'MAKKAH - MADINAH', 'vehicle' => 'BUS', 'day' => $d1];

        if ($md >= 2) {
            $L[] = ['route' => 'ZIYARAT MADINAH', 'vehicle' => 'BUS', 'day' => $d1 + 1];
        }

        if ($split) {
            $L[] = ['route' => 'MADINAH - MAKKAH', 'vehicle' => 'BUS', 'day' => $d1 + $md];
            $L[] = ['route' => 'MAKKAH - JEDDAH AIRPORT', 'vehicle' => 'BUS', 'day' => $mk + $md];
        } else {
            $L[] = ['route' => 'MADINAH - JEDDAH AIRPORT', 'vehicle' => 'BUS', 'day' => $mk + $md];
        }

        return $L;
    }
}
