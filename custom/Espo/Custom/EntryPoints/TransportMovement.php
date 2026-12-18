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
 * Transport Movement: every transfer the vouchers need (airport to hotel, Makkah to Madinah, hotel to airport), grouped by sector.
 * ?entryPoint=transportMovement&from=..&to=..&agent=..&sector=JED-MAK&status=approved|live[&xls=1]
 */
class TransportMovement implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl) {}

    private const HEAD = ['S', 'Date', 'Time', 'Voucher', 'Manual No', 'Party', 'Family Head', 'Pax', 'A', 'C', 'I', 'Flight', 'From', 'To', 'Makkah Hotel', 'Makkah Conf No', 'Madinah Hotel', 'Madinah Conf No', 'Transport Type', 'Transporter', 'Remarks'];
    private const CODE = ['Makkah' => 'MAK', 'Madinah' => 'MAD'];

    private static function json(mixed $v): array
    {
        $a = json_decode((string) $v, true);

        return is_array($a) ? array_values(array_filter($a, 'is_array')) : [];
    }

    /** [flight, date, time, airport code of the other end] from a flight text of a scanned voucher or the structured fields. */
    private static function flight($v, bool $arrival): array
    {
        $p = $arrival ? 'departure' : 'return';
        $code = trim((string) $v->get($p . 'Flight'));
        $no = trim((string) $v->get($p . 'FlightNo'));
        $year = substr((string) ($v->get('travelDate') ?: date('Y-m-d')), 0, 4);
        $sector = (string) $v->get($p . 'Sector');

        if (stripos($code, 'Flight:') === 0) {
            $f = preg_match('/Flight:\s*([^|]+)/i', $code, $m) ? trim($m[1]) : '';
            $sector = preg_match('/Sector:\s*([^|]+)/i', $code, $m) ? str_replace(' ', '', trim($m[1])) : $sector;
            $label = $arrival ? 'Arrival' : 'Departure';

            if (preg_match('/' . $label . ':\s*(\d{1,2})-([A-Za-z]{3})\s*-\s*(\d{1,2}:\d{2})/i', $code, $m)) {
                $t = strtotime($m[1] . ' ' . $m[2] . ' ' . $year);

                return [$f, $t ? date('Y-m-d', $t) : '', $m[3], $sector];
            }

            return [$f, '', '', $sector];
        }

        $at = (string) $v->get($arrival ? 'depArrivalAt' : 'retDepartureAt');

        return [trim($code . ($no !== '' ? '-' . $no : '')), substr($at, 0, 10), substr($at, 11, 5), $sector];
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('TransportMovement') || !$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $from = P::date($request->getQueryParam('from'), $today);
        $to = P::date($request->getQueryParam('to'), $from);

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $agent = trim((string) $request->getQueryParam('agent'));
        $sectorF = trim((string) $request->getQueryParam('sector'));
        $live = $request->getQueryParam('status') === 'live';
        $where = $live ? ['status!=' => 'Cancelled'] : ['status' => 'Approved'];
        $groups = [];
        $agents = [];
        $sectors = [];
        $paxTotal = 0;

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where($where)->order('serial')->find() as $v) {
            $stays = self::json($v->get('accommodation'));
            usort($stays, fn ($x, $y) => strcmp((string) ($x['checkIn'] ?? ''), (string) ($y['checkIn'] ?? '')));

            if (!$stays) {
                continue;
            }

            $mutamers = self::json($v->get('mutamers'));
            $cnt = ['A' => 0, 'C' => 0, 'I' => 0];

            foreach ($mutamers as $m) {
                $k = strtoupper(substr((string) ($m['paxType'] ?? 'Adult'), 0, 1));
                $cnt[isset($cnt[$k]) ? $k : 'A']++;
            }

            if (!$mutamers) {
                $n = 0;

                foreach (preg_split('/\r?\n/', (string) $v->get('guestNames')) ?: [] as $nm) {
                    $n += trim($nm) !== '' ? 1 : 0;
                }

                $cnt['A'] = max(1, $n);
            }

            $pax = array_sum($cnt);
            $conf = ['Makkah' => ['', ''], 'Madinah' => ['', '']];

            foreach ($stays as $s) {
                $c = (string) ($s['city'] ?? '');

                if (isset($conf[$c]) && $conf[$c][0] === '') {
                    $conf[$c] = [(string) ($s['hotelName'] ?? ''), (string) ($s['confirmationNo'] ?? '')];
                }
            }

            $tr = self::json($v->get('transportRows'));
            $moves = [];
            [$aFl, $aDate, $aTime] = self::flight($v, true);
            [$dFl, $dDate, $dTime] = self::flight($v, false);
            $first = $stays[0];
            $last = $stays[count($stays) - 1];
            $apIn = ($first['city'] ?? '') === 'Madinah' ? 'MED' : 'JED';
            $apOut = ($last['city'] ?? '') === 'Madinah' ? 'MED' : 'JED';
            $moves[] = [$aDate ?: substr((string) $v->get('travelDate'), 0, 10), $aTime, $apIn, $apIn . ' Airport', $first, $aFl, ''];

            for ($i = 1; $i < count($stays); $i++) {
                $a = $stays[$i - 1];
                $b = $stays[$i];

                if (($a['city'] ?? '') !== ($b['city'] ?? '')) {
                    $moves[] = [substr((string) ($b['checkIn'] ?? ''), 0, 10), '', self::CODE[$a['city'] ?? ''] ?? '', $a, $b, '', ''];
                }
            }

            $moves[] = [$dDate ?: substr((string) ($last['checkOut'] ?? ''), 0, 10), $dTime, $apOut, $last, $apOut . ' Airport', $dFl, 'out'];
            $agents[(string) $v->get('agentName')] = (string) $v->get('agentName');

            foreach ($moves as [$date, $time, , $fromX, $toX, $fl, $kind]) {
                if ($date === '' || $date < $from || $date > $to) {
                    continue;
                }

                if ($agent !== '' && $agent !== (string) $v->get('agentName')) {
                    continue;
                }

                $isAirFrom = is_string($fromX);
                $isAirTo = is_string($toX);
                $fCode = $isAirFrom ? substr($fromX, 0, 3) : (self::CODE[$fromX['city'] ?? ''] ?? '');
                $tCode = $isAirTo ? substr($toX, 0, 3) : (self::CODE[$toX['city'] ?? ''] ?? '');
                $sec = $fCode . '-' . $tCode;

                if ($isAirFrom === false && $isAirTo === false && $kind === '') {
                    $sec = $fCode . '-' . $tCode;
                }

                $sectors[$sec] = $sec;

                if ($sectorF !== '' && $sectorF !== $sec) {
                    continue;
                }

                $fromTxt = $isAirFrom ? $fromX : ((string) ($fromX['hotelName'] ?? '') . ' (' . ($fromX['city'] ?? '') . ')');
                $toTxt = $isAirTo ? $toX : ((string) ($toX['hotelName'] ?? '') . ' (' . ($toX['city'] ?? '') . ')');
                $pick = null;

                foreach ($tr as $t) {
                    if (substr((string) ($t['travelDate'] ?? ''), 0, 10) === $date) {
                        $pick = $t;
                        break;
                    }
                }

                $time = $time !== '' ? $time : substr((string) ($pick['pickupTime'] ?? ''), 0, 5);
                $warn = '';

                if (($isAirFrom && !is_array($toX)) || ($isAirTo && !is_array($fromX))) {
                    $warn = '';
                }

                if ($fl === '' && ($isAirFrom || $isAirTo)) {
                    $warn = 'Flight not entered';
                }

                $groups[$sec]['rows'][] = [
                    'date' => $date, 'time' => $time, 'pax' => $pax,
                    'cells' => [
                        '', date('d-M-Y', strtotime($date)), $time, (string) $v->get('name'), (string) $v->get('manualNo'), (string) $v->get('agentName'),
                        (string) ($v->get('familyHead') ?: $v->get('customName')), $pax, $cnt['A'] ?: '', $cnt['C'] ?: '', $cnt['I'] ?: '', $fl,
                        $fromTxt, $toTxt, $conf['Makkah'][0], $conf['Makkah'][1], $conf['Madinah'][0], $conf['Madinah'][1],
                        (string) ($pick['vehicleType'] ?? $v->get('transportType')), (string) ($pick['supplierName'] ?? $v->get('transporterName')),
                        trim((string) $v->get('specialInstructions') . ($warn !== '' ? ' [' . $warn . ']' : '')),
                    ],
                ];
                $paxTotal += $pax;
            }
        }

        $order = ['JED-MAK', 'JED-MAD', 'MED-MAD', 'MED-MAK', 'MAK-MAD', 'MAD-MAK', 'MAK-JED', 'MAK-MED', 'MAD-MED', 'MAD-JED'];
        uksort($groups, function ($a, $b) use ($order) {
            $x = array_search($a, $order);
            $y = array_search($b, $order);

            return [$x === false ? 99 : $x, $a] <=> [$y === false ? 99 : $y, $b];
        });
        ksort($agents);
        ksort($sectors);
        $title = 'Transport Movement';
        $period = strtoupper(date('d-M-Y', strtotime($from))) . ' To ' . strtoupper(date('d-M-Y', strtotime($to)));
        $e = fn ($v) => P::e($v);
        $names = ['JED-MAK' => 'Jeddah Airport → Makkah', 'JED-MAD' => 'Jeddah Airport → Madinah', 'MED-MAD' => 'Madinah Airport → Madinah', 'MED-MAK' => 'Madinah Airport → Makkah', 'MAK-MAD' => 'Makkah → Madinah', 'MAD-MAK' => 'Madinah → Makkah', 'MAK-JED' => 'Makkah → Jeddah Airport', 'MAK-MED' => 'Makkah → Madinah Airport', 'MAD-MED' => 'Madinah → Madinah Airport', 'MAD-JED' => 'Madinah → Jeddah Airport'];
        $table = '<table class="ai"><thead><tr>';

        foreach (self::HEAD as $h) {
            $table .= '<th>' . $e($h) . '</th>';
        }

        $table .= '</tr></thead><tbody>';
        $cols = count(self::HEAD);

        foreach ($groups as $sec => $g) {
            usort($g['rows'], fn ($x, $y) => [$x['date'], $x['time']] <=> [$y['date'], $y['time']]);
            $gp = array_sum(array_column($g['rows'], 'pax'));
            $table .= '<tr class="fh"><td colspan="' . $cols . '"><div class="fb"><span class="fi">&#128652;</span><span class="fn">' . $e(str_replace('-', ' → ', $sec)) . '</span><span class="fs">' . $e($names[$sec] ?? $sec) . '</span><span class="ft">' . count($g['rows']) . ' transfer(s)</span><span class="fp">' . $gp . ' PAX</span></div></td></tr>';

            foreach ($g['rows'] as $i => $r) {
                $table .= '<tr>';

                foreach ($r['cells'] as $ci => $c) {
                    $table .= '<td>' . ($ci === 0 ? ($i + 1) : $e($c)) . '</td>';
                }

                $table .= '</tr>';
            }

            $groups[$sec]['pax'] = $gp;
            $groups[$sec]['n'] = count($g['rows']);
        }

        if (!$groups) {
            $table .= '<tr><td colspan="' . $cols . '" class="empty">No transport movements found for this period.</td></tr>';
        }

        $table .= '<tr class="tp"><td colspan="7">Total Pax:</td><td colspan="' . ($cols - 7) . '">' . $paxTotal . '</td></tr></tbody></table>';
        $sum = '<table class="sm"><tr><th>Sector</th><th>Route</th><th>Transfers</th><th>Pax</th></tr>';

        foreach ($groups as $sec => $g) {
            $sum .= '<tr><td>' . $e($sec) . '</td><td>' . $e($names[$sec] ?? '') . '</td><td>' . $g['n'] . '</td><td>' . $g['pax'] . '</td></tr>';
        }

        $sum .= '<tr class="tp"><td colspan="3">Total Pax:</td><td>' . $paxTotal . '</td></tr></table>';
        $head = '<div class="rh"><div><span>Report:</span> <b>' . $e($title) . '</b></div><div><span>Period:</span> <b>' . $e($period) . '</b></div></div>';
        $st = $live ? 'live' : 'approved';

        if ($request->getQueryParam('xls')) {
            $css = 'table{border-collapse:collapse;font-family:Calibri,Arial;font-size:11px}th{background:#0d2748;color:#fff;border:1px solid #888;padding:3px}td{border:1px solid #bbb;padding:3px}.fh td{background:#0a2c55;color:#f3d98b;font-weight:bold;font-size:16px;text-align:center}.tp td{font-weight:bold;background:#eef3fa}';
            $response->setHeader('Content-Type', 'application/vnd.ms-excel; charset=utf-8');
            $response->setHeader('Content-Disposition', 'attachment; filename="Transport_Movement_' . $from . '_To_' . $to . '.xls"');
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
        $qd = fn ($d, $d2 = null) => http_build_query(['entryPoint' => 'transportMovement', 'from' => $d, 'to' => $d2 ?: $d, 'agent' => $agent, 'sector' => $sectorF, 'status' => $st]);
        $q = http_build_query(['entryPoint' => 'transportMovement', 'from' => $from, 'to' => $to, 'agent' => $agent, 'sector' => $sectorF, 'status' => $st, 'xls' => 1]);
        $secOpts = ['' => 'All sectors'];

        foreach ($sectors as $s) {
            $secOpts[$s] = str_replace('-', ' → ', $s) . ' · ' . ($names[$s] ?? '');
        }

        $html = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Transport Movement</title><style>
body{margin:0;font-family:"Segoe UI",Arial,sans-serif;font-size:13px;background:#eef3fa;color:#0d2748}
.wrap{padding:20px}form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}label{display:flex;gap:6px;align-items:center;font-size:12px;color:#5f7391;font-weight:700}
input,select,button,a.btn{font:inherit;padding:8px 10px;border:1px solid #cfd9e8;border-radius:8px;background:#fff;color:#0d2748}
button,a.btn{background:#0d2748;color:#fff;font-weight:700;cursor:pointer;border:0;text-decoration:none}button.g,a.g{background:#d9b25f;color:#0d2748}a.qd{background:#fff;color:#0a2c55;border:2px solid #0a2c55;padding:6px 14px}a.qd.on{background:#0a2c55;color:#f3d98b}
.rh{margin:0 0 14px;font-size:20px;line-height:1.55;border-left:6px solid #d9b25f;padding:4px 0 4px 14px}.rh span{display:inline-block;min-width:78px;color:#5f7391;font-weight:700}.rh b{color:#0a2c55;font-size:22px}
.sc{overflow:auto;border-radius:14px;box-shadow:0 6px 22px rgba(8,34,68,.08);background:#fff}
table.ai{border-collapse:collapse;width:max-content;min-width:100%}table.ai th{position:sticky;top:0;background:#0d2748;color:#fff;font-size:11px;letter-spacing:.03em;padding:8px 9px;text-align:left;white-space:nowrap}
table.ai td{font-size:12px;padding:6px 9px;border-top:1px solid #edf1f7;white-space:nowrap}table.ai tr:nth-child(even) td{background:#fafcff}
tr.fh td{background:#fff!important;border-top:2px solid #d9b25f;padding:6px 0!important}
.fb{position:sticky;left:0;width:calc(100vw - 70px);display:flex;align-items:center;justify-content:center;gap:14px;margin:0 8px;padding:6px 16px;border-radius:10px;background:linear-gradient(135deg,#0a2c55,#0d3b73);color:#fff;box-shadow:0 3px 10px rgba(8,34,68,.2);border-bottom:3px solid #d9b25f;white-space:nowrap}
.fb .fi{font-size:16px;color:#f3d98b}.fb .fn{font-size:16px;font-weight:900;letter-spacing:.04em;color:#f3d98b}.fb .fs{font-size:14px;font-weight:800}.fb .ft{font-size:12.5px;font-weight:700;color:#cfe0f5}.fb .fp{background:#d9b25f;color:#0a2c55;font-size:12px;font-weight:900;padding:3px 12px;border-radius:999px}
tr.tp td{font-weight:800;background:#eef3fa!important;border-top:2px solid #0d2748}.empty{text-align:center;padding:30px;color:#5f7391}
table.sm{border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 6px 22px rgba(8,34,68,.08);margin-top:18px;min-width:460px}table.sm th{background:#0d2748;color:#fff;padding:8px 14px;font-size:11px;text-transform:uppercase;text-align:left}table.sm td{padding:7px 14px;border-top:1px solid #edf1f7}
.s{font-size:11px;color:#5f7391;margin-top:12px}
@page{size:A3 landscape;margin:8mm}@media print{form,.nopr{display:none}body{background:#fff}.wrap{padding:0}.sc{overflow:visible;box-shadow:none}table.ai th{position:static}table.ai td,table.ai th{font-size:8px;padding:3px 4px}.fb{position:static;width:auto}}
</style></head><body><div class="wrap">
<form method="get"><input type="hidden" name="entryPoint" value="transportMovement">
<label>From<input type="date" name="from" value="' . $e($from) . '"></label><label>To<input type="date" name="to" value="' . $e($to) . '"></label>
<select name="agent" title="Agent">' . $opt(['' => 'All agents'] + array_filter($agents), $agent) . '</select>
<select name="sector" title="Sector">' . $opt($secOpts, $sectorF) . '</select>
<select name="status" title="Vouchers">' . $opt(['approved' => 'Approved vouchers only', 'live' => 'All except cancelled'], $st) . '</select>
<button>Show</button><a class="btn qd" href="?' . $e($qd($yesterday)) . '">Yesterday</a><a class="btn qd' . ($from === $today && $to === $today ? ' on' : '') . '" href="?' . $e($qd($today)) . '">Today</a><a class="btn qd' . ($from === $tomorrow && $to === $tomorrow ? ' on' : '') . '" href="?' . $e($qd($tomorrow)) . '">Tomorrow</a><a class="btn qd' . ($from === $today && $to === $week ? ' on' : '') . '" href="?' . $e($qd($today, $week)) . '">Next 7 days</a><button type="button" class="g" onclick="window.print()">Print</button><a class="btn g" href="?' . $e($q) . '">Download Excel</a></form>'
            . $head . '<div class="sc">' . $table . '</div>' . $sum
            . '<p class="s">Built from each voucher: arrival flight and first hotel, hotel changes (Makkah / Madinah), and last hotel and return flight. Pick-up time and vehicle come from the voucher transport rows when one is entered for that date.</p></div></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
