<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * A confirmed Umrah package booking gets its Travel Voucher (TV) automatically:
 * guests, flight, and one hotel line per hotel / room group. One voucher per booking;
 * cancelling the booking cancels the voucher. A full / unmatched hotel never blocks the booking:
 * the voucher is then saved without hotel lines and says why.
 */
class AutoVoucher implements AfterSave
{
    public static int $order = 40;

    private static bool $busy = false;

    public function __construct(private EntityManager $em, private \Espo\Custom\Classes\HotelKurki\VoucherTransports $transports) {}

    private function cap(string $room): int
    {
        return match (true) {
            (bool) preg_match('/quad/i', $room) => 4,
            (bool) preg_match('/quint|five/i', $room) => 5,
            (bool) preg_match('/triple/i', $room) => 3,
            (bool) preg_match('/double|twin/i', $room) => 2,
            (bool) preg_match('/single/i', $room) => 1,
            default => 4,
        };
    }

    private function find(Entity $b)
    {
        return $this->em->getRDBRepository('CHotelVoucher')->where(['description*' => '%[PKG-BK:' . $b->getId() . ']%'])->findOne();
    }

    public function afterSave(Entity $b, SaveOptions $o): void
    {
        if (self::$busy) {
            return;
        }

        $status = (string) $b->get('status');
        $v = $this->find($b);

        if ($status === 'Cancelled' || $status === 'Expired') {
            if ($v && $v->get('status') !== 'Cancelled') {
                self::$busy = true;
                try {
                    $v->set('status', 'Cancelled');
                    $this->em->saveEntity($v);
                } catch (\Throwable $x) {
                } finally {
                    self::$busy = false;
                }
            }

            return;
        }

        if ($status !== 'Confirmed') {
            return;
        }

        if ($v) {
            if ($v->get('status') === 'Pending' || $v->get('status') === 'Draft') {
                self::$busy = true;
                try {
                    $this->create($b, $v);
                } catch (\Throwable $x) {
                } finally {
                    self::$busy = false;
                }
            }

            return;
        }

        self::$busy = true;

        try {
            $this->create($b);
        } catch (\Throwable $x) {
            $GLOBALS['hk_tv_error'] = $x->getMessage();
        } finally {
            self::$busy = false;
        }
    }

