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
 * Makkah / Madinah Check-In and Check-Out reports, one row per hotel stay of a voucher (same columns as the office sheets).
 * ?entryPoint=stayReport&city=Makkah|Madinah&type=in|out&from=..&to=..&agent=..&status=approved|live[&xls=1]
 */
class StayReport implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private \Espo\Entities\User $user) {}

    private const IN = ['Voucher Number', 'Manual No', 'Party', 'Family Head', 'Passport No', 'Status', 'Origin', 'Package', 'Flight', 'Arrival Date', 'Arrival Time', 'Checkin', 'Checkout', 'Nights', 'T', 'A', 'C', 'I', 'Beds', '%s Hotel', 'Makkah Conf No', 'Madinah Conf No', 'Room Type', 'Room', 'Ziarat', 'By', 'Transport', 'Shirka', 'IATA', 'Transporter', 'Actual Hotel', 'Room No', 'Contact No', 'Service Provider', 'Remarks'];
    private const OUT = ['Voucher Number', 'Manual No', 'Party', 'Family Head', 'Passport No', 'Status', 'Destination', 'Flight', 'Departure Date', 'Departure Time', 'Package', 'Checkin', 'Checkout', 'Nights', 'T', 'A', 'C', 'I', 'Beds', '%s Hotel', 'Makkah Conf No', 'Madinah Conf No', 'Room Type', 'Room', 'Ziarat', 'By', 'Transport', 'Shirka', 'Remarks', 'IATA', 'Transporter', 'Actual Hotel', 'Room No', 'Service Provider', 'Contact No'];
    private const AB = ['Makkah' => 'MAK', 'Madinah' => 'MED'];

    private static function dmy(?string $d): string
    {
        $t = $d ? strtotime(substr($d, 0, 10)) : false;

        return $t ? date('d/m/Y', $t) : '';
    }

    private static function json(mixed $v): array
    {
        $a = json_decode((string) $v, true);

        return is_array($a) ? array_values(array_filter($a, 'is_array')) : [];
    }

    private static function flight($v, string $dir): array
    {
        $p = $dir === 'dep' ? 'departure' : 'return';
        $code = trim((string) $v->get($p . 'Flight'));
        $no = trim((string) $v->get($p . 'FlightNo'));
        $at = (string) $v->get($dir === 'dep' ? 'depArrivalAt' : 'retDepartureAt');

        if (stripos($code, 'Flight:') === 0) {
            $f = preg_match('/Flight:\s*([^|]+)/i', $code, $m) ? trim($m[1]) : '';
            $conv = function (string $label) use ($code, $v) {
                if (preg_match('/' . $label . ':\s*(\d{1,2})-([A-Za-z]{3})\s*-\s*(\d{1,2}:\d{2})/i', $code, $m)) {
                    $t = strtotime($m[1] . ' ' . $m[2] . ' ' . substr((string) ($v->get('travelDate') ?: date('Y-m-d')), 0, 4));

                    return [$t ? date('d/m/Y', $t) : '', $m[3]];
                }

                return ['', ''];
            };

            return $dir === 'dep' ? [$f, ...$conv('Arrival')] : [$f, ...$conv('Departure')];
        }

        return [trim($code . ($no !== '' ? '-' . $no : '')), self::dmy($at), substr($at, 11, 5)];
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('StayReport') || !$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $city = $request->getQueryParam('city') === 'Madinah' ? 'Madinah' : 'Makkah';
        $in = $request->getQueryParam('type') !== 'out';
        $today = P::today();
        $from = P::date($request->getQueryParam('from'), $today);
        $to = P::date($request->getQueryParam('to'), $from);

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $agent = trim((string) $request->getQueryParam('agent'));
        $live = $request->getQueryParam('status') === 'live';
        $where = $live ? ['status!=' => 'Cancelled'] : ['status' => 'Approved'];
        $head = array_map(fn ($h) => str_replace('%s', $city, $h), $in ? self::IN : self::OUT);
        $rows = [];
        $agents = [];
        $tot = ['t' => 0, 'a' => 0, 'c' => 0, 'i' => 0, 'b' => 0];

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where($where)->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CHotelVoucher'))->order('serial')->find() as $v) {
            $stays = self::json($v->get('accommodation'));
            usort($stays, fn ($x, $y) => strcmp((string) ($x['checkIn'] ?? ''), (string) ($y['checkIn'] ?? '')));
            $trip = implode('-', array_merge(['JED'], array_map(fn ($s) => self::AB[$s['city'] ?? ''] ?? '', $stays), ['JED']));
            $tr = self::json($v->get('transportRows'));
            $brn = '';

            foreach ($tr as $t) {
                if (!empty($t['brn'])) {
                    $brn = (string) $t['brn'];
                    break;
                }
            }

            $conf = ['Makkah' => '', 'Madinah' => ''];

            foreach ($stays as $s0) {
                $c0 = (string) ($s0['city'] ?? '');

                if (isset($conf[$c0]) && $conf[$c0] === '') {
                    $conf[$c0] = (string) ($s0['confirmationNo'] ?? '');
                }
            }

            foreach ($stays as $i => $s) {
                if (($s['city'] ?? '') !== $city) {
                    continue;
                }

                $day = (string) ($s[$in ? 'checkIn' : 'checkOut'] ?? '');

                if ($day === '' || $day < $from || $day > $to) {
                    continue;
                }

                $agents[(string) $v->get('agentName')] = (string) $v->get('agentName');

                if ($agent !== '' && $agent !== (string) $v->get('agentName')) {
                    continue;
                }

                $prev = $stays[$i - 1]['city'] ?? null;
                $next = $stays[$i + 1]['city'] ?? null;
                $nights = (!empty($s['checkIn']) && !empty($s['checkOut'])) ? (int) round((strtotime($s['checkOut']) - strtotime($s['checkIn'])) / 86400) : '';
                $zi = ($city === 'Makkah' ? $v->get('ziaratMakkah') : $v->get('ziaratMadinah')) ? 'YES' : 'NO';
                $mut = self::json($v->get('mutamers'));
                $pass = (string) ($v->get('passportNo') ?: ($mut[0]['passport'] ?? ''));
                $group = '';

                foreach ($mut as $m) {
                    if (!empty($m['groupNo'])) {
                        $group = (string) $m['groupNo'];
                        break;
                    }
                }

                $own = (string) ($s['confirmationNo'] ?? '');
                $cm = $city === 'Makkah' ? ($own ?: $conf['Makkah']) : $conf['Makkah'];
                $cd = $city === 'Madinah' ? ($own ?: $conf['Madinah']) : $conf['Madinah'];
                $common = [
                    (string) $v->get('name'), (string) $v->get('manualNo'), (string) $v->get('agentName'), (string) ($v->get('familyHead') ?: $v->get('customName')), $pass, (string) $v->get('status'),
                ];
                $mid = [
                    self::dmy($s['checkIn'] ?? ''), self::dmy($s['checkOut'] ?? ''), $nights,
                    (int) $v->get('pax'), (int) $v->get('adults'), (int) $v->get('children'), (int) $v->get('infants'), (int) $v->get('beds'),
                    (string) ($s['hotelName'] ?? ''), $cm, $cd, trim((string) ($s['rooms'] ?? '') . ' ' . (string) ($s['roomType'] ?? '')), (string) ($s['roomType'] ?? ''),
                    $zi, (string) $v->get('transportType'),
                ];
                $pk = (string) $v->get('packageName');
                $remarks = (string) $v->get('specialInstructions');

                if ($in) {
                    $fl = ($prev === null) ? self::flight($v, 'dep') : ['', '', ''];
                    $row = array_merge($common, [$prev ?? 'Airport', $pk, $fl[0], $fl[1], $fl[2]], $mid, [
                        $trip, '', (string) $v->get('iata'), (string) $v->get('transporterName'),
                        (string) ($s['hotelName'] ?? ''), (string) ($s['roomNumbers'] ?? ''), '', '', $remarks,
                    ]);
                } else {
                    $fl = ($next === null) ? self::flight($v, 'ret') : ['', '', ''];
                    $row = array_merge($common, [$next ?? ($city === 'Makkah' ? 'Jeddah' : 'Madinah Airport'), $fl[0], $fl[1], $fl[2], $pk], $mid, [
                        $trip, '', $remarks, (string) $v->get('iata'), (string) $v->get('transporterName'),
                        (string) ($s['hotelName'] ?? ''), (string) ($s['roomNumbers'] ?? ''), '', '',
                    ]);
                }

                $rows[] = ['cells' => $row, 'day' => $day];
                $tot['t'] += (int) $v->get('pax');
                $tot['a'] += (int) $v->get('adults');
                $tot['c'] += (int) $v->get('children');
                $tot['i'] += (int) $v->get('infants');
                $tot['b'] += (int) $v->get('beds');
            }
        }

        usort($rows, fn ($x, $y) => $x['day'] <=> $y['day']);
        ksort($agents);
        $e = fn ($v) => P::e($v);
        $title = $city . ' ' . ($in ? 'Check-In' : 'Check-Out');
        $period = strtoupper(date('d-M-Y', strtotime($from))) . ' To ' . strtoupper(date('d-M-Y', strtotime($to)));
        $num = array_flip([array_search('Nights', $head), array_search('T', $head), array_search('A', $head), array_search('C', $head), array_search('I', $head), array_search('Beds', $head)]);
        $table = '<table class="ai"><thead><tr><th>S</th>';

        foreach ($head as $h) {
            $table .= '<th>' . $e($h) . '</th>';
        }

        $table .= '</tr></thead><tbody>';
        $lastDay = null;

        foreach ($rows as $n => $r) {
            if ($r['day'] !== $lastDay) {
                $lastDay = $r['day'];
                $cnt = count(array_filter($rows, fn ($x) => $x['day'] === $r['day']));
                $table .= '<tr class="fh"><td colspan="' . (count($head) + 1) . '"><div class="fb"><span class="fi">&#127976;</span><span class="fn">' . $e($city) . '</span><span class="fs">' . ($in ? 'CHECK-IN' : 'CHECK-OUT') . '</span><span class="fd">' . $e(strtoupper(date('d-M-Y', strtotime($r['day'])))) . '</span><span class="fp">' . $cnt . ' VOUCHER' . ($cnt === 1 ? '' : 'S') . '</span></div></td></tr>';
            }

            $table .= '<tr><td>' . ($n + 1) . '</td>';

            foreach ($r['cells'] as $ci => $c) {
                $table .= '<td' . (isset($num[$ci]) ? ' class="nm"' : '') . '>' . $e($c) . '</td>';
            }

            $table .= '</tr>';
        }

        if (!$rows) {
            $table .= '<tr><td colspan="' . (count($head) + 1) . '" class="empty">Nothing found for this period.</td></tr>';
        }

        $ti = array_search('T', $head);
        $table .= '<tr class="tp"><td colspan="' . ($ti + 1) . '">Total:</td><td class="nm">' . $tot['t'] . '</td><td class="nm">' . $tot['a'] . '</td><td class="nm">' . $tot['c'] . '</td><td class="nm">' . $tot['i'] . '</td><td class="nm">' . $tot['b'] . '</td><td colspan="' . (count($head) - $ti - 5) . '"></td></tr></tbody></table>';

        if ($request->getQueryParam('xls')) {
            $css = 'table{border-collapse:collapse;font-family:Calibri,Arial;font-size:11px}th{background:#0d2748;color:#fff;border:1px solid #888;padding:3px}td{border:1px solid #bbb;padding:3px}.fh td{background:#0a2c55;color:#f3d98b;font-weight:bold;font-size:15px;text-align:center}.tp td{font-weight:bold;background:#eef3fa}';
            $response->setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
            $response->setHeader('Content-Disposition', 'attachment; filename="' . str_replace(' ', '_', $title) . '_' . $from . '_To_' . $to . '.xls"');
            $response->writeBody('<html><head><meta charset="utf-8"><style>' . $css . '</style></head><body><p><b>Report:</b> ' . $e($title) . '<br><b>Period:</b> ' . $e($period) . '</p>' . $table . '</body></html>');

            return;
        }

        $opt = function (array $items, string $cur) use ($e) {
            $o = '';

            foreach ($items as $k => $l) {
                $o .= '<option value="' . $e($k) . '"' . ((string) $k === $cur ? ' selected' : '') . '>' . $e($l) . '</option>';
            }

            return $o;
        };

        $base = ['entryPoint' => 'stayReport', 'city' => $city, 'type' => $in ? 'in' : 'out', 'agent' => $agent, 'status' => $live ? 'live' : 'approved'];
        $qd = fn ($d, $d2 = null) => http_build_query($base + ['from' => $d, 'to' => $d2 ?: $d]);
        $tomorrow = date('Y-m-d', strtotime($today . ' +1 day'));
        $yesterday = date('Y-m-d', strtotime($today . ' -1 day'));
        $week = date('Y-m-d', strtotime($today . ' +6 days'));
        $on = fn ($a, $b) => ($from === $a && $to === $b) ? ' on' : '';
        $other = '';

        foreach ([['Makkah', 'in', 'Makkah Check-In'], ['Makkah', 'out', 'Makkah Check-Out'], ['Madinah', 'in', 'Madinah Check-In'], ['Madinah', 'out', 'Madinah Check-Out']] as [$c2, $t2, $l2]) {
            $other .= '<a class="tab' . (($c2 === $city && ($t2 === 'in') === $in) ? ' on' : '') . '" href="?' . $e(http_build_query(['entryPoint' => 'stayReport', 'city' => $c2, 'type' => $t2, 'from' => $from, 'to' => $to, 'agent' => $agent, 'status' => $live ? 'live' : 'approved'])) . '">' . $e($l2) . '</a>';
        }

        $html = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $e($title) . '</title><style>
