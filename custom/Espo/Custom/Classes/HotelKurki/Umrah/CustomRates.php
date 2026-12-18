<?php

namespace Espo\Custom\Classes\HotelKurki\Umrah;

use Espo\Core\InjectableFactory;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\Custom\Classes\HotelKurki\Accounting\Quote;
use Espo\Custom\Classes\HotelKurki\Accounting\RateBook;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\Custom\Classes\HotelKurki\VoucherFromBooking;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Website "Create custom package".
 *
 *  - flight: a Manage Groups flight (Umrah plan group): date, airline, flight numbers, fares
 *  - hotels: the CRM Rate Cards (Selling, Direct customers), any hotel with a rate for the chosen room type
 *  - nights: the customer's own choice in Makkah and Madinah (not tied to the flight)
 *  - visa and transport: the CRM price lists, priced by the same Quote engine the voucher form uses
 *  - the hotel room is charged PER PERSON (rate card per person x nights), the voucher stays are per bed
 *
 * price() is used for the live quote on the website and again when the booking is saved, so the customer pays
 * exactly what the voucher in the CRM carries.
 */
class CustomRates
{
    public const ROOMS = ['Double', 'Triple', 'Quad'];
    public const AGENT = 'Direct Customers';
    public const PKG = 'Umrah Package';
    public const MAX_NIGHTS = 30;

    private const COLS = ['Double' => 'doubleRate', 'Triple' => 'tripleRate', 'Quad' => 'quadRate'];

    /** One plain hotel name for the website: the first name, without "or similar". */
    public static function plainName(string $n): string
    {
        $n = preg_replace('/\s*\bOR\s+SIMILAR\b/i', '', $n) ?? $n;
        $n = trim(explode('/', $n)[0]);

        return trim(preg_replace('/\s*\bSIMILAR\b/i', '', $n) ?? $n);
    }

    private RateBook $rb;
    private VoucherAccounts $acc;
    private Quote $quote;
    private \Espo\Custom\Classes\HotelKurki\VoucherTransports $transports;

    public function __construct(private EntityManager $em, InjectableFactory $f)
    {
        $this->rb = $f->create(RateBook::class);
        $this->acc = $f->create(VoucherAccounts::class);
        $this->quote = $f->create(Quote::class);
        $this->transports = $f->create(\Espo\Custom\Classes\HotelKurki\VoucherTransports::class);
    }

    private string $agentName = self::AGENT;
    private ?string $agentId = null;
    private ?string $agentAccount = null;
    private string $label = 'WEBSITE';

    /** P127: price and book for a portal agent (the agent's own rates and account) instead of Direct Customers */
    public function forAgent(string $name, string $id, ?string $accountId): self
    {
        $this->agentName = $name;
        $this->agentId = $id !== '' ? $id : null;
        $this->agentAccount = $accountId ?: null;
        $this->label = 'PORTAL';

        return $this;
    }

    private function ctx(): array
    {
        return ['agentId' => $this->agentId, 'customerType' => $this->agentId ? 'Sale Agent' : 'Direct', 'package' => self::PKG, 'meal' => 'RO'];
    }

    private static function cityOfHotel(Entity $h): string
    {
        $t = (string) $h->get('city') . ' ' . (string) $h->get('name');

        if (preg_match('/madin|medin|madina/i', (string) $h->get('city'))) {
            return 'Madinah';
        }

        if (preg_match('/makk|mecca|makka/i', (string) $h->get('city'))) {
            return 'Makkah';
        }

        return VoucherFromBooking::cityOf($t);
    }

    private function usable(array $g): bool
    {
        return (string) ($g['outDate'] ?? '') >= date('Y-m-d') && (int) ($g['openSeats'] ?? 0) > 0 && (float) ($g['fare'] ?? 0) > 0;
    }

    private static function legs($j): array
    {
        $a = is_string($j) ? json_decode($j, true) : $j;
        $o = [];

        foreach (is_array($a) ? $a : [] as $leg) {
            if (is_array($leg) && isset($leg['depCode'])) {
                $o[] = $leg;
            }
        }

        return $o;
    }

    private static function flightNo(array $l): string
    {
        $no = strtoupper(trim((string) ($l['flightNo'] ?? '')));
        $code = strtoupper(trim((string) ($l['flightCode'] ?? '')));

        return $no !== '' && $code !== '' && !preg_match('/^[A-Z]{2}/', $no) ? $code . $no : $no;
    }

    private ?array $gcache = null;

