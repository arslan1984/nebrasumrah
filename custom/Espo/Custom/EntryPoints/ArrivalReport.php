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
 * Arrival Intimation: every passenger arriving in the period, grouped by arrival flight (same layout as the office's sheet).
 * ?entryPoint=arrivalReport&from=..&to=..&agent=..&flight=..&status=approved|live[&xls=1]
 */
class ArrivalReport implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl) {}

    private const HEAD = ['S', 'Customer', 'VR', 'Manual No', 'MutamerName', 'PPTNO', 'Pax', 'Flight', 'DATE', 'ETD', 'ETA', 'Ziarat', 'HOTEL', 'Makkah Conf No', 'Madinah Conf No', 'ROOM Type', 'ROOM No', 'NIGHTS', 'CHECKOUT', 'TR.Type', 'Transporter', 'DDate', 'DSEC', 'Visa Company', 'Notes'];

    private static function dm(?string $d): string
    {
        $t = $d ? strtotime(substr($d, 0, 10)) : false;

        return $t ? strtoupper(date('d-M', $t)) : '';
    }

    private static function json(mixed $v): array
    {
        $a = json_decode((string) $v, true);

        return is_array($a) ? array_values(array_filter($a, 'is_array')) : [];
    }

    /** Flight, sector and times of the arrival: from the structured fields, or from the text a scanned voucher carries. */
    private static function arrival($v): array
    {
        $code = trim((string) $v->get('departureFlight'));
        $no = trim((string) $v->get('departureFlightNo'));
        $sector = (string) $v->get('departureSector');
        $dep = (string) $v->get('depDepartureAt');
        $arr = (string) $v->get('depArrivalAt');
        $year = substr((string) ($v->get('travelDate') ?: date('Y-m-d')), 0, 4);

        if (stripos($code, 'Flight:') === 0) {
            $flight = $sector2 = '';
            $depT = $arrT = '';
            $depD = $arrD = '';

            if (preg_match('/Flight:\s*([^|]+)/i', $code, $m)) {
                $flight = trim($m[1]);
            }

            if (preg_match('/Sector:\s*([^|]+)/i', $code, $m)) {
                $sector2 = str_replace(' ', '', trim($m[1]));
            }

            $conv = function (string $label) use ($code, $year) {
                if (preg_match('/' . $label . ':\s*(\d{1,2})-([A-Za-z]{3})\s*-\s*(\d{1,2}:\d{2})/i', $code, $m)) {
                    $t = strtotime($m[1] . ' ' . $m[2] . ' ' . $year);

                    return [$t ? date('Y-m-d', $t) : '', $m[3]];
                }

                return ['', ''];
            };

            [$depD, $depT] = $conv('Departure');
            [$arrD, $arrT] = $conv('Arrival');

            return ['flight' => $flight, 'sector' => $sector2, 'depDate' => $depD, 'depTime' => $depT, 'arrDate' => $arrD ?: (string) $v->get('travelDate'), 'arrTime' => $arrT];
        }

        return [
            'flight' => trim($code . ($no !== '' ? '-' . $no : '')),
            'sector' => $sector,
            'depDate' => substr($dep, 0, 10), 'depTime' => substr($dep, 11, 5),
            'arrDate' => substr($arr, 0, 10) ?: substr((string) $v->get('travelDate'), 0, 10), 'arrTime' => substr($arr, 11, 5),
        ];
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('ArrivalReport') || !$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $from = P::date($request->getQueryParam('from'), $today);
        $to = P::date($request->getQueryParam('to'), $from);

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $agent = trim((string) $request->getQueryParam('agent'));
        $flightF = trim((string) $request->getQueryParam('flight'));
        $live = $request->getQueryParam('status') === 'live';
        $where = $live ? ['status!=' => 'Cancelled'] : ['status' => 'Approved'];
        $groups = [];
        $fix = [];
        $agents = [];
        $flights = [];
        $pkg = [];

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where($where)->order('serial')->find() as $v) {
            $a = self::arrival($v);

            if ($a['arrDate'] === '' || $a['arrDate'] < $from || $a['arrDate'] > $to) {
                continue;
            }

            $agents[(string) $v->get('agentName')] = (string) $v->get('agentName');
            $flights[$a['flight']] = $a['flight'];

            if (($agent !== '' && $agent !== (string) $v->get('agentName')) || ($flightF !== '' && $flightF !== $a['flight'])) {
                continue;
            }

            $stays = self::json($v->get('accommodation'));
            usort($stays, fn ($x, $y) => strcmp((string) ($x['checkIn'] ?? ''), (string) ($y['checkIn'] ?? '')));
            $first = $stays[0] ?? [];
            $mak = $med = '';

            foreach ($stays as $s) {
                if (($s['city'] ?? '') === 'Makkah' && $mak === '') {
                    $mak = (string) ($s['confirmationNo'] ?? '');
                }

                if (($s['city'] ?? '') === 'Madinah' && $med === '') {
                    $med = (string) ($s['confirmationNo'] ?? '');
                }
            }

            $nights = 0;

            if (!empty($first['checkIn']) && !empty($first['checkOut'])) {
                $nights = (int) round((strtotime($first['checkOut']) - strtotime($first['checkIn'])) / 86400);
            }

            $dest = (($first['city'] ?? '') === 'Madinah') ? 'MED' : 'JED';
            $origin = $a['sector'] !== '' ? strtoupper(trim(explode('-', $a['sector'])[0])) : '';
            $sectorTxt = ($origin !== '' ? $origin . '-' : '') . $dest;
            $cities = array_unique(array_map(fn ($x) => (string) ($x['city'] ?? ''), $stays));
            $warn = '';

            if (!$stays) {
                $warn = 'No hotel on voucher';
            } elseif (!in_array('Makkah', $cities, true)) {
                $warn = 'Makkah hotel missing';
            }

            if ($warn !== '') {
                $fix[(string) $v->get('name')] = [$v->getId(), $warn];
            }

            $tr = self::json($v->get('transportRows'));
            $brn = '';

            foreach ($tr as $t) {
                if (!empty($t['brn'])) {
                    $brn = (string) $t['brn'];
                    break;
                }
            }

            $tType = (string) $v->get('transportType');
            $zi = [];

            if ($v->get('ziaratMakkah')) {
                $zi[] = 'Makkah (Ziarat) ' . $tType;
            }

            if ($v->get('ziaratMadinah')) {
                $zi[] = 'Madina (Ziarat) ' . $tType;
            }

            $retAt = (string) $v->get('retDepartureAt');
            $last = $stays ? end($stays) : [];
            $dDate = $retAt !== '' ? substr($retAt, 0, 10) : (string) ($last['checkOut'] ?? '');
            $pk = (string) $v->get('packageName');
            $mutamers = self::json($v->get('mutamers'));

            if (!$mutamers) {
                foreach (preg_split('/\r?\n/', (string) $v->get('guestNames')) ?: [] as $n) {
                    if (trim($n) !== '') {
                        $mutamers[] = ['name' => trim($n), 'passport' => (string) $v->get('passportNo'), 'paxType' => 'Adult'];
                    }
                }
            }

            if (!$mutamers) {
                $mutamers[] = ['name' => (string) ($v->get('familyHead') ?: $v->get('customName')), 'passport' => (string) $v->get('passportNo'), 'paxType' => 'Adult'];
            }

            $key = $a['flight'] . '|' . $a['arrDate'] . '|' . $a['arrTime'] . '|' . $dest;

            foreach ($mutamers as $m) {
                $pt = strtoupper(substr((string) ($m['paxType'] ?? 'Adult'), 0, 1));
                $groups[$key]['head'] = ['flight' => $a['flight'] ?: 'No flight entered', 'sector' => $sectorTxt, 'dest' => $dest, 'dep' => $a['depTime'], 'date' => $a['arrDate'], 'time' => $a['arrTime']];
                $groups[$key]['rows'][] = [
                    'cells' => [
                        '', (string) $v->get('agentName'), (string) $v->get('name'), (string) $v->get('manualNo'), (string) ($m['name'] ?? ''), (string) ($m['passport'] ?? ''), $pt ?: 'A',
                        $a['flight'], self::dm($a['arrDate']), $a['depTime'], $a['arrTime'], implode(' / ', $zi),
                        (string) ($first['hotelName'] ?? ''), $mak, $med, (string) ($first['roomType'] ?? ''), (string) ($first['roomNumbers'] ?? ''),
                        $nights ?: '', self::dm((string) ($first['checkOut'] ?? '')),
                        $tType, (string) $v->get('transporterName'),
                        self::dm($dDate), (string) $v->get('returnSector'), '',
                        trim((string) $v->get('specialInstructions') . ($warn !== '' ? ' [' . $warn . ']' : '')),
                    ],
                    'pt' => $pt, 'dest' => $dest, 'pk' => $pk ?: 'Not set',
                ];
                $pkg[$pk ?: 'Not set'][$dest] = ($pkg[$pk ?: 'Not set'][$dest] ?? 0) + 1;
                $pkg[$pk ?: 'Not set']['A'] = ($pkg[$pk ?: 'Not set']['A'] ?? 0) + ($pt === 'A' ? 1 : 0);
                $pkg[$pk ?: 'Not set']['C'] = ($pkg[$pk ?: 'Not set']['C'] ?? 0) + ($pt === 'C' ? 1 : 0);
                $pkg[$pk ?: 'Not set']['I'] = ($pkg[$pk ?: 'Not set']['I'] ?? 0) + ($pt === 'I' ? 1 : 0);
            }
        }

        uasort($groups, fn ($x, $y) => [$x['head']['date'], $x['head']['time']] <=> [$y['head']['date'], $y['head']['time']]);
        $total = 0;

        foreach ($groups as $g) {
            $total += count($g['rows']);
        }

        ksort($agents);
        ksort($flights);
        ksort($pkg);
        $title = 'Arrival Intimation';
        $period = strtoupper(date('d-M-Y', strtotime($from))) . ' To ' . strtoupper(date('d-M-Y', strtotime($to)));
        $e = fn ($v) => P::e($v);

        $table = '<table class="ai"><thead><tr>';

        foreach (self::HEAD as $h) {
            $table .= '<th>' . $e($h) . '</th>';
        }

        $table .= '</tr></thead><tbody>';
        $cols = count(self::HEAD);

        foreach ($groups as $g) {
            $h = $g['head'];
            $table .= '<tr class="fh"><td colspan="' . $cols . '"><div class="fb"><span class="fi">&#9992;</span><span class="fn">' . $e($h['flight']) . '</span><span class="fs">' . $e(str_replace('-', ' → ', $h['sector'])) . '</span><span class="fd">' . $e(strtoupper(date('d-M-Y', strtotime($h['date'] ?: $from)))) . '</span><span class="ft">' . ($h['dep'] !== '' ? 'ETD ' . $e($h['dep']) . ' &nbsp;·&nbsp; ' : '') . 'ETA ' . $e($h['time'] ?: '--:--') . '</span><span class="fp">' . count($g['rows']) . ' PAX</span></div></td></tr>';

            foreach ($g['rows'] as $i => $r) {
                $table .= '<tr>';

                foreach ($r['cells'] as $ci => $c) {
                    $table .= '<td>' . ($ci === 0 ? ($i + 1) : $e($c)) . '</td>';
                }

                $table .= '</tr>';
            }
        }

        if (!$groups) {
            $table .= '<tr><td colspan="' . $cols . '" class="empty">No arrivals found for this period.</td></tr>';
        }

        $table .= '<tr class="tp"><td colspan="5">Total Pax:</td><td colspan="' . ($cols - 5) . '">' . $total . '</td></tr></tbody></table>';

        $sum = '<table class="sm"><tr><th>Package</th><th>JED</th><th>MED</th><th>Total</th><th>Adults</th><th>Childs</th><th>Infants</th></tr>';
        $tj = $tm = $ta = $tc = $ti = 0;

        foreach ($pkg as $name => $c) {
            $j = $c['JED'] ?? 0;
            $m = $c['MED'] ?? 0;
            $tj += $j;
            $tm += $m;
            $ta += $c['A'];
            $tc += $c['C'];
            $ti += $c['I'];
            $sum .= '<tr><td>' . $e($name) . '</td><td>' . $j . '</td><td>' . $m . '</td><td>' . ($j + $m) . '</td><td>' . $c['A'] . '</td><td>' . $c['C'] . '</td><td>' . $c['I'] . '</td></tr>';
        }

        $sum .= '<tr class="tp"><td>Total Pax:</td><td>' . $tj . '</td><td>' . $tm . '</td><td>' . ($tj + $tm) . '</td><td>' . $ta . '</td><td>' . $tc . '</td><td>' . $ti . '</td></tr></table>';

        $fixBox = '';

        if ($fix) {
            $fixBox = '<div class="fx"><b>Vouchers to check (' . count($fix) . '):</b> ';

            foreach ($fix as $no => [$id, $why]) {
                $fixBox .= '<a href="?#CHotelVoucher/view/' . $e($id) . '" target="_blank">' . $e($no) . '</a> <i>' . $e($why) . '</i> &nbsp; ';
            }

            $fixBox .= '</div>';
        }

        $head = '<div class="rh"><div><span>Report:</span> <b>' . $e($title) . '</b></div><div><span>Period:</span> <b>' . $e($period) . '</b></div></div>';

        if ($request->getQueryParam('xls')) {
            $css = 'table{border-collapse:collapse;font-family:Calibri,Arial;font-size:11px}th{background:#0d2748;color:#fff;border:1px solid #888;padding:3px}td{border:1px solid #bbb;padding:3px}.fh td{background:#0a2c55;color:#f3d98b;font-weight:bold;font-size:16px;text-align:center}.tp td{font-weight:bold;background:#eef3fa}';
            $response->setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
            $response->setHeader('Content-Disposition', 'attachment; filename="Arrival_Intimation_' . $from . '_To_' . $to . '.xls"');
            $response->writeBody('<html><head><meta charset="utf-8"><style>' . $css . '</style></head><body><p><b>Report:</b> ' . $e($title) . '<br><b>Period:</b> ' . $e($period) . '</p>' . $table . '<br>' . $sum . '</body></html>');

            return;
        }

        $opt = function (array $items, string $cur) use ($e) {
            $o = '';

            foreach ($items as $k => $l) {
                $o .= '<option value="' . $e($k) . '"' . ((string) $k === $cur ? ' selected' : '') . '>' . $e($l) . '</option>';
            }

            return $o;
        };

        $tomorrow = date('Y-m-d', strtotime($today . ' +1 day'));
        $yesterday = date('Y-m-d', strtotime($today . ' -1 day'));
        $week = date('Y-m-d', strtotime($today . ' +6 days'));
        $qd = fn ($d, $d2 = null) => http_build_query(['entryPoint' => 'arrivalReport', 'from' => $d, 'to' => $d2 ?: $d, 'agent' => $agent, 'flight' => '', 'status' => $live ? 'live' : 'approved']);
        $q = http_build_query(['entryPoint' => 'arrivalReport', 'from' => $from, 'to' => $to, 'agent' => $agent, 'flight' => $flightF, 'status' => $live ? 'live' : 'approved', 'xls' => 1]);

        $html = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Arrival Intimation</title><style>