body{margin:0;font-family:"Segoe UI",Arial,sans-serif;font-size:13px;background:#eef3fa;color:#0d2748}
.wrap{padding:20px}.tabs{display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap}a.tab{padding:9px 16px;border-radius:10px;background:#fff;border:2px solid #0a2c55;color:#0a2c55;font-weight:800;text-decoration:none}a.tab.on{background:#0a2c55;color:#f3d98b}
form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}label{display:flex;gap:6px;align-items:center;font-size:12px;color:#5f7391;font-weight:700}
input,select,button,a.btn{font:inherit;padding:8px 10px;border:1px solid #cfd9e8;border-radius:8px;background:#fff;color:#0d2748}
button,a.btn{background:#0d2748;color:#fff;font-weight:700;cursor:pointer;border:0;text-decoration:none}button.g,a.g{background:#d9b25f;color:#0d2748}a.qd{background:#fff;color:#0a2c55;border:2px solid #0a2c55;padding:6px 14px}a.qd.on{background:#0a2c55;color:#f3d98b}
.rh{margin:0 0 14px;font-size:20px;line-height:1.55;border-left:6px solid #d9b25f;padding:4px 0 4px 14px}.rh span{display:inline-block;min-width:78px;color:#5f7391;font-weight:700}.rh b{color:#0a2c55;font-size:22px}
.sc{overflow:auto;border-radius:14px;box-shadow:0 6px 22px rgba(8,34,68,.08);background:#fff}
table.ai{border-collapse:collapse;width:max-content;min-width:100%}table.ai th{position:sticky;top:0;background:#0d2748;color:#fff;font-size:11px;letter-spacing:.03em;padding:8px 9px;text-align:left;white-space:nowrap}
table.ai td{font-size:12px;padding:6px 9px;border-top:1px solid #edf1f7;white-space:nowrap}table.ai td.nm{text-align:center}table.ai tr:nth-child(even) td{background:#fafcff}
tr.fh td{background:#fff!important;border-top:2px solid #d9b25f;padding:6px 0!important}
.fb{position:sticky;left:0;width:calc(100vw - 70px);display:flex;align-items:center;justify-content:center;gap:14px;margin:0 8px;padding:6px 16px;border-radius:10px;background:linear-gradient(135deg,#0a2c55,#0d3b73);color:#fff;box-shadow:0 3px 10px rgba(8,34,68,.2);border-bottom:3px solid #d9b25f;white-space:nowrap}
.fb .fi{font-size:16px}.fb .fn{font-size:16px;font-weight:900;letter-spacing:.04em;color:#f3d98b}.fb .fs{font-size:14px;font-weight:800}.fb .fd{font-size:13px;font-weight:800}.fb .fp{background:#d9b25f;color:#0a2c55;font-size:12px;font-weight:900;padding:3px 12px;border-radius:999px}
tr.tp td{font-weight:800;background:#eef3fa!important;border-top:2px solid #0d2748}.empty{text-align:center;padding:30px;color:#5f7391}
@page{size:A3 landscape;margin:8mm}@media print{form,.tabs{display:none}body{background:#fff}.wrap{padding:0}.sc{overflow:visible;box-shadow:none}table.ai th{position:static}table.ai td,table.ai th{font-size:7px;padding:2px 3px}.fb{position:static;width:auto}}
</style></head><body><div class="wrap">
<div class="tabs">' . $other . '</div>
<form method="get"><input type="hidden" name="entryPoint" value="stayReport"><input type="hidden" name="city" value="' . $e($city) . '"><input type="hidden" name="type" value="' . ($in ? 'in' : 'out') . '">
<label>From<input type="date" name="from" value="' . $e($from) . '"></label><label>To<input type="date" name="to" value="' . $e($to) . '"></label>
<select name="agent" title="Agent">' . $opt(['' => 'All agents'] + array_filter($agents), $agent) . '</select>
<select name="status" title="Vouchers">' . $opt(['approved' => 'Approved vouchers only', 'live' => 'All except cancelled'], $live ? 'live' : 'approved') . '</select>
<button>Show</button><a class="btn qd" href="?' . $e($qd($yesterday)) . '">Yesterday</a><a class="btn qd' . $on($today, $today) . '" href="?' . $e($qd($today)) . '">Today</a><a class="btn qd' . $on($tomorrow, $tomorrow) . '" href="?' . $e($qd($tomorrow)) . '">Tomorrow</a><a class="btn qd' . $on($today, $week) . '" href="?' . $e($qd($today, $week)) . '">Next 7 days</a><button type="button" class="g" onclick="window.print()">Print</button><a class="btn g" href="?' . $e($qd($from, $to) . '&xls=1') . '">Download Excel</a></form>
<div class="rh"><div><span>Report:</span> <b>' . $e($title) . '</b></div><div><span>Period:</span> <b>' . $e($period) . '</b></div></div>
<div class="sc">' . $table . '</div></div></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