    /**
     * The Manage Groups list: every Opened group with seats left and a price on its seat lot.
     * Returns id => group (outDate, inDate, sector, openSeats, fare, childFare, infantFare, trip ...).
     */
    private function openGroups(): array
    {
        if ($this->gcache !== null) {
            return $this->gcache;
        }

        $air = [];

        foreach ($this->em->getRDBRepository('CFlight')->find() as $f) {
            $air[$f->getId()] = ['name' => (string) $f->get('name'), 'code' => (string) $f->get('code')];
        }

        $inf = 0.0;

        try {
            $inf = (float) (Pricer::load($this->em)['rates']['infant'] ?? 0);
        } catch (\Throwable $e) {
        }

        $lots = [];

        foreach ($this->em->getRDBRepository('CSeatLot')->find() as $l) {
            $lots[(string) $l->get('groupId')][] = $l;
        }

        $out = [];

        foreach ($this->em->getRDBRepository('CAirGroup')->where(['status' => 'Opened'])->order('departureDate')->find() as $g) {
            $o = self::legs($g->get('outbound'));
            $r = self::legs($g->get('inbound'));

            if (!$o) {
                continue;
            }

            $opened = 0;
            $best = null;

            foreach ($lots[$g->getId()] ?? [] as $l) {
                $opened += (int) $l->get('seatsOpened');

                if ((float) $l->get('adultPrice') > 0 && (!$best || (float) $l->get('adultPrice') < (float) $best->get('adultPrice'))) {
                    $best = $l;
                }
            }

            $left = $opened - (int) $g->get('seatsBooked') - (int) $g->get('seatsHeld');
            $codes = [(string) $o[0]['depCode']];

            foreach (array_merge($o, $r) as $l) {
                $codes[] = (string) ($l['destCode'] ?? '');
            }

            $lastO = end($o);
            $outDate = substr((string) ($o[0]['depDate'] ?? $g->get('departureDate')), 0, 10);
            $arrDate = substr((string) ($lastO['arrDate'] ?? ''), 0, 10) ?: $outDate;
            $lastR = $r ? end($r) : [];
            $inDate = $r ? substr((string) ($r[0]['depDate'] ?? ''), 0, 10) : '';
            $a = $air[(string) $g->get('airlineId')] ?? ['name' => '', 'code' => ''];
            $day = fn ($d1, $d2) => $d1 !== '' && $d2 !== '' ? (int) round((strtotime($d2) - strtotime($d1)) / 86400) : 0;
            $fn = fn (array $ls) => implode(' + ', array_filter(array_map([self::class, 'flightNo'], $ls)));
            $out[(string) $g->getId()] = [
                'id' => (string) $g->getId(), 'pnr' => (string) $g->get('pnr'), 'groupNo' => (string) $g->get('name'), 'airline' => $a['name'], 'code' => $a['code'],
                'flightCode' => (string) ($o[0]['flightCode'] ?? '') ?: $a['code'],
                'sector' => implode('-', array_filter($codes)), 'from' => (string) $o[0]['depCode'], 'outDate' => $outDate, 'inDate' => $inDate,
                'openSeats' => max(0, $left), 'bag' => (string) ($o[0]['baggage'] ?? ''),
                'fare' => $best ? (float) $best->get('adultPrice') : 0.0, 'childFare' => $best ? (float) $best->get('childPrice') : 0.0,
                'infantFare' => $best && (float) $best->get('infantPrice') > 0 ? (float) $best->get('infantPrice') : $inf,
                'trip' => [
                    'outNo' => $fn($o), 'outDep' => (string) ($o[0]['depTime'] ?? ''), 'outArr' => (string) ($lastO['arrTime'] ?? ''), 'outArrDay' => $day($outDate, $arrDate),
                    'inNo' => $fn($r), 'inDep' => (string) ($r[0]['depTime'] ?? ''), 'inArr' => (string) ($lastR['arrTime'] ?? ''), 'inArrDay' => $r ? $day($inDate, substr((string) ($lastR['arrDate'] ?? ''), 0, 10)) : 0,
                ],
            ];
        }

        return $this->gcache = $out;
    }

    /** @return array{0:?array,1:null} the open group */
    private function group(string $gid): array
    {
        $g = $this->openGroups()[$gid] ?? null;

        return [$g && $this->usable($g) ? $g : null, null];
    }

    /** Open flights (Manage Groups) and the hotels that have a selling rate in the Rate Cards. */
    public function catalog(): array
    {
        $groups = [];

        foreach ($this->openGroups() as $g) {
            if (!$this->usable($g)) {
                continue;
            }

            $groups[] = [
                'id' => $g['id'], 'pnr' => $g['pnr'], 'sector' => $g['sector'], 'from' => $g['from'], 'airline' => $g['airline'], 'code' => $g['code'],
                'out' => $g['outDate'], 'in' => $g['inDate'], 'seats' => $g['openSeats'], 'bag' => $g['bag'], 'mkN' => 4, 'mdN' => 4,
                'fare' => $g['fare'], 'cfare' => $g['childFare'] ?: $g['fare'], 'ifare' => $g['infantFare'], 'trip' => $g['trip'],
            ];
        }

        usort($groups, fn ($x, $y) => strcmp($x['out'], $y['out']));

        $today = date('Y-m-d');
        $rooms = [];

        foreach ($this->em->getRDBRepository('CRateCard')->where(['kind' => 'Selling'])->find() as $c) {
            if (((string) $c->get('effectiveTo') !== '' && (string) $c->get('effectiveTo') < $today) || (string) $c->get('customerId') !== ''
                || !in_array((string) ($c->get('customerType') ?: 'All'), ['All', 'Direct'], true)
                || !in_array((string) $c->get('packageName'), ['', self::PKG], true) || !in_array((string) $c->get('meal'), ['', 'RO'], true)) {
                continue;
            }

            foreach (self::COLS as $room => $col) {
                if ((float) $c->get($col) > 0 && $c->get('hotelId')) {
                    $rooms[(string) $c->get('hotelId')][$room] = 1;
                }
            }
        }

        $mk = [];
        $md = [];

        foreach ($rooms as $hid => $r) {
            $h = $this->em->getEntityById('CHotel', (string) $hid);

            if (!$h || !in_array((string) $h->get('hotelStatus'), ['', 'Active', 'Under Contract'], true)) {
                continue;
            }

            $city = self::cityOfHotel($h);
            $row = ['id' => (string) $h->getId(), 'name' => self::plainName((string) $h->get('name')), 'dist' => (string) $h->get('distanceNote'), 'rooms' => array_values(array_filter(self::ROOMS, fn ($x) => isset($r[$x])))];

            $row['off'] = HotelOffers::pct((string) $h->getId());

            if ($city === 'Makkah') {
                $mk[] = $row;
            } elseif ($city === 'Madinah') {
                $md[] = $row;
            }
        }

        $by = fn ($x, $y) => strcmp($x['name'], $y['name']);
        usort($mk, $by);
        usort($md, $by);

        return ['groups' => $groups, 'mk' => $mk, 'md' => $md, 'rooms' => self::ROOMS, 'vehicles' => $this->vehicles()];
    }