body{margin:0;font-family:"Segoe UI",Arial,sans-serif;font-size:13px;background:#eef3fa;color:#0d2748}
.wrap{padding:20px}.top{display:flex;align-items:center;gap:14px;background:linear-gradient(135deg,#0a2c55,#0d3b73);color:#fff;border-radius:14px;padding:14px 20px;border-bottom:4px solid #d9b25f;margin-bottom:14px}
.top h1{margin:0;font-size:20px;letter-spacing:.02em}.top small{color:#f3d98b;font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-size:11px}
form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}label{display:flex;gap:6px;align-items:center;font-size:12px;color:#5f7391;font-weight:700}
input,select,button,a.btn{font:inherit;padding:8px 10px;border:1px solid #cfd9e8;border-radius:8px;background:#fff;color:#0d2748}
button,a.btn{background:#0d2748;color:#fff;font-weight:700;cursor:pointer;border:0;text-decoration:none}button.g,a.g{background:#d9b25f;color:#0d2748}a.qd{background:#fff;color:#0a2c55;border:2px solid #0a2c55;padding:6px 14px}a.qd.on{background:#0a2c55;color:#f3d98b}
.rh{margin:0 0 14px;font-size:20px;line-height:1.55;border-left:6px solid #d9b25f;padding:4px 0 4px 14px}.rh span{display:inline-block;min-width:78px;color:#5f7391;font-weight:700}.rh b{color:#0a2c55;font-size:22px}
.sc{overflow:auto;border-radius:14px;box-shadow:0 6px 22px rgba(8,34,68,.08);background:#fff}
table.ai{border-collapse:collapse;width:max-content;min-width:100%}table.ai th{position:sticky;top:0;background:#0d2748;color:#fff;font-size:11px;letter-spacing:.03em;padding:8px 9px;text-align:left;white-space:nowrap}
table.ai td{font-size:12px;padding:6px 9px;border-top:1px solid #edf1f7;white-space:nowrap}table.ai tr:nth-child(even) td{background:#fafcff}
tr.fh td{background:#fff!important;border-top:2px solid #d9b25f;padding:6px 0!important}
.fb{position:sticky;left:0;width:calc(100vw - 70px);display:flex;align-items:center;justify-content:center;gap:14px;margin:0 8px;padding:6px 16px;border-radius:10px;background:linear-gradient(135deg,#0a2c55,#0d3b73);color:#fff;box-shadow:0 3px 10px rgba(8,34,68,.2);border-bottom:3px solid #d9b25f;white-space:nowrap}
.fb .fi{font-size:16px;color:#f3d98b}.fb .fn{font-size:16px;font-weight:900;letter-spacing:.04em;color:#f3d98b}.fb .fs{font-size:14px;font-weight:800}.fb .fd{font-size:13px;font-weight:800}.fb .ft{font-size:12.5px;font-weight:700;color:#cfe0f5}.fb .fp{background:#d9b25f;color:#0a2c55;font-size:12px;font-weight:900;padding:3px 12px;border-radius:999px}
tr.tp td{font-weight:800;background:#eef3fa!important;border-top:2px solid #0d2748}.empty{text-align:center;padding:30px;color:#5f7391}
table.sm{border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 6px 22px rgba(8,34,68,.08);margin-top:18px;min-width:460px}table.sm th{background:#0d2748;color:#fff;padding:8px 14px;font-size:11px;text-transform:uppercase;text-align:left}table.sm td{padding:7px 14px;border-top:1px solid #edf1f7}
.s{font-size:11px;color:#5f7391;margin-top:12px}.fx{background:#fff4d6;border:1px solid #e9c46a;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:13px}.fx a{font-weight:800;color:#0a2c55}.fx i{color:#8a5a00}
@page{size:A3 landscape;margin:8mm}@media print{form,.top .no,.nopr{display:none}body{background:#fff}.wrap{padding:0}.sc{overflow:visible;box-shadow:none}table.ai th{position:static}table.ai td,table.ai th{font-size:8px;padding:3px 4px}tr.fh td{position:static}.fb{position:static;width:auto}}
</style></head><body><div class="wrap">

<form method="get"><input type="hidden" name="entryPoint" value="arrivalReport">
<label>From<input type="date" name="from" value="' . $e($from) . '"></label><label>To<input type="date" name="to" value="' . $e($to) . '"></label>
<select name="agent" title="Agent">' . $opt(['' => 'All agents'] + array_filter($agents), $agent) . '</select>
<select name="flight" title="Flight">' . $opt(['' => 'All flights'] + array_filter($flights), $flightF) . '</select>
<select name="status" title="Vouchers">' . $opt(['approved' => 'Approved vouchers only', 'live' => 'All except cancelled'], $live ? 'live' : 'approved') . '</select>
<button>Show</button><a class="btn qd" href="?' . $e($qd($yesterday)) . '">Yesterday</a><a class="btn qd' . ($from === $today && $to === $today ? ' on' : '') . '" href="?' . $e($qd($today)) . '">Today</a><a class="btn qd' . ($from === $tomorrow && $to === $tomorrow ? ' on' : '') . '" href="?' . $e($qd($tomorrow)) . '">Tomorrow</a><a class="btn qd' . ($from === $today && $to === $week ? ' on' : '') . '" href="?' . $e($qd($today, $week)) . '">Next 7 days</a><button type="button" class="g" onclick="window.print()">Print</button><a class="btn g" href="?' . $e($q) . '">Download Excel</a></form>'
            . $head . $fixBox . '<div class="sc">' . $table . '</div>' . $sum
            . '<p class="s">Taken from the flight, passenger, hotel and transport details of the vouchers. H.MAK / H.MED show the hotel confirmation number; Visa is blank until visa details are kept on the voucher.</p></div></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