    /** The trip details of the flight group the booked package came from (kept in the Umrah plan). */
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
                return $g['trip'] + ['outNo' => '', 'outDep' => '', 'outArr' => '', 'outArrDay' => 0, 'inNo' => '', 'inDep' => '', 'inArr' => '', 'inArrDay' => 0, 'mkFirst' => 0, 'legs' => []];
            }
        }

        return null;
    }

    /** One-click standard transfers of an Umrah trip, same as the button on the flight group. */
    private function standardLegs(int $mk, int $md, int $first): array
    {
        $split = $first > 0 && $first < $mk;
        $d1 = $split ? $first : $mk;
        $L = [['route' => 'JEDDAH AIRPORT - MAKKAH', 'vehicle' => 'BUS', 'day' => 0, 'time' => '']];

        if ($d1 >= 2) {
            $L[] = ['route' => 'ZIYARAT MAKKAH', 'vehicle' => 'BUS', 'day' => 1, 'time' => ''];
        }

        $L[] = ['route' => 'MAKKAH - MADINAH', 'vehicle' => 'BUS', 'day' => $d1, 'time' => ''];

        if ($md >= 2) {
            $L[] = ['route' => 'ZIYARAT MADINAH', 'vehicle' => 'BUS', 'day' => $d1 + 1, 'time' => ''];
        }

        if ($split) {
            $L[] = ['route' => 'MADINAH - MAKKAH', 'vehicle' => 'BUS', 'day' => $d1 + $md, 'time' => ''];
            $L[] = ['route' => 'MAKKAH - JEDDAH AIRPORT', 'vehicle' => 'BUS', 'day' => $mk + $md, 'time' => ''];
        } else {
            $L[] = ['route' => 'MADINAH - JEDDAH AIRPORT', 'vehicle' => 'BUS', 'day' => $mk + $md, 'time' => ''];
        }

        return $L;
    }

    private function create(Entity $b, $existing = null): void
    {
        $pkg = $b->get('packageId') ? $this->em->getEntityById('CPackage', (string) $b->get('packageId')) : null;
        $pax = json_decode((string) $b->get('passengers'), true);
        $pax = is_array($pax) ? array_values(array_filter($pax, fn($p) => is_array($p))) : [];

        $out = $pkg ? json_decode((string) $pkg->get('outbound'), true) : [];
        $leg = is_array($out) && $out ? $out[0] : [];
        $arrive = (string) ($leg['arrDate'] ?? '') ?: (string) ($pkg ? $pkg->get('departureDate') : '');
        $arrive = $arrive !== '' ? substr($arrive, 0, 10) : '';

        $mut = [];
        $groups = [];
        $adults = $children = $infants = 0;
        $ownNote = [];

        foreach ($pax as $i => $p) {
            $type = in_array(($p['type'] ?? ''), ['Adult', 'Child', 'Infant'], true) ? $p['type'] : 'Adult';
            $name = trim(((string) ($p['givenName'] ?? '') . ' ' . (string) ($p['surname'] ?? ''))) ?: trim((string) ($p['name'] ?? ''));
            $sex = (string) ($p['sex'] ?? '');
            $mut[] = [
                'name' => $name, 'passport' => (string) ($p['passport'] ?? ''), 'gender' => $sex === 'F' || $sex === 'Female' ? 'Female' : ($sex === 'M' || $sex === 'Male' ? 'Male' : ''),
                'paxType' => $type, 'bed' => $type === 'Infant' ? 'No' : 'Yes', 'head' => false,
            ];

            /* HKOWN145: own ticket / own visa: one voucher for the whole family, with a line for who travels on their own ticket or visa */
            $ot = !empty($p['ownTicket']);
            $ov = !empty($p['ownVisa']);

            if ($ot || $ov) {
                $mut[count($mut) - 1]['ownTicket'] = $ot;
                $mut[count($mut) - 1]['ownVisa'] = $ov;
                $ownNote[] = $name . ' (' . (string) ($p['passport'] ?? '') . '): ' . ($ot && $ov ? 'OWN TICKET AND OWN VISA' : ($ot ? 'OWN TICKET' : 'OWN VISA')) . ($ot ? ' - not on the group flight' : '') . ($ov ? ' - visa not issued by Nebras' : '');
            }
            $type === 'Adult' ? $adults++ : ($type === 'Child' ? $children++ : $infants++);

            if ($type === 'Infant') {
                continue;
            }

            $room = (string) ($p['room'] ?? '');
            $sh = (string) ($p['sharing'] ?? '');
            if ($sh === 'Gender') { /* HKSHARE238: Gender Sharing becomes Male or Female Sharing from the passport */
                $sx = (string) ($p['sex'] ?? '');
                $sh = $room === 'Sharing' ? ($sx === 'F' || $sx === 'Female' ? 'Female Sharing' : ($sx === 'M' || $sx === 'Male' ? 'Male Sharing' : '')) : '';
            }

            $sh = in_array($sh, ['Family', 'Male Sharing', 'Female Sharing'], true) ? $sh : 'Private (Whole Room)';
            $key = $room . '|' . $sh;
            $groups[$key] = ['room' => $room, 'sharing' => $sh, 'n' => ($groups[$key]['n'] ?? 0) + 1];
        }

        /* a child or infant can never be the family head: the first adult is */
        $hi = 0;
        foreach ($mut as $i => $m) {
            if ($m['paxType'] === 'Adult') {
                $hi = $i;
                break;
            }
        }
        if ($mut) {
            $mut[$hi]['head'] = true;
            $head = array_splice($mut, $hi, 1);
            array_unshift($mut, $head[0]);
        }

        $in = json_decode((string) ($pkg ? $pkg->get('inbound') : ''), true);
        $ret = is_array($in) && $in ? $in[0] : [];
        $at = fn($d, $t) => ($d = substr((string) $d, 0, 10)) !== '' ? $d . ' ' . (preg_match('/^\d{1,2}:\d{2}/', (string) $t) ? substr(str_pad((string) $t, 5, '0', STR_PAD_LEFT), 0, 5) : '00:00') . ':00' : null;

        $stays = [];
        $cursor = $arrive;
        $trip = $this->trip($pkg);
        $mkN = $pkg ? (int) $pkg->get('makkahNights') : 0;
        $mdN = $pkg ? (int) $pkg->get('madinahNights') : 0;
        $first = $trip ? (int) $trip['mkFirst'] : 0;

        if ($first === 0 && $pkg && (string) $pkg->get('umrahKey') !== '' && (!$trip || (string) ($trip['stay'] ?? '') !== 'MK') && $mkN > 1) {
            $first = (int) ceil($mkN / 2);
        }

        /* Makkah nights before Madinah (typed on the flight group): 4 Makkah, 6 Madinah, 4 Makkah. Same Makkah hotel both times. */
        if ($first > 0 && $first < $mkN && $pkg && trim((string) $pkg->get('makkahHotel2')) === '') {
            $plan = [
                [trim((string) $pkg->get('makkahHotel')), $first, 'Makkah'],
                [trim((string) $pkg->get('madinahHotel')), $mdN, 'Madinah'],
                [trim((string) $pkg->get('makkahHotel')), $mkN - $first, 'Makkah'],
            ];
        } else {
            $plan = [
                [$pkg ? trim((string) $pkg->get('makkahHotel')) : '', $mkN, 'Makkah'],
                [$pkg ? trim((string) $pkg->get('madinahHotel')) : '', $mdN, 'Madinah'],
                [$pkg ? trim((string) $pkg->get('makkahHotel2')) : '', $pkg ? (int) $pkg->get('makkahNights2') : 0, 'Makkah'],
            ];
        }

        if ($pkg && $cursor !== '') {
            foreach ($plan as [$name, $nights, $city]) {
                if ($name === '' || $nights < 1) {
                    continue;
                }

                $outDate = date('Y-m-d', strtotime($cursor . ' +' . $nights . ' days'));
                $hotel = $this->em->getRDBRepository('CHotel')->where(['name' => $name])->findOne();

                foreach ($groups as $g) {
                    $rooms = max(1, (int) ceil($g['n'] / $this->cap($g['room'])));
                    $stays[] = [
                        'hotelId' => $hotel ? $hotel->getId() : '', 'hotelName' => $name, 'city' => $city, 'meal' => 'RO',
                        'roomType' => $g['room'], 'rooms' => $rooms, 'sharing' => $g['sharing'], 'beds' => $g['n'],
                        'checkIn' => $cursor, 'checkOut' => $outDate,
                    ];
                }

                $cursor = $outDate;
            }
        }

        $agent = (string) $b->get('agentName');
        $base = [
            'status' => 'Pending',
            'agentName' => $agent,
            'packageName' => 'Umrah Package',
            'familyHead' => $mut ? $mut[0]['name'] : '',
            'passportNo' => $mut ? $mut[0]['passport'] : '',
            'mutamers' => json_encode($mut, JSON_UNESCAPED_UNICODE),
            'guestNames' => implode(', ', array_map(fn($m) => $m['name'], $mut)),
            'adults' => $adults, 'children' => $children, 'infants' => $infants, 'pax' => count($mut),
            'beds' => $adults + $children,
            'travelDate' => $arrive !== '' ? $arrive : null,
            'departureDate' => $arrive,
            'departureFlight' => (string) ($leg['flightCode'] ?? ''),
            'departureFlightNo' => (string) ($leg['flightNo'] ?? ''),
            'departureSector' => (string) ($leg['depCode'] ?? ''),
            'depDepartureAt' => $at($leg['depDate'] ?? '', $leg['depTime'] ?? ''),
            'depArrivalAt' => $at($leg['arrDate'] ?? '', $leg['arrTime'] ?? ''),
            'returnFlight' => (string) ($ret['flightCode'] ?? ''),
            'returnFlightNo' => (string) ($ret['flightNo'] ?? ''),
            'returnSector' => trim((string) ($ret['depCode'] ?? '')) !== '' ? trim((string) $ret['depCode']) . ' - ' . trim((string) ($ret['destCode'] ?? '')) : (string) ($ret['destCode'] ?? ''), // coming-from airport (JED / MED ...) to Pakistan
            'retDepartureAt' => $at($ret['depDate'] ?? '', $ret['depTime'] ?? ''),
            'retArrivalAt' => $at($ret['arrDate'] ?? '', $ret['arrTime'] ?? ''),
            'description' => 'Auto-created from package booking ' . $b->get('name') . ' [PKG-BK:' . $b->getId() . ']' . ($ownNote ? "\n" . implode("\n", $ownNote) : ''),
        ];

        /* flight numbers, timings and the Makkah / Madinah transport typed on the flight group of the Umrah sheet: they reach only the voucher */
        $rows = [];
        $trip = $this->trip($pkg);

        if (!$trip && $pkg && (string) $pkg->get('umrahKey') !== '') {
            $trip = ['outNo' => '', 'outDep' => '', 'outArr' => '', 'outArrDay' => 0, 'inNo' => '', 'inDep' => '', 'inArr' => '', 'inArrDay' => 0, 'mkFirst' => 0, 'legs' => []];
        }

        if ($trip) {
            $on = fn($d, $n) => $d !== '' ? date('Y-m-d', strtotime(substr($d, 0, 10) . ' +' . (int) $n . ' days')) : '';

            if ($trip['outNo'] !== '') {
                $base['departureFlightNo'] = $trip['outNo'];
            }

            if ($trip['outDep'] !== '' && $arrive !== '') {
                $base['depDepartureAt'] = $at($leg['depDate'] ?? $arrive, $trip['outDep']);
            }

            if ($trip['outArr'] !== '' && $arrive !== '') {
                $base['depArrivalAt'] = $at($on($arrive, $trip['outArrDay']), $trip['outArr']);
            }

            if ($trip['inNo'] !== '') {
                $base['returnFlightNo'] = $trip['inNo'];
            }

            $rd = (string) ($ret['depDate'] ?? '');

            if ($trip['inDep'] !== '' && $rd !== '') {
                $base['retDepartureAt'] = $at($rd, $trip['inDep']);
            }

            if ($trip['inArr'] !== '' && $rd !== '') {
                $base['retArrivalAt'] = $at($on($rd, $trip['inArrDay']), $trip['inArr']);
            }

            $svc = ['ZIYARAT MAKKAH' => 'Ziarat Makkah', 'ZIYARAT MADINAH' => 'Ziarat Madinah', 'MAKKAH - MADINAH' => 'Makkah → Madinah', 'MADINAH - MAKKAH' => 'Madinah → Makkah', 'MAKKAH - JEDDAH AIRPORT' => 'Jeddah Airport', 'MADINAH - JEDDAH AIRPORT' => 'Jeddah Airport'];

            $legs = $trip['legs'];

            if (!$legs) {
                $legs = $this->standardLegs($mkN, $mdN, $first);
            }

            foreach ($legs as $l) {
                $parts = array_map('trim', explode(' - ', (string) $l['route']));
                $rows[] = [
                    'route' => $l['route'], 'serviceType' => $svc[$l['route']] ?? 'Airport Transfer', 'vehicleType' => $l['vehicle'],
                    'travelDate' => $arrive !== '' ? $on($arrive, $l['day']) : '', 'pickupTime' => $l['time'], 'confirmed' => 'No',
                    'pickupLocation' => count($parts) > 1 ? $parts[0] : $l['route'], 'dropoffLocation' => count($parts) > 1 ? $parts[1] : '',
                ];
            }
        }

        if ($existing) {
            unset($base['status'], $base['description']);
            $existing->set($base);

            /* a voucher still Pending / Draft is refreshed with the hotel sectors and transport of the booking */
            if ($stays) {
                $existing->set('accommodation', json_encode($stays, JSON_UNESCAPED_UNICODE));
            }

            if ($rows) {
                $existing->set('transportRows', json_encode($rows, JSON_UNESCAPED_UNICODE));
            }

            $this->em->saveEntity($existing);

            if ($rows) {
                try {
                    $this->transports->sync($this->em->getEntityById('CHotelVoucher', $existing->getId()));
                } catch (\Throwable $x) {
                }
            }

            return;
        }

        $v = $this->em->getNewEntity('CHotelVoucher');
        $v->set($base);

        if ($stays) {
            $v->set('accommodation', json_encode($stays, JSON_UNESCAPED_UNICODE));
        }

        if ($rows) {
            $v->set('transportRows', json_encode($rows, JSON_UNESCAPED_UNICODE));
        }

        try {
            $this->em->saveEntity($v);
        } catch (\Throwable $x) {
            if (!$stays) {
                throw $x;
            }

            /* hotel full / invalid: keep the voucher, without hotel lines, and say why */
            $v = $this->em->getNewEntity('CHotelVoucher');
            $v->set($base);
            $v->set('description', $base['description'] . "\nHotel lines NOT added: " . $x->getMessage());

            if ($rows) {
                $v->set('transportRows', json_encode($rows, JSON_UNESCAPED_UNICODE));
            }

            $this->em->saveEntity($v);
        }

        if ($rows) {
            try {
                $this->transports->sync($this->em->getEntityById('CHotelVoucher', $v->getId()));
            } catch (\Throwable $x) {
            }
        }

        $this->em->getPDO()->prepare('UPDATE c_package_booking SET voucher_no = ? WHERE id = ?')->execute([(string) $v->get('name'), $b->getId()]);
    }
}