    /** "MK::6,MD::8,MK::6" (city, hotel id, nights) -> stays. Two or three stays, the city changes each time. */
    public static function parseSegs(string $t): ?array
    {
        $out = [];

        foreach (explode(',', $t) as $p) {
            $x = explode(':', trim($p));
            $c = strtoupper($x[0] ?? '');
            $n = (int) ($x[2] ?? 0);

            if (!in_array($c, ['MK', 'MD'], true) || $n < 1 || $n > self::MAX_NIGHTS) {
                return null;
            }

            if ($out && end($out)['c'] === $c) {
                return null;
            }

            $out[] = ['c' => $c, 'h' => preg_replace('/[^A-Za-z0-9]/', '', (string) ($x[1] ?? '')), 'n' => $n];
        }

        return count($out) >= 2 && count($out) <= 3 ? $out : null;
    }

    /** Dates of the stays, one after the other from the day the flight lands. */
    public function dates(array $g, array $segs): array
    {
        $t = is_array($g['trip'] ?? null) ? $g['trip'] : [];
        $arrive = date('Y-m-d', strtotime(substr((string) $g['outDate'], 0, 10) . ' +' . (int) ($t['outArrDay'] ?? 0) . ' days'));
        $cur = $arrive;
        $span = [];

        foreach ($segs as $sg) {
            $end = date('Y-m-d', strtotime($cur . ' +' . $sg['n'] . ' days'));
            $span[] = [$cur, $end];
            $cur = $end;
        }

        return ['arrive' => $arrive, 'span' => $span, 'end' => $cur];
    }

    /**
     * Per person, per night average selling rate of one hotel stay in PKR (and the cost in SAR), from the Rate Cards.
     *
     * @return array{sell:float, cost:float}|null null when a night has no rate
     */
    public function perBed(string $hotelId, string $room, string $in, string $out): ?array
    {
        $col = RateBook::column($room);

        if (!$col) {
            return null;
        }

        $sell = $this->rb->stay($hotelId, 'Selling', $in, $out, $room, $this->ctx());

        if (!$sell) {
            return null;
        }

        $tot = 0.0;

        foreach ($sell as $n) {
            $v = $this->acc->convert($n['rate'] / max(1, $col[1]), $n['currency'], 'PKR');

            if ($v <= 0) {
                return null;
            }

            $tot += $v;
        }

        $cost = 0.0;
        $cs = $this->rb->stay($hotelId, 'Cost', $in, $out, $room, $this->ctx());

        if ($cs) {
            foreach ($cs as $n) {
                $cost += $this->acc->convert($n['rate'] / max(1, $col[1]), $n['currency'], 'SAR');
            }

            $cost = round($cost / count($cs), 2);
        }

        return ['sell' => round($tot / count($sell), 2), 'cost' => $cost];
    }

    /** Which transport route is which leg: 'JM' Jeddah to Makkah, 'MD' Makkah to Madinah, 'DJ' Madinah to Jeddah, 'ZM' / 'ZD' ziyarat of Makkah / Madinah */
    private static function legKey(string $t): ?string
    {
        preg_match_all('/jedd|jed|jidd|makk|mecc|mak|madin|medin|med/i', $t, $m);
        $seq = [];

        foreach ($m[0] as $x) {
            $x = strtolower($x);
            $c = str_starts_with($x, 'j') ? 'J' : (str_starts_with($x, 'mak') || str_starts_with($x, 'mec') ? 'M' : 'D');

            if (!$seq || end($seq) !== $c) {
                $seq[] = $c;
            }
        }

        if (preg_match('/ziy|ziar/i', $t)) {
            return count($seq) === 1 ? 'Z' . $seq[0] : null;
        }

        return count($seq) === 2 ? $seq[0] . $seq[1] : null;
    }

    private ?array $routeMap = null;

    private function routeMap(): array
    {
        if ($this->routeMap !== null) {
            return $this->routeMap;
        }

        $m = [];

        foreach ($this->em->getRDBRepository('CTransportRoute')->find() as $r) {
            if ((string) $r->get('status') === 'Inactive') {
                continue;
            }

            $name = trim((string) $r->get('name'));
            $key = self::legKey($name) ?? self::legKey((string) $r->get('fullTitle'));

            if ($key && $name !== '') {
                $m[$key][] = $name;
            }
        }

        return $this->routeMap = $m;
    }

