<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\ORM\EntityManager;

/**
 * HKP2 Arrivals & Departures, Departure Intimation and Pax Movement (from the flights kept on the vouchers).
 * ?entryPoint=flightMovement&type=arr|dep|pax&from=..&to=..&airport=..&flight=..&t1=00&t2=23&status=live|approved[&csv=1]
 */
class FlightMovement implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl) {}

    private static function json(mixed $v): array
    {
        $a = json_decode((string) $v, true);

        return is_array($a) ? array_values(array_filter($a, 'is_array')) : [];
    }

    private static function up(mixed $v): string
    {
        return mb_strtoupper(trim((string) $v));
    }

    private static function nice(string $d): string
    {
        $t = strtotime($d);

        return $t ? strtoupper(date('d F Y', $t)) : '';
    }

    /** [flight, sector, date Y-m-d, time H:i] of the arrival ($dir arr) or the departure ($dir dep) */
    private static function leg($v, string $dir): array
    {
        $p = $dir === 'arr' ? 'departure' : 'return';
        $code = trim((string) $v->get($p . 'Flight'));
        $no = trim((string) $v->get($p . 'FlightNo'));
        $sector = trim((string) $v->get($p . 'Sector'));
        $at = (string) $v->get($dir === 'arr' ? 'depArrivalAt' : 'retDepartureAt');
        $year = substr((string) ($v->get('travelDate') ?: date('Y-m-d')), 0, 4);
        $date = substr($at, 0, 10);
        $time = $at !== '' ? substr($at, 11, 5) : '';
        $flight = $no === '' ? $code : (($code !== '' && stripos($no, $code) === 0) ? $no : trim($code . ' ' . $no));

        if (stripos($code, 'Flight:') === 0) {
            $flight = preg_match('/Flight:\s*([^|]+)/i', $code, $m) ? trim($m[1]) : '';
            $sector = preg_match('/Sector:\s*([^|]+)/i', $code, $m) ? trim($m[1]) : '';
            $label = $dir === 'arr' ? 'Arrival' : 'Departure';

            if (preg_match('/' . $label . ':\s*(\d{1,2})-([A-Za-z]{3})\s*-?\s*(\d{1,2}:\d{2})/i', $code, $m)) {
                $t = strtotime($m[1] . ' ' . $m[2] . ' ' . $year);
                $date = $t ? date('Y-m-d', $t) : '';
                $time = $m[3];
            }
        }

        return [$flight, $sector, $date, $time];
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('ArrivalReport') || !$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $type = in_array($request->getQueryParam('type'), ['arr', 'dep', 'pax'], true) ? $request->getQueryParam('type') : 'arr';
        $from = P::date($request->getQueryParam('from'), $today);
        $to = P::date($request->getQueryParam('to'), date('Y-m-d', strtotime($from . ' +30 days')));

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $airport = self::up($request->getQueryParam('airport'));
        $flightF = self::up($request->getQueryParam('flight'));
        $t1 = max(0, min(23, (int) ($request->getQueryParam('t1') ?? 0)));
        $t2 = max(0, min(23, (int) ($request->getQueryParam('t2') ?? 23)));
        $live = $request->getQueryParam('status') !== 'approved';
        $where = $live ? ['status!=' => 'Cancelled'] : ['status' => 'Approved'];
        $ev = [];
        $airports = [];
        $flights = [];

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where($where)->order('serial')->find() as $v) {
            $stays = self::json($v->get('accommodation'));
            usort($stays, fn ($x, $y) => strcmp((string) ($x['checkIn'] ?? ''), (string) ($y['checkIn'] ?? '')));
            $first = $stays[0] ?? [];
            $hotel = (string) ($first['hotelName'] ?? '');
            $dest = (($first['city'] ?? '') === 'Madinah') ? 'MED' : 'JED';
            $pax = (int) $v->get('pax');

            if ($pax < 1) {
                $pax = max(1, count(self::json($v->get('mutamers'))));
            }

            foreach (['arr', 'dep'] as $dir) {
                [$fl, $sec, $d, $tm] = self::leg($v, $dir);

                if ($d === '') {
                    continue;
                }

                $parts = array_values(array_filter(array_map('trim', preg_split('/\s*(?:-|→|>)\s*/', strtoupper($sec)) ?: [])));
                $ksa = $dir === 'arr' ? $dest : ($parts[0] ?? 'JED');
                $other = $dir === 'arr' ? ($parts[0] ?? '') : ($parts[1] ?? '');
                $route = $dir === 'arr' ? trim(($other !== '' ? $other . ' → ' : '') . $ksa) : trim($ksa . ($other !== '' ? ' → ' . $other : ''));
                $ev[] = [
                    'dir' => $dir, 'date' => $d, 'time' => $tm, 'flight' => self::up($fl), 'route' => $route, 'ksa' => $ksa, 'pax' => $pax,
                    'voucher' => (string) $v->get('name'), 'agent' => self::up($v->get('agentName')), 'head' => self::up($v->get('familyHead')),
                    'hotel' => self::up($hotel), 'transport' => self::up(trim($v->get('transporterName') . ' ' . $v->get('transportType'))),
                ];
            }
        }

        // pax movement uses every event, then the filters below apply to the lists only
        if ($type === 'pax') {
            $in = $out = $before = [];
            $start = 0;

            foreach ($ev as $e) {
                if ($e['date'] < $from) {
                    $start += $e['dir'] === 'arr' ? $e['pax'] : -$e['pax'];
                } elseif ($e['date'] <= $to) {
                    ${$e['dir'] === 'arr' ? 'in' : 'out'}[$e['date']] = (${$e['dir'] === 'arr' ? 'in' : 'out'}[$e['date']] ?? 0) + $e['pax'];
                }
            }

            $days = array_unique(array_merge(array_keys($in), array_keys($out)));
            sort($days);
            $rows = [];
            $bal = $start;
            $ti = $to_ = 0;

            foreach ($days as $d) {
                $a = $in[$d] ?? 0;
                $o = $out[$d] ?? 0;
                $bal += $a - $o;
                $ti += $a;
                $to_ += $o;
                $rows[] = [self::nice($d), (string) $a, (string) $o, (string) $bal];
            }

            $this->send($response, $request, 'Pax Movement', $type, $from, $to, $airport, $flightF, $t1, $t2, $live, [], [], ['Date', 'Arriving', 'Leaving', 'In KSA at day end'], $rows, [[$start, 'In KSA at start'], [$ti, 'Arriving'], [$to_, 'Leaving'], [$bal, 'In KSA at end']], 'Pax are taken from the vouchers (cancelled ones left out). A day with no arrival or departure is not listed; the balance carries over.');

            return;
        }

        $list = [];

        foreach ($ev as $e) {
            if ($e['dir'] !== $type || $e['date'] < $from || $e['date'] > $to) {
                continue;
            }

            $airports[$e['ksa']] = $e['ksa'];
            $flights[$e['flight']] = $e['flight'];
            $h = (int) substr($e['time'] ?: '00:00', 0, 2);

            if (($airport !== '' && $airport !== $e['ksa']) || ($flightF !== '' && $flightF !== $e['flight']) || $h < $t1 || $h > $t2) {
                continue;
            }

            $list[] = $e;
        }

        usort($list, fn ($x, $y) => [$x['date'], $x['time']] <=> [$y['date'], $y['time']]);
        ksort($airports);
        ksort($flights);
        $rows = [];
        $pax = 0;
        $vs = $fs = [];

        foreach ($list as $e) {
            $pax += $e['pax'];
            $vs[$e['voucher']] = 1;
            $fs[$e['flight'] . $e['date']] = 1;
            $rows[] = [self::nice($e['date']), $e['time'], $e['flight'], $e['route'], $e['voucher'], $e['agent'], $e['head'], (string) $e['pax'], $e['hotel'], $e['transport']];
        }

        $title = $type === 'arr' ? 'Arrivals & Departures — Arrivals' : 'Departure Intimation';
        $this->send($response, $request, $title, $type, $from, $to, $airport, $flightF, $t1, $t2, $live, $airports, $flights, ['Date', 'Time', 'Flight', 'Sector', 'Voucher', 'Agent', 'Family head', 'Pax', 'Hotel', 'Transport'], $rows, [[count($fs), 'Flights'], [$pax, 'Pax'], [count($vs), 'Vouchers']], 'Times are 24-hour. Taken from the flight details kept on each voucher.', [7]);
    }

    private function send(Response $response, Request $request, string $title, string $type, string $from, string $to, string $airport, string $flightF, int $t1, int $t2, bool $live, array $airports, array $flights, array $head, array $rows, array $cards, string $note, array $right = [1, 2, 3]): void
    {
        $hrs = [];

        for ($i = 0; $i < 24; $i++) {
            $hrs[$i] = sprintf('%02d:00', $i);
        }

        $filters = [
            ['type', 'View', 'select', ['arr' => 'Arrivals', 'dep' => 'Departures', 'pax' => 'Pax Movement'], $type],
            ['from', 'From', 'date', null, $from],
            ['to', 'To', 'date', null, $to],
        ];

        if ($type !== 'pax') {
            $filters[] = ['airport', 'Airport', 'select', ['' => 'All airports'] + $airports, $airport];
            $filters[] = ['flight', 'Flight', 'select', ['' => 'All flights'] + array_filter($flights), $flightF];
            $filters[] = ['t1', 'From time', 'select', $hrs, (string) $t1];
            $filters[] = ['t2', 'To time', 'select', $hrs, (string) $t2];
        }

        $filters[] = ['status', 'Vouchers', 'select', ['live' => 'All except cancelled', 'approved' => 'Approved only'], $live ? 'live' : 'approved'];

        P::send($response, [
            'title' => $title, 'entry' => 'flightMovement', 'filters' => $filters,
            'cards' => array_map(fn ($c) => [(string) $c[0], $c[1]], $cards), 'head' => $head, 'rows' => $rows, 'right' => $type === 'pax' ? [1, 2, 3] : $right,
            'note' => $note, 'csv' => (bool) $request->getQueryParam('csv'), 'csvName' => 'Flights_' . $type . '_' . $from . '_to_' . $to,
        ]);
    }
}
