<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Feeds the Transport Board: every transport row of a Travel Voucher (CTransport) becomes a waiting passenger group
 * (CTransportRequest) on the board. The two stay linked through serviceId.
 */
class TransportFeed
{
    /** the route of the voucher row as one of the board routes */
    public static function route(string $route, string $service): string
    {
        $r = mb_strtoupper(trim($route));
        $s = mb_strtoupper(trim($service));
        $has = static fn (string $h, string ...$n): bool => (bool) array_filter($n, static fn ($x) => str_contains($h, $x));
        $jed = $has($r, 'JED');
        $mak = $has($r, 'MAK');
        $med = $has($r, 'MED', 'MADIN');

        if ($has($r, 'ZIAR', 'ZIYAR', 'ZIARAT')) {
            return $med && !$mak ? 'ZIYARAT MADINAH' : 'ZIYARAT MAKKAH';
        }

        if (preg_match('/^JED\s*APT\s*-\s*MAK/', $r)) {
            return 'JEDDAH AIRPORT - MAKKAH';
        }

        if (preg_match('/^JED\s*APT\s*-\s*MED/', $r)) {
            return 'JEDDAH AIRPORT - MADINAH';
        }

        if (preg_match('/^MAK.*-\s*JED/', $r)) {
            return 'MAKKAH - JEDDAH AIRPORT';
        }

        if (preg_match('/^MED.*-\s*JED/', $r)) {
            return 'MADINAH - JEDDAH AIRPORT';
        }

        if (preg_match('/^MED\w*\s*APT\s*-/', $r)) {
            return 'MADINAH AIRPORT - MADINAH';
        }

        if (preg_match('/^MED.*-\s*MED\w*\s*APT/', $r)) {
            return 'MADINAH - MADINAH AIRPORT';
        }

        if (preg_match('/^MAK.*-\s*MED/', $r)) {
            return 'MAKKAH - MADINAH';
        }

        if (preg_match('/^MED.*-\s*MAK/', $r)) {
            return 'MADINAH - MAKKAH';
        }

        if ($s === 'ZIARAT MAKKAH') {
            return 'ZIYARAT MAKKAH';
        }

        if ($s === 'ZIARAT MADINAH') {
            return 'ZIYARAT MADINAH';
        }

        if (str_contains($s, 'MAKKAH →') || str_contains($s, 'MAKKAH →')) {
            return 'MAKKAH - MADINAH';
        }

        if (str_contains($s, 'MADINAH →')) {
            return 'MADINAH - MAKKAH';
        }

        return 'OTHER';
    }

    private static function recount(EntityManager $em, ?string $tripId): void
    {
        $trip = $tripId ? $em->getEntityById('CTransportTrip', $tripId) : null;

        if (!$trip) {
            return;
        }

        $sum = 0;

        foreach ($em->getRDBRepository('CTransportRequest')->where(['tripId' => $tripId, 'status!=' => 'CANCELLED'])->find() as $q) {
            $sum += (int) $q->get('pax');
        }

        $trip->set('passengers', $sum);
        $em->saveEntity($trip);
    }

    /** the voucher transport row $t of voucher $v becomes (or updates) a passenger group on the board */
    public static function mirror(EntityManager $em, Entity $t, ?Entity $v = null): void
    {
        $v = $v ?: ($t->get('voucherId') ? $em->getEntityById('CHotelVoucher', (string) $t->get('voucherId')) : null);
        $req = $em->getRDBRepository('CTransportRequest')->where(['serviceId' => $t->getId()])->findOne();
        $date = substr((string) $t->get('travelDate'), 0, 10);
        $own = mb_strtoupper(trim((string) $t->get('vehicleType') . ' ' . (string) $t->get('route')));
        $skip = !$v || $date === '' || $t->get('status') === 'Cancelled' || str_contains($own, 'SELF');

        if ($skip) {
            if ($req && $req->get('status') !== 'CANCELLED') {
                $old = $req->get('tripId');
                $req->set(['status' => 'CANCELLED', 'tripId' => null]);
                $em->saveEntity($req);
                self::recount($em, $old);
            }

            return;
        }

        $head = trim((string) ($v->get('familyHead') ?: $v->get('customName') ?: $v->get('agentName')));
        $name = mb_strtoupper(trim($head . ' ' . ($v->get('name') ? '(' . $v->get('name') . ')' : '')));
        $pax = (int) ($t->get('passengers') ?: $v->get('pax') ?: 1);
        $route = self::route((string) $t->get('route'), (string) $t->get('serviceType'));
        $rt = mb_strtoupper((string) $t->get('route'));
        $flight = (string) (preg_match('/^(JED|MED\w*)\s*APT\s*-/', $rt) ? $v->get('departureFlightNo') : (preg_match('/-\s*(JED|MED\w*)\s*APT/', $rt) ? $v->get('returnFlightNo') : ''));

        $data = [
            'name' => $name !== '' ? $name : 'VOUCHER ' . $v->get('name'), 'pax' => max(1, $pax), 'route' => $route, 'travelDate' => $date,
            'travelTime' => mb_strtoupper((string) $t->get('pickupTime')), 'flightNo' => mb_strtoupper($flight),
            'pickup' => mb_strtoupper((string) $t->get('pickupLocation')), 'dropoff' => mb_strtoupper((string) $t->get('dropoffLocation')),
            'voucherId' => $v->getId(), 'serviceId' => $t->getId(), 'notes' => mb_strtoupper((string) $t->get('route')),
        ];

        if (!$req) {
            $req = $em->getNewEntity('CTransportRequest');
            $data['status'] = $t->get('status') === 'Completed' ? 'DONE' : 'WAITING';
            $req->set($data);
            $em->saveEntity($req);

            return;
        }

        if ($req->get('status') === 'WAITING' || $req->get('status') === 'CANCELLED') {
            $data['status'] = 'WAITING';
            $data['tripId'] = null;
            $req->set($data);
        } else {
            /* already on a trip: only the headcount and names follow the voucher */
            $req->set(['name' => $data['name'], 'pax' => $data['pax']]);
        }

        $em->saveEntity($req);
        self::recount($em, $req->get('tripId'));
    }

    /** the voucher transport row was deleted */
    public static function drop(EntityManager $em, string $serviceId): void
    {
        $req = $em->getRDBRepository('CTransportRequest')->where(['serviceId' => $serviceId])->findOne();

        if ($req && $req->get('status') !== 'CANCELLED') {
            $old = $req->get('tripId');
            $req->set(['status' => 'CANCELLED', 'tripId' => null]);
            $em->saveEntity($req);
            self::recount($em, $old);
        }
    }

    /** brings the board up to date with the vouchers from this date on (covers vouchers made before this feature) */
    public static function pull(EntityManager $em, string $from): void
    {
        $have = [];

        foreach ($em->getRDBRepository('CTransportRequest')->select(['serviceId'])->where(['serviceId!=' => null])->find() as $q) {
            $have[(string) $q->get('serviceId')] = true;
        }

        foreach ($em->getRDBRepository('CTransport')->where(['travelDate>=' => $from, 'status!=' => 'Cancelled', 'voucherId!=' => null])->find() as $t) {
            if (!isset($have[$t->getId()])) {
                self::mirror($em, $t);
            }
        }
    }
}