    /** Vehicles the customer can choose: active transport types (those marked for customers when any is). @return array<int,array{name:string,shared:bool}> */
    public function vehicles(): array
    {
        $all = [];
        $cust = [];

        foreach ($this->em->getRDBRepository('CTransportType')->find() as $t) {
            if ((string) $t->get('status') === 'Inactive' || trim((string) $t->get('name')) === '') {
                continue;
            }

            $row = ['name' => trim((string) $t->get('name')), 'shared' => (bool) $t->get('fullCharges')];
            $all[] = $row;

            if ($t->get('allowCustomer')) {
                $cust[] = $row;
            }
        }

        $list = $cust ?: $all;
        $ok = [];

        foreach ($list as $v) {
            if ($this->plan($v['name'], date('Y-m-d'), [['c' => 'MK', 'n' => 4], ['c' => 'MD', 'n' => 4]]) !== null) {
                $ok[] = $v;
            }
        }

        return $ok;
    }

    /**
     * The transfers of one trip for a vehicle, with the exact route names that have a rate in the Transport Rate list:
     * airport to the first city, a transfer between each two stays, the last city to the airport, and a ziyarat of each
     * city visited (when it is stayed 2 nights or more). Null when a transfer has no rate.
     */
    public function plan(string $vehicle, string $arrive, array $segs, int $seated = 1, string $opt = ''): ?array
    {
        $map = $this->routeMap();
        $names = ['MK' => 'Makkah', 'MD' => 'Madinah'];
        $leg = fn (string $a, string $b) => ($a === 'JD' ? 'J' : $a) . $b;
        $legs = [];
        $day = 0;
        $prev = 'J';
        $zi = [];
        $xn = 0; /* HKP41: first hotel-to-hotel move is x, the second is y */

        foreach ($segs as $k => $sg) {
            $city = $sg['c'] === 'MK' ? 'M' : 'D';
            $legs[] = [$prev . $city, $prev === 'J' ? 'Airport Transfer' : ($names[$segs[$k - 1]['c']] . ' → ' . $names[$sg['c']]), $day, true, $prev === 'J' ? '' : ($xn++ === 0 ? 'x' : 'y')];

            if (!isset($zi[$city])) {
                $zi[$city] = true;
                $legs[] = ['Z' . $city, 'Ziarat ' . $names[$sg['c']], $day + min(1, $sg['n'] - 1), false, $city === 'M' ? 'm' : 'd'];
            }

            $day += $sg['n'];
            $prev = $city;
        }

        $legs[] = [$prev . 'J', 'Jeddah Airport', $day, true, 'r'];
        $rows = [];

        /* HKP41: a private vehicle carries the airport trip only; every extra move is priced by bus */
        $isPriv = false;

        foreach ($this->em->getRDBRepository('CTransportType')->find() as $t0) {
            if (strcasecmp(trim((string) $t0->get('name')), $vehicle) === 0 && $t0->get('fullCharges')) {
                $isPriv = true;
            }
        }

        $busV = $isPriv ? $this->busName() : '';

        foreach ($legs as [$key, $svc, $d, $must, $ok]) {
            if ($ok !== '' && strpos($opt, $ok) === false) {
                continue;
            }

            $date = date('Y-m-d', strtotime($arrive . ' +' . $d . ' days'));
            $vh = ($ok !== '' && $busV !== '') ? $busV : $vehicle;
            $found = null;

            foreach ($map[$key] ?? [] as $rn) {
                if ($this->quote->transportRate($rn, $vh, $date, $this->agentName, 1)) {
                    $found = $rn;
                    break;
                }
            }

            if (!$found) {
                if ($must) {
                    return null;
                }

                continue;
            }

            $p = array_map('trim', explode(' - ', $found));
            $rows[] = ['route' => $found, 'serviceType' => $svc, 'vehicleType' => $vh, 'travelDate' => $date, 'pickupTime' => '', 'confirmed' => 'No',
                'pickupLocation' => count($p) > 1 ? $p[0] : $found, 'dropoffLocation' => count($p) > 1 ? $p[1] : ''];
        }

        /* a car or van carries only so many guests: one booking line per vehicle needed, for every transfer */
        $cap = self::vehicleCap($vehicle);
        $isShared = false;

        foreach ($this->em->getRDBRepository('CTransportType')->find() as $t) {
            if (strcasecmp(trim((string) $t->get('name')), $vehicle) === 0 && $t->get('fullCharges')) {
                $isShared = true;
            }
        }

        if ($isShared && $cap > 0 && $seated > $cap) {
            $n = (int) ceil($seated / $cap);
            $all = [];

            foreach ($rows as $r) {
                for ($k = 0, $rep = ($r['vehicleType'] === $vehicle ? $n : 1); $k < $rep; $k++) {
                    $all[] = $r;
                }
            }

            $rows = $all;
        }

        return $rows;
    }

    /** HKP41: the bus used for the extra moves of a private-vehicle trip: the first active shared-price type offered to customers */
    private function busName(): string
    {
        $any = '';

        foreach ($this->em->getRDBRepository('CTransportType')->find() as $t) {
            $n = trim((string) $t->get('name'));

            if ((string) $t->get('status') === 'Inactive' || $n === '' || $t->get('fullCharges')) {
                continue;
            }

            if ($t->get('allowCustomer')) {
                return $n;
            }

            $any = $any ?: $n;
        }

        return $any;
    }

    /** Guests a vehicle carries, read from its name: "CAR (4 PAX)" 4, "STARIA (7 SEATER)" 7; 0 when the name says nothing */
    public static function vehicleCap(string $name): int
    {
        return preg_match('/(\d+)\s*(pax|seat)/i', $name, $m) ? (int) $m[1] : 0;
    }

    /** Price of the transport rows for one traveller in PKR (a bus is per person, a car is for the whole group) */
    private function planPrice(array $rows, int $pax = 1): float
    {
        $t = 0.0;

        foreach ($rows as $r) {
            $x = $this->quote->transportRate($r['route'], $r['vehicleType'], $r['travelDate'], $this->agentName, max(1, $pax));
            $t += $x ? $this->acc->convert((float) $x[0], (string) $x[1], 'PKR') : 0;
        }

        return round($t);
    }

    /**
     * Price and describe one custom package.
     *
     * @param array $in gid, segs ("MK:hotelId:6,MD:hotelId:8,MK:hotelId:6"), room, a, c, i, tr (vehicle name or ''), gender ('M'|'F' of the first adult)
     * @return array{ok:bool, message?:string, ...}
     */
    public function price(array $in): array
    {
        $fail = fn (string $m) => ['ok' => false, 'message' => $m];
        [$g] = $this->group((string) ($in['gid'] ?? ''));

        if (!$g) {
            return $fail('This flight is no longer open. Please choose another.');
        }

        $room = (string) ($in['room'] ?? '');
        $segs = self::parseSegs((string) ($in['segs'] ?? ''));
        $a = max(0, (int) ($in['a'] ?? 1));
        $c = max(0, (int) ($in['c'] ?? 0));
        $i = max(0, (int) ($in['i'] ?? 0));

        if (!in_array($room, self::ROOMS, true)) {
            return $fail('Please choose a room type.');
        }

        if (!$segs) {
            return $fail('Please choose your stays: between 1 and ' . self::MAX_NIGHTS . ' nights each.');
        }

        if ($a < 1 || $i > $a || $a + $c + $i > 30) {
            return $fail('Please check the number of travellers.');
        }

        $d = $this->dates($g, $segs);
        $arrive = $d['arrive'];
        $stays = [];
        $lines = [];
        $save = 0.0;
        $offNames = [];

        foreach ($segs as $k => $sg) {
            $h = $this->em->getEntityById('CHotel', $sg['h']);
            $city = $sg['c'] === 'MK' ? 'Makkah' : 'Madinah';

            if (!$h || self::cityOfHotel($h) !== $city) {
                return $fail('Please choose a ' . $city . ' hotel for stay ' . ($k + 1) . '.');
            }

            [$ci, $co] = $d['span'][$k];
            $r = $this->perBed((string) $h->getId(), $room, $ci, $co);

            if (!$r) {
                return $fail($h->get('name') . ' has no ' . $room . ' rate for ' . $ci . ' to ' . $co . '. Please choose another hotel, room type or nights.') + ['code' => 'norate', 'hotel' => (string) $h->getId()];
            }

            $off = HotelOffers::pct((string) $h->getId());
            $old = $r['sell'];

            if ($off > 0) {
                $r['sell'] = round($old * (100 - $off) / 100, 2);
                $save += ($old - $r['sell']) * $sg['n'] * ($a + $c);
                $offNames[] = self::plainName((string) $h->get('name')) . ' ' . $off . '%';
            }

            $stays[] = [
                'hotelId' => (string) $h->getId(), 'hotelName' => (string) $h->get('name'), 'city' => $city, 'meal' => 'RO', 'roomType' => $room,
                'rooms' => max(1, (int) ceil(($a + $c) / max(1, RateBook::column($room)[1]))), 'sharing' => ($in['gender'] ?? 'M') === 'F' ? 'Female Sharing' : 'Male Sharing', 'beds' => $a + $c,
                'checkIn' => $ci, 'checkOut' => $co, 'rateSelling' => $r['sell'], 'rateBuying' => $r['cost'],
            ];
            $lines[] = ['label' => self::plainName((string) $h->get('name')) . ' · ' . $city . ' ' . $sg['n'] . ' nights', 'pp' => round($r['sell'] * $sg['n']), 'old' => $off > 0 ? round($old * $sg['n']) : 0, 'off' => $off];
        }

        $tr = trim((string) ($in['tr'] ?? ''));
        $rows = [];
        $shared = false;

        /* the airport to hotel transfer is compulsory (Saudi rules): no vehicle chosen means the first one that has a rate */
        $tx = preg_replace('/[^xyrmd]/', '', strtolower((string) ($in['tx'] ?? ''))) ?? '';
        $all = $this->vehicles();
        $veh = $tr !== '' ? array_values(array_filter($all, fn ($v) => strcasecmp($v['name'], $tr) === 0)) : [];
        $rows = $veh ? $this->plan($veh[0]['name'], $arrive, $segs, $a + $c, $tx) : null;

        if (!$rows && $tr === '') {
            foreach ($all as $v) {
                $rows = $this->plan($v['name'], $arrive, $segs, $a + $c, $tx);

                if ($rows) {
                    $veh = [$v];
                    break;
                }
            }
        }

        if (!$rows) {
            return $fail('The airport transfer is not available for your stays and extras. Please choose another vehicle or contact us.');
        }

        $shared = $veh[0]['shared'];
        $trName = $veh[0]['name'];

        $mut = [];

        for ($k = 0; $k < $a + $c + $i; $k++) {
            $mut[] = ['name' => 'Guest ' . ($k + 1), 'paxType' => $k < $a ? 'Adult' : ($k < $a + $c ? 'Child' : 'Infant')];
        }

        $q = $this->quote->live([
            'agentName' => $this->agentName, 'sellCurrency' => 'PKR', 'buyCurrency' => 'SAR', 'packageName' => self::PKG, 'pax' => $a + $c + $i,
            'mutamers' => json_encode($mut), 'voucherDate' => date('Y-m-d'), 'accommodation' => json_encode($stays), 'transportRows' => json_encode($rows), 'longStayVisa' => false,
        ]);

        $bad = array_filter(array_merge($q['visa'] ?? [], $q['hotel'] ?? [], $q['transport'] ?? [], $q['other'] ?? []), fn ($l) => !empty($l['missing']));

        if ($bad) {
            $first = array_values($bad)[0];

            return $fail(($first['label'] ?? 'A price') . ': ' . ($first['note'] ?: 'no rate is set up. Please contact us.')) + ['code' => 'missing'];
        }

        $fare = (float) $g['fare'];
        $cfare = (float) ($g['childFare'] ?: $g['fare']);
        $ifare = (float) $g['infantFare'];
        $flight = $a * $fare + $c * $cfare + $i * $ifare;
        $ground = (float) ($q['visaTotal'] ?? 0) + (float) ($q['hotelTotal'] ?? 0) + (float) ($q['transportTotal'] ?? 0) + (float) ($q['otherTotal'] ?? 0);

        return [
            'ok' => true, 'trName' => $trName, 'tx' => $tx, 'arrive' => $arrive, 'end' => $d['end'], 'stays' => $stays, 'rows' => $rows, 'mut' => $mut, 'group' => $g, 'segs' => $segs,
            'trShared' => $shared ? $this->planPrice(array_values(array_filter($rows, fn ($r0) => $r0['vehicleType'] === $trName)), $a + $c + $i) : 0,
            'visa' => round((float) ($q['visaTotal'] ?? 0)), 'hotel' => round((float) ($q['hotelTotal'] ?? 0)), 'transport' => round((float) ($q['transportTotal'] ?? 0)), 'other' => round((float) ($q['otherTotal'] ?? 0)),
            'flight' => round($flight), 'fares' => [$fare, $cfare, $ifare], 'counts' => [$a, $c, $i], 'total' => round($ground + $flight), 'lines' => $lines, 'save' => round($save), 'offerNames' => implode(', ', $offNames),
        ];
    }

    /** Prices for the whole party on the website: flight, visa, hotels, and the price of every transport choice. */
    public function quoteForSite(array $in): array
    {
        $in['a'] = max(1, (int) ($in['a'] ?? 1));
        $in['c'] = max(0, (int) ($in['c'] ?? 0));
        $in['i'] = max(0, (int) ($in['i'] ?? 0));
        $p = $this->price($in);

        if (!$p['ok']) {
            return $p;
        }

        [$a, $c, $i] = $p['counts'];
        $g = $p['group'];
        $veh = [];

        foreach ($this->vehicles() as $v) {
            $rows = $this->plan($v['name'], $p['arrive'], $p['segs'], $a + $c, $p['tx']);

            if ($rows) {
                $ex = [];
                $base = $this->planPrice($this->plan($v['name'], $p['arrive'], $p['segs'], $a + $c, '') ?: [], $a + $c + $i);

                foreach (['x', 'y', 'r', 'm', 'd'] as $o) {
                    $r2 = $this->plan($v['name'], $p['arrive'], $p['segs'], $a + $c, $o);
                    $d2 = $r2 ? $this->planPrice($r2, $a + $c + $i) - $base : 0;

                    if ($d2 > 0) {
                        $ex[$o] = $d2;
                    }
                }

                $legs = [];
                $seen = [];

                foreach ($rows as $r) {
                    if (!isset($seen[$r['route']])) {
                        $seen[$r['route']] = 1;
                        $legs[] = ['svc' => $r['serviceType'], 'route' => $r['route']];
                    }
                }

                $n = $v['shared'] && self::vehicleCap($v['name']) > 0 ? (int) ceil(($a + $c) / self::vehicleCap($v['name'])) : 1;
                $veh[] = ['name' => $v['name'], 'shared' => $v['shared'], 'price' => $this->planPrice($rows, $a + $c + $i), 'legs' => $legs, 'count' => $n, 'ex' => (object) $ex, 'base' => $base];
            }
        }

        $common = ($p['visa'] + $p['hotel'] + ($p['transport'] - $p['trShared']) + $p['other']) / max(1, $a + $c);

        return ['ok' => true, 'counts' => [$a, $c, $i], 'visa' => $p['visa'], 'hotel' => $p['hotel'], 'transport' => $p['transport'], 'trShared' => $p['trShared'], 'flight' => $p['flight'], 'other' => $p['other'], 'total' => $p['total'],
            'adult' => round($common + $p['fares'][0]), 'child' => round($common + $p['fares'][1]), 'infant' => round($p['fares'][2]),
            'lines' => $p['lines'], 'save' => $p['save'] ?? 0, 'arrive' => $p['arrive'], 'end' => $p['end'], 'back' => (string) $g['inDate'], 'vehicles' => $veh, 'trName' => $p['trName'], 'tx' => $p['tx']];
    }

    /** CRM page "Hotel Offers": every hotel of the catalog with its Rate Card price (Triple room, per night) and the offer saved for it */
    public function offerRows(array $saved): array
    {
        $cat = $this->catalog();
        $in = date('Y-m-d', strtotime('+30 days'));
        $out = date('Y-m-d', strtotime('+31 days'));
        $rows = [];

        foreach ([['mk', 'Makkah'], ['md', 'Madinah']] as [$k, $city]) {
            foreach ($cat[$k] as $h) {
                $r = in_array('Triple', $h['rooms'], true) ? $this->perBed($h['id'], 'Triple', $in, $out) : null;
                $s = is_array($saved[$h['id']] ?? null) ? $saved[$h['id']] : [];
                $rows[] = ['id' => $h['id'], 'name' => $h['name'], 'city' => $city, 'rate' => $r ? round($r['sell'] * 3) : 0, 'pct' => (int) ($s['pct'] ?? 0), 'from' => (string) ($s['from'] ?? ''), 'to' => (string) ($s['to'] ?? ''), 'on' => !empty($s['on'])];
            }
        }

        return $rows;
    }

    /** HKOFB the banner written from the offers that are running (used when the banner box is left empty) */
    private static function autoBanner(array $rows): string
    {
        if (!$rows) {
            return '';
        }

        $nice = fn (string $d) => $d !== '' && strtotime($d) ? strtoupper(date('j F Y', strtotime($d))) : '';
        $to = '';
        $cities = [];

        foreach ($rows as $r) {
            $to = $r['to'] !== '' && ($to === '' || $r['to'] > $to) ? $r['to'] : $to;
            $cities[$r['city']] = 1;
        }

        if (count($rows) === 1) {
            $n = trim(explode('(', (string) $rows[0]['name'])[0]);

            return mb_strtoupper($n . ' · ' . $rows[0]['pct'] . '% OFF' . ($to !== '' ? ' · UNTIL ' . $nice($to) : ''));
        }

        $where = count($cities) > 1 ? 'MAKKAH AND MADINAH HOTELS' : strtoupper((string) array_key_first($cities)) . ' HOTELS';

        return 'SAVE UP TO ' . $rows[0]['pct'] . '% ON ' . $where . ($to !== '' ? ' · OFFERS END ' . $nice($to) : '');
    }

    /** the running offers for the website pop-up and the deal cards (Triple room, per night, old and new price) */
    public function offerFeed(): array
    {
        $o = HotelOffers::all();
        $cat = $this->catalog();
        $in = date('Y-m-d', strtotime('+30 days'));
        $out = date('Y-m-d', strtotime('+31 days'));
        $rows = [];
        $until = '';

        foreach ([['mk', 'Makkah'], ['md', 'Madinah']] as [$k, $city]) {
            foreach ($cat[$k] as $h) {
                $pct = HotelOffers::pct($h['id']);
                $r = $pct > 0 && in_array('Triple', $h['rooms'], true) ? $this->perBed($h['id'], 'Triple', $in, $out) : null;

                if (!$r) {
                    continue;
                }

                $to = HotelOffers::until($h['id']);
                $until = $to !== '' && ($until === '' || $to > $until) ? $to : $until;
                $rows[] = ['id' => $h['id'], 'name' => $h['name'], 'city' => $city, 'pct' => $pct, 'old' => round($r['sell'] * 3), 'new' => round($r['sell'] * (100 - $pct) / 100 * 3), 'to' => $to];
            }
        }

        usort($rows, fn ($x, $y) => $y['pct'] <=> $x['pct']);

        $b = trim((string) $o['banner']);
        $b = ($b === '' || $b === 'SAVE UP TO 20% ON MAKKAH AND MADINAH HOTELS') ? self::autoBanner($rows) : $b; /* HKOFB */

        return ['ok' => true, 'name' => $o['name'], 'banner' => $b, 'until' => $until, 'max' => $rows ? $rows[0]['pct'] : 0, 'hotels' => $rows];
    }

    /** Per-person stay price of every hotel for each stay of the plan: the numbers on the hotel cards. */
    public function cards(string $gid, string $segText, string $room): array
    {
        [$g] = $this->group($gid);
        $segs = self::parseSegs($segText);

        if (!$g || !$segs || !in_array($room, self::ROOMS, true)) {
            return [];
        }

        $d = $this->dates($g, $segs);
        $cat = $this->catalog();
        $out = [];

        foreach ($segs as $k => $sg) {
            $out[$k] = [];

            foreach ($cat[$sg['c'] === 'MK' ? 'mk' : 'md'] as $h) {
                $r = in_array($room, $h['rooms'], true) ? $this->perBed($h['id'], $room, $d['span'][$k][0], $d['span'][$k][1]) : null;

                if ($r) {
                    $off = HotelOffers::pct($h['id']);
                    $out[$k][$h['id']] = round($r['sell'] * (100 - $off) / 100 * $sg['n']);

                    if ($off > 0) {
                        $out[$k][$h['id'] . '~'] = round($r['sell'] * $sg['n']);
                    }
                }
            }

            $out[$k] = (object) $out[$k];
        }

        return $out;
    }

    /**
     * The booking in the CRM: a Pending voucher for Direct Customers (hotel lines per bed with the Rate Card rates,
     * transport if ticked, flight numbers and times of the group). Visa is added by the CRM itself when the voucher
     * is Approved, exactly like any other voucher.
     *
     * @param array $p   result of price() for the real traveller counts
     * @param array $pax travellers: gn, sn, sex, pp, type (Adult/Child/Infant)
     * @return array{0:string,1:string} voucher id, voucher number
     */
    public function createVoucher(array $p, array $pax, string $ref, string $contact): array
    {
        $g = $p['group'];
        $t = is_array($g['trip'] ?? null) ? $g['trip'] : [];
        $mut = [];
        $ad = $ch = $inf = 0;

        foreach ($pax as $x) {
            $type = in_array($x['type'], ['Adult', 'Child', 'Infant'], true) ? $x['type'] : 'Adult';
            $mut[] = [
                'name' => trim($x['gn'] . ' ' . $x['sn']), 'passport' => $x['pp'], 'gender' => $x['sex'] === 'F' ? 'Female' : 'Male',
                'paxType' => $type, 'bed' => $type === 'Infant' ? 'No' : 'Yes', 'head' => false,
            ];
            $type === 'Adult' ? $ad++ : ($type === 'Child' ? $ch++ : $inf++);
        }

        if ($mut) {
            $mut[0]['head'] = true; // the first traveller is always an adult
        }

        $at = fn ($d, $tm) => ($d = substr((string) $d, 0, 10)) !== '' ? $d . ' ' . (preg_match('/^\d{1,2}:\d{2}/', (string) $tm) ? substr(str_pad((string) $tm, 5, '0', STR_PAD_LEFT), 0, 5) : '00:00') . ':00' : null;
        $on = fn ($d, $n) => date('Y-m-d', strtotime(substr((string) $d, 0, 10) . ' +' . (int) $n . ' days'));
        $codes = array_values(array_filter(array_map('trim', explode('-', strtoupper((string) $g['sector'])))));
        $flightCode = (string) ($g['flightCode'] ?? '');

        $out = (string) $g['outDate'];
        $in = (string) $g['inDate'];
        $plan = implode(', ', array_map(fn ($x) => $x['city'] . ': ' . $x['hotelName'] . ' ' . $this->nightsOf($x) . ' nights', $p['stays']));
        $v = $this->em->getNewEntity('CHotelVoucher');
        $v->set([
            'status' => 'Pending', 'voucherDate' => date('Y-m-d'), 'agentName' => $this->agentName, 'packageName' => self::PKG, 'sellCurrency' => 'PKR', 'buyCurrency' => 'SAR',
            'familyHead' => $mut ? $mut[0]['name'] : '', 'passportNo' => $mut ? $mut[0]['passport'] : '',
            'mutamers' => json_encode($mut, JSON_UNESCAPED_UNICODE), 'guestNames' => implode(', ', array_map(fn ($m) => $m['name'], $mut)),
            'adults' => $ad, 'children' => $ch, 'infants' => $inf, 'pax' => count($mut), 'beds' => $ad + $ch,
            'travelDate' => $p['arrive'], 'departureDate' => $out,
            'departureFlight' => $flightCode, 'departureFlightNo' => (string) ($t['outNo'] ?? ''), 'departureSector' => $codes[0] ?? '',
            'depDepartureAt' => $at($out, $t['outDep'] ?? ''), 'depArrivalAt' => (string) ($t['outArr'] ?? '') !== '' ? $at($on($out, (int) ($t['outArrDay'] ?? 0)), $t['outArr']) : null,
            'returnFlight' => $flightCode, 'returnFlightNo' => (string) ($t['inNo'] ?? ''), 'returnSector' => count($codes) > 1 ? 'JED - ' . $codes[0] : '',
            'retDepartureAt' => $in !== '' ? $at($in, $t['inDep'] ?? '') : null, 'retArrivalAt' => $in !== '' && (string) ($t['inArr'] ?? '') !== '' ? $at($on($in, (int) ($t['inArrDay'] ?? 0)), $t['inArr']) : null,
            'accommodation' => json_encode($p['stays'], JSON_UNESCAPED_UNICODE), 'transportRows' => $p['rows'] ? json_encode($p['rows'], JSON_UNESCAPED_UNICODE) : '',
            'description' => "{$this->label} CUSTOM PACKAGE $ref\nHotel room charged per person. " . $plan . ".\nFlight group " . $g['sector'] . ' ' . $out . " (staff to hold the seats).\n" . $contact,
        ]);
        if ($this->agentAccount) {
            $v->set('accountId', $this->agentAccount);
        }
        $this->em->saveEntity($v);

        if ($p['rows']) {
            try {
                $this->transports->sync($this->em->getEntityById('CHotelVoucher', $v->getId()));
            } catch (\Throwable $x) {
            }
        }

        return [(string) $v->getId(), (string) $v->get('name')];
    }

    private function nightsOf(array $s): int
    {
        return (int) round((strtotime((string) $s['checkOut']) - strtotime((string) $s['checkIn'])) / 86400);
    }

    /** Flight fares as charges on the voucher (the accounts post them). */
    public function flightCharges(string $voucherId, array $p): void
    {
        $g = $p['group'];
        [$fare, $cfare, $ifare] = $p['fares'];
        [$a, $c, $i] = $p['counts'];
        $lbl = trim(($g['sector'] ?? '') . ' ' . ($g['outDate'] ?? ''));

        foreach ([['Adult', $a, $fare], ['Child', $c, $cfare], ['Infant', $i, $ifare]] as [$k, $n, $rate]) {
            if ($n < 1 || $rate <= 0) {
                continue;
            }

            $this->em->createEntity('CCharge', [
                'voucherId' => $voucherId, 'chargeDate' => date('Y-m-d'), 'chargeType' => 'Other', 'detail' => 'Air ticket ' . $k . ' ' . $lbl,
                'qty' => $n, 'sellRate' => $rate, 'sellCurrency' => 'PKR', 'costRate' => 0, 'costCurrency' => 'PKR', 'status' => 'Active', 'auto' => false,
            ]);
        }
    }
}
