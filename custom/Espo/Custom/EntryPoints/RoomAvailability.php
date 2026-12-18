<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\EntityManager;

/**
 * Date-wise room availability of Hotel Kurki: ?entryPoint=roomAvailability&from=2026-11-01&days=14[&city=Makkah]
 * Per hotel and per day: rooms occupied / available. Makkah and Madinah each have a total row.
 */
class RoomAvailability implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private RoomService $rooms) {}

    private function cityOf(string $city, string $name): string
    {
        $t = strtolower($city . ' ' . $name);

        if (preg_match('/mak|mec/', $t)) {
            return 'Makkah';
        }

        if (preg_match('/madin|medin|hamouda|nebras/', $t)) {
            return 'Madinah';
        }

        return 'Other';
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CRoom', 'read')) {
            throw new Forbidden();
        }

        $from = (string) $request->getQueryParam('from');
        $from = preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) ? $from : date('Y-m-d');
        $days = max(1, min(62, (int) ($request->getQueryParam('days') ?: 14)));
        $only = (string) $request->getQueryParam('city');
        $dates = [];

        for ($i = 0; $i < $days; $i++) {
            $dates[] = date('Y-m-d', strtotime($from . " +$i day"));
        }

        $last = end($dates);

        /* hotels and their usable rooms: private rooms are counted in ROOMS, Sharing rooms in BEDS */
        $hotels = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->order('name')->find() as $h) {
            $hotels[$h->getId()] = ['name' => (string) $h->get('name'), 'city' => $this->cityOf((string) $h->get('city'), (string) $h->get('name')), 'p' => 0, 'pbeds' => 0, 's' => 0, 'sbeds' => 0];
        }

        $roomInfo = [];

        foreach ($this->entityManager->getRDBRepository('CRoom')->find() as $r) {
            $hid = (string) $r->get('hotelId');

            if (!isset($hotels[$hid]) || in_array((string) $r->get('roomStatus'), ['Maintenance', 'Out of Order'], true)) {
                continue;
            }

            $cap = max(1, (int) $r->get('bedCapacity'));
            $sh = (string) $r->get('roomType') === 'Sharing';
            $roomInfo[$r->getId()] = ['h' => $hid, 'sh' => $sh, 'cap' => $cap];
            $hotels[$hid][$sh ? 's' : 'p']++;
            $hotels[$hid][$sh ? 'sbeds' : 'pbeds'] += $cap;
        }

        /* per hotel per day: private rooms (confirmed / pending sets) and sharing beds (numbers, with gender), arrivals, departures */
        $conf = [];
        $pend = [];
        $arr = [];
        $dep = [];
        $bc = [];
        $bp = [];
        $ba = [];
        $bd = [];
        $gen = [];
        $list = [];

        $bookings = $this->entityManager->getRDBRepository('CBooking')->where([
            'bookingStatus' => RoomService::ACTIVE_STATUSES,
            'checkIn<=' => $last,
            'checkOut>=' => $from,
        ])->order('checkIn')->find();

        foreach ($bookings as $b) {
            $in = substr((string) $b->get('checkIn'), 0, 10);
            $out = substr((string) $b->get('checkOut'), 0, 10);
            $st = (string) $b->get('bookingStatus');
            $ids = $this->rooms->roomIdsOf($b);
            $hid = (string) $b->get('hotelId');
            $kind = (string) $b->get('sharingType');
            $bedShare = in_array($kind, RoomService::BED_SHARING, true);
            $left = max(1, (int) $b->get('pax'));
            $g = $kind === 'Male Sharing' ? 'm' : ($kind === 'Female Sharing' ? 'f' : 'w');

            if (!$ids && isset($hotels[$hid])) {
                $list[$hid][] = [$b, $in, $out, $st];
            }

            $seen = [];

            foreach ($ids as $rid) {
                $info = $roomInfo[$rid] ?? null;

                if (!$info) {
                    continue;
                }

                $h = $info['h'];

                if (!isset($seen[$h])) {
                    $seen[$h] = true;
                    $list[$h][] = [$b, $in, $out, $st];
                }

                if ($info['sh']) {
                    $nb = $bedShare ? min($left, $info['cap']) : $info['cap'];

                    if ($bedShare) {
                        $left -= $nb;
                    }

                    if ($nb <= 0) {
                        continue;
                    }

                    foreach ($dates as $d) {
                        if ($d >= $in && $d < $out) {
                            if ($st === 'Pending') {
                                $bp[$h][$d] = ($bp[$h][$d] ?? 0) + $nb;
                            } else {
                                $bc[$h][$d] = ($bc[$h][$d] ?? 0) + $nb;
                                $gen[$h][$d][$g] = ($gen[$h][$d][$g] ?? 0) + $nb;
                            }
                        }

                        if ($d === $in) {
                            $ba[$h][$d] = ($ba[$h][$d] ?? 0) + $nb;
                        }

                        if ($d === $out) {
                            $bd[$h][$d] = ($bd[$h][$d] ?? 0) + $nb;
                        }
                    }

                    continue;
                }

                foreach ($dates as $d) {
                    if ($d >= $in && $d < $out) {
                        if ($st === 'Pending') {
                            $pend[$h][$d][$rid] = true;
                        } else {
                            $conf[$h][$d][$rid] = true;
                        }
                    }

                    if ($d === $in) {
                        $arr[$h][$d][$rid] = true;
                    }

                    if ($d === $out) {
                        $dep[$h][$d][$rid] = true;
                    }
                }
            }
        }

        $e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
        $cell = function (int $c, int $p, int $total, int $a, int $dp) {
            if ($total === 0) {
                return '<td class="c0">–</td>';
            }

            $free = max(0, $total - $c - $p);
            $pct = ($c + $p) / $total;
            $cls = $pct >= 1 ? 'full' : ($pct >= .75 ? 'high' : ($pct >= .4 ? 'mid' : 'low'));
            $x = '<b>' . $free . '</b><span class="u">avail</span>'
                . '<div class="m"><i class="k c" title="Occupied (confirmed / checked in)">' . $c . '</i><i class="k p" title="Pending">' . $p . '</i></div>';

            if ($a || $dp) {
                $x .= '<div class="mv">' . ($a ? '<span class="in" title="Check-in">▼' . $a . '</span>' : '') . ($dp ? '<span class="out" title="Check-out">▲' . $dp . '</span>' : '') . '</div>';
            }

            return '<td class="' . $cls . '">' . $x . '</td>';
        };

        $bcell = function (int $c, int $p, int $total, int $a, int $dp, array $gd) {
            if ($total === 0) {
                return '<td class="c0">–</td>';
            }

            $free = max(0, $total - $c - $p);
            $pct = ($c + $p) / $total;
            $cls = $pct >= 1 ? 'full' : ($pct >= .75 ? 'high' : ($pct >= .4 ? 'mid' : 'low'));
            $x = '<b>' . $free . '</b><span class="u">beds free</span>'
                . '<div class="m"><i class="k c" title="Beds occupied (confirmed / checked in)">' . $c . '</i><i class="k p" title="Beds held by pending bookings">' . $p . '</i></div>';

            if (($gd['m'] ?? 0) || ($gd['f'] ?? 0) || ($gd['w'] ?? 0)) {
                $x .= '<div class="gd">' . (($gd['m'] ?? 0) ? '<i class="gm" title="Beds taken by Male Sharing groups">♂' . $gd['m'] . '</i>' : '') . (($gd['f'] ?? 0) ? '<i class="gf" title="Beds taken by Female Sharing groups">♀' . $gd['f'] . '</i>' : '')
                    . (($gd['w'] ?? 0) ? '<i class="gw" title="Beds in rooms taken whole (Family / Private)">▣' . $gd['w'] . '</i>' : '') . '</div>';
            }

            if ($a || $dp) {
                $x .= '<div class="mv">' . ($a ? '<span class="in" title="Beds checking in">▼' . $a . '</span>' : '') . ($dp ? '<span class="out" title="Beds checking out">▲' . $dp . '</span>' : '') . '</div>';
            }

            return '<td class="' . $cls . '">' . $x . '</td>';
        };

        $head = '<th class="hn">Hotel</th><th>Type / Capacity</th>';

        foreach ($dates as $d) {
            $we = in_array(date('N', strtotime($d)), ['5', '6'], true) ? ' we' : '';
            $head .= '<th class="' . trim($we) . '">' . date('D', strtotime($d)) . '<br>' . date('d M', strtotime($d)) . '</th>';
        }

        $body = '';
        $kpi = ['pr' => 0, 'pc' => 0, 'pp' => 0, 'pa' => 0, 'pd' => 0, 'sb' => 0, 'sc' => 0, 'sp' => 0, 'sa' => 0, 'sd' => 0, 'gm' => 0, 'gf' => 0, 'gw' => 0];
        $detail = '';
        $today = $dates[0];
        $cols = 2 + count($dates);

        foreach (['Makkah', 'Madinah', 'Other'] as $city) {
            if ($only !== '' && $only !== $city) {
                continue;
            }

            $group = array_filter($hotels, fn($h) => $h['city'] === $city && ($h['p'] + $h['s']) > 0);

            if (!$group) {
                continue;
            }

            $tc = $tp = $ta = $td = $sc = $sp = $sa = $sd = array_fill_keys($dates, 0);
            $tg = array_fill_keys($dates, ['m' => 0, 'f' => 0, 'w' => 0]);
            $totP = $totS = $totSbeds = $totPbeds = 0;
            $rows = '';

            foreach ($group as $hid => $h) {
                $totP += $h['p'];
                $totPbeds += $h['pbeds'];
                $totS += $h['s'];
                $totSbeds += $h['sbeds'];
                $span = ($h['p'] > 0 ? 1 : 0) + ($h['s'] > 0 ? 1 : 0);
                $first = true;
                $name = '<td class="hn" rowspan="' . $span . '">' . $e($h['name']) . '</td>';

                if ($h['p'] > 0) {
                    $rows .= '<tr class="r1">' . $name . '<td class="rm">' . $h['p'] . ' rooms<small>Double / Triple / Quad / Suite · ' . $h['pbeds'] . ' beds</small></td>';
                    $first = false;

                    foreach ($dates as $d) {
                        $c = count($conf[$hid][$d] ?? []);
                        $p = count($pend[$hid][$d] ?? []);
                        $a = count($arr[$hid][$d] ?? []);
                        $dp = count($dep[$hid][$d] ?? []);
                        $tc[$d] += $c;
                        $tp[$d] += $p;
                        $ta[$d] += $a;
                        $td[$d] += $dp;
                        $rows .= $cell($c, $p, $h['p'], $a, $dp);
                    }

                    $rows .= '</tr>';
                }

                if ($h['s'] > 0) {
                    $rows .= '<tr class="r2">' . ($first ? $name : '') . '<td class="rm sb">' . $h['sbeds'] . ' sharing beds<small>' . $h['s'] . ' sharing rooms</small></td>';

                    foreach ($dates as $d) {
                        $c = (int) ($bc[$hid][$d] ?? 0);
                        $p = (int) ($bp[$hid][$d] ?? 0);
                        $a = (int) ($ba[$hid][$d] ?? 0);
                        $dp = (int) ($bd[$hid][$d] ?? 0);
                        $gd = $gen[$hid][$d] ?? [];
                        $sc[$d] += $c;
                        $sp[$d] += $p;
                        $sa[$d] += $a;
                        $sd[$d] += $dp;

                        foreach (['m', 'f', 'w'] as $k) {
                            $tg[$d][$k] += (int) ($gd[$k] ?? 0);
                        }

                        $rows .= $bcell($c, $p, $h['sbeds'], $a, $dp, $gd);
                    }

                    $rows .= '</tr>';
                }

                if (empty($list[$hid])) {
                    $detail .= '<h3><span class="tag ' . strtolower($city) . '">' . $e($city) . '</span> ' . $e($h['name']) . '</h3><p class="none">No bookings in this period – all rooms and beds available.</p>';
                } else {
                    $detail .= '<h3><span class="tag ' . strtolower($city) . '">' . $e($city) . '</span> ' . $e($h['name']) . '</h3><table class="dt"><thead><tr><th>Confirmation</th><th>Guest</th><th>Voucher</th><th>Room(s)</th><th>Sharing</th><th>Check-in</th><th>Check-out</th><th>Nights</th><th>Status</th></tr></thead><tbody>';

                    foreach ($list[$hid] as [$b, $in, $out, $st]) {
                        $nights = max(0, (int) round((strtotime($out) - strtotime($in)) / 86400));
                        $detail .= '<tr><td>' . $e($b->get('confirmationNumber')) . '</td><td class="l">' . $e($b->get('guestName') ?: $b->get('name')) . '</td><td>' . $e($b->get('voucherNo')) . '</td><td>' . $e($b->get('roomNumbers')) . '</td><td>'
                            . (in_array((string) $b->get('sharingType'), ['Male Sharing', 'Female Sharing'], true) ? $e($b->get('sharingType')) . ' · ' . (int) $b->get('pax') . ' bed(s)' : ((string) $b->get('sharingType') === 'Family Sharing' ? 'Family' : '–')) . '</td><td>'
                            . $e(date('d M Y', strtotime($in))) . '</td><td>' . $e(date('d M Y', strtotime($out))) . '</td><td>' . $nights . '</td><td><span class="st ' . strtolower(str_replace(' ', '', $st)) . '">' . $e($st) . '</span></td></tr>';
                    }

                    $detail .= '</tbody></table>';
                }
            }


            $kpi['pr'] += $totP;
            $kpi['pc'] += $tc[$today];
            $kpi['pp'] += $tp[$today];
            $kpi['pa'] += $ta[$today];
            $kpi['pd'] += $td[$today];
            $kpi['sb'] += $totSbeds;
            $kpi['sc'] += $sc[$today];
            $kpi['sp'] += $sp[$today];
            $kpi['sa'] += $sa[$today];
            $kpi['sd'] += $sd[$today];
            $kpi['gm'] += $tg[$today]['m'];
            $kpi['gf'] += $tg[$today]['f'];
            $kpi['gw'] += $tg[$today]['w'];

            $body .= '<tr class="grp ' . strtolower($city) . '"><td colspan="' . $cols . '">' . strtoupper($city) . '</td></tr>' . $rows;

            if ($totP) {
                $body .= '<tr class="sum"><td class="hn">Total ' . $e($city) . ' – rooms</td><td class="rm">' . $totP . ' rooms<small>' . $totPbeds . ' beds</small></td>';

                foreach ($dates as $d) {
                    $body .= $cell($tc[$d], $tp[$d], $totP, $ta[$d], $td[$d]);
                }

                $body .= '</tr>';
            }

            if ($totS) {
                $body .= '<tr class="sum"><td class="hn">Total ' . $e($city) . ' – sharing beds</td><td class="rm sb">' . $totSbeds . ' beds<small>' . $totS . ' sharing rooms</small></td>';

                foreach ($dates as $d) {
                    $body .= $bcell($sc[$d], $sp[$d], $totSbeds, $sa[$d], $sd[$d], $tg[$d]);
                }

                $body .= '</tr>';
            }
        }

        $pFree = max(0, $kpi['pr'] - $kpi['pc'] - $kpi['pp']);
        $sFree = max(0, $kpi['sb'] - $kpi['sc'] - $kpi['sp']);
        $pOcc = $kpi['pr'] ? round(($kpi['pc'] + $kpi['pp']) / $kpi['pr'] * 100) : 0;
        $sOcc = $kpi['sb'] ? round(($kpi['sc'] + $kpi['sp']) / $kpi['sb'] * 100) : 0;
        $card = fn($label, $v, $cls, $sub = '') => '<div class="card ' . $cls . '"><div class="lb">' . $label . '</div><div class="vl">' . $v . '</div><div class="sb">' . $sub . '</div></div>';
        $cards = '<div class="grplbl">PRIVATE ROOMS <small>Double · Triple · Quad · Family Suite — counted in rooms</small></div><div class="cards">'
            . $card('Total rooms', $kpi['pr'], 'n', 'in view')
            . $card('Occupied', $kpi['pc'], 'o', 'confirmed / checked in')
            . $card('Pending', $kpi['pp'], 'p', 'held, not yet confirmed')
            . $card('Available', $pFree, 'a', $pOcc . '% full' . ($kpi['pp'] ? ' · ' . ($pFree + $kpi['pp']) . ' if pending released' : ''))
            . $card('Check-ins', $kpi['pa'], 'i', 'rooms arriving')
            . $card('Check-outs', $kpi['pd'], 'x', 'rooms departing') . '</div>'
            . '<div class="grplbl">SHARING BEDS <small>rooms sold bed by bed — counted in beds</small></div><div class="cards">'
            . $card('Total beds', $kpi['sb'], 'n', 'in sharing rooms')
            . $card('Occupied', $kpi['sc'], 'o', '♂ ' . $kpi['gm'] . ' · ♀ ' . $kpi['gf'] . ' · whole-room ' . $kpi['gw'])
            . $card('Pending', $kpi['sp'], 'p', 'held, not yet confirmed')
            . $card('Available beds', $sFree, 'a', $sOcc . '% full' . ($kpi['sp'] ? ' · ' . ($sFree + $kpi['sp']) . ' if pending released' : ''))
            . $card('Check-ins', $kpi['sa'], 'i', 'beds arriving')
            . $card('Check-outs', $kpi['sd'], 'x', 'beds departing') . '</div>';

        $opt = fn($v, $l) => '<option value="' . $v . '"' . ($only === $v ? ' selected' : '') . '>' . $l . '</option>';
        $html = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><title>Room Availability – Hotel Kurki</title><style>
*{box-sizing:border-box}
body{font-family:Segoe UI,Arial,sans-serif;margin:0;color:#1f2d3d;background:#f1f4f8}
.top{background:#14233a;color:#fff;padding:16px 24px;display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #d9b25f}
.top h1{font-size:20px;margin:0;letter-spacing:.03em}.top small{color:#c9d3e0}
.pg{padding:18px 24px}
form{margin-bottom:16px;display:flex;gap:10px;flex-wrap:wrap;align-items:end;background:#fff;padding:12px 14px;border-radius:8px;box-shadow:0 1px 3px #0001}
label{font-size:11px;display:block;color:#667;text-transform:uppercase;letter-spacing:.05em;margin-bottom:2px}
input,select{padding:6px 8px;border:1px solid #bbc;border-radius:6px}
button{padding:8px 16px;background:#1f5fae;color:#fff;border:0;border-radius:6px;font-weight:600;cursor:pointer}
button.g{background:#fff;color:#1f5fae;border:1px solid #1f5fae}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-bottom:16px}
.card{background:#fff;border-radius:8px;padding:12px 14px;box-shadow:0 1px 3px #0001;border-left:5px solid #889}
.card .lb{font-size:11px;text-transform:uppercase;color:#667;letter-spacing:.06em}.card .vl{font-size:28px;font-weight:800}.card .sb{font-size:11px;color:#889}
.card.o{border-color:#c0392b}.card.p{border-color:#e0a100}.card.a{border-color:#2e9d4f}.card.i{border-color:#1f5fae}.card.x{border-color:#7b4fb3}
.leg{margin:0 0 10px;font-size:12px;color:#556}.leg span{display:inline-block;padding:2px 8px;margin-right:6px;border-radius:4px}
.wrap{overflow:auto;background:#fff;border-radius:8px;box-shadow:0 1px 3px #0002;max-height:75vh}
table.g{border-collapse:separate;border-spacing:0;font-size:12px;min-width:100%}
.g th,.g td{border-right:1px solid #e6e9ee;border-bottom:1px solid #e6e9ee;padding:5px 6px;text-align:center;white-space:nowrap;min-width:62px}
.g th{background:#14233a;color:#fff;position:sticky;top:0;z-index:2;font-weight:600}.g th.we{background:#2a3f5f}
.g th.hn,.g td.hn{text-align:left;min-width:190px;position:sticky;left:0;z-index:1}.g th.hn{z-index:3}
.g td.hn{background:#fff;font-weight:700}.g td.rm{background:#f6f8fb;font-weight:700}.g td.rm small{display:block;font-weight:400;color:#889}
.g td b{font-size:16px}.g .u{display:block;font-size:9px;text-transform:uppercase;color:#667}
.m{margin-top:2px}.k{font-style:normal;display:inline-block;min-width:18px;padding:0 4px;border-radius:9px;color:#fff;font-size:10px;margin:0 1px}.k.c{background:#c0392b}.k.p{background:#e0a100}
.grplbl{margin:6px 0 6px;font-size:12px;font-weight:800;letter-spacing:.1em;color:#14233a}.grplbl small{font-weight:500;letter-spacing:0;color:#667;margin-left:8px;text-transform:none}
.gd{margin-top:2px;font-size:10px;white-space:nowrap}.gd i{font-style:normal;font-weight:700;margin:0 2px}.gm{color:#1f5fae}.gf{color:#c2185b}.gw{color:#6d4c41}
.how{background:#fff;border-radius:8px;box-shadow:0 1px 3px #0001;padding:10px 16px;margin:0 0 12px;font-size:12.5px;color:#334}.how ul{margin:6px 0 0;padding-left:18px}.how li{margin:0 0 4px}.how .k{vertical-align:baseline;padding:0 8px}
.g td.rm.sb{background:#eaf1fb}tr.r2 td.rm{border-bottom:2px solid #c9d3e0}.g td.rm small{max-width:150px;white-space:normal;font-size:10px}
.mv{font-size:10px;margin-top:2px}.mv .in{color:#1f5fae;margin-right:4px}.mv .out{color:#7b4fb3}
td.low{background:#e3f5e7}td.mid{background:#fff6cf}td.high{background:#fde3c0}td.full{background:#f6c6c6}td.c0{background:#eee;color:#99a}
tr.grp td{background:#14233a;color:#d9b25f;font-weight:800;text-align:left;letter-spacing:.14em;position:sticky;left:0}
tr.grp.makkah td{background:#0e4d45}tr.grp.madinah td{background:#1d4a2c}
tr.sum td{font-weight:700;border-top:2px solid #14233a}tr.sum td.hn{background:#eef2f7}
p.none{margin:0;padding:8px 10px;background:#fff;color:#2e7d4a;font-size:12px;border-left:4px solid #2e9d4f}
h2{font-size:16px;margin:24px 0 4px}h3{font-size:14px;margin:18px 0 6px}
.tag{font-size:10px;padding:2px 8px;border-radius:10px;color:#fff;background:#778;vertical-align:middle}.tag.makkah{background:#0e4d45}.tag.madinah{background:#1d4a2c}
table.dt{border-collapse:collapse;width:100%;background:#fff;font-size:12px;box-shadow:0 1px 3px #0001}
.dt th{background:#e8edf4;text-align:left;padding:6px 8px;border-bottom:2px solid #14233a}.dt td{padding:6px 8px;border-bottom:1px solid #e6e9ee}.dt td.l{font-weight:600}
.st{padding:1px 8px;border-radius:10px;font-size:11px;color:#fff;background:#778}.st.confirmed{background:#c0392b}.st.pending{background:#e0a100}.st.checkedin{background:#1f5fae}
@media print{.top{border-bottom:2px solid #000}form,.noprint{display:none}.wrap{max-height:none;overflow:visible}body{background:#fff}.pg{padding:8px}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4 landscape;margin:8mm}}
</style></head><body>
<div class="top"><div><h1>HOTEL KURKI – ROOM AVAILABILITY REPORT</h1><small>' . $e(date('d M Y', strtotime($from))) . ' to ' . $e(date('d M Y', strtotime($last))) . ' · ' . $days . ' days' . ($only ? ' · ' . $e($only) : ' · Makkah &amp; Madinah') . '</small></div><small>Generated ' . date('d M Y H:i') . '</small></div>
<div class="pg"><form method="get"><input type="hidden" name="entryPoint" value="roomAvailability">
<div><label>From</label><input type="date" name="from" value="' . $e($from) . '"></div>
<div><label>Days</label><input type="number" name="days" min="1" max="62" value="' . $days . '" style="width:70px"></div>
<div><label>City</label><select name="city">' . $opt('', 'All') . $opt('Makkah', 'Makkah') . $opt('Madinah', 'Madinah') . '</select></div>
<button>Show</button><button type="button" class="g" onclick="window.print()">Print / PDF</button></form>
' . $cards . '
<div class="how"><b>How to read this report</b>
<ul><li><b>Private rooms</b> (Double / Triple / Quad / Family Suite) are sold as a whole room. Each cell shows the <b>rooms available</b>.</li>
<li><b>Sharing beds</b> are sold bed by bed. Each cell shows the <b>beds available</b>; <span class="gm">♂</span> beds taken by Male Sharing groups, <span class="gf">♀</span> beds taken by Female Sharing groups, <span class="gw">▣</span> beds in rooms taken whole (Family / Private). A sharing room never mixes men and women.</li>
<li><i class="k c">red</i> <b>Occupied</b> – the booking is Confirmed or Checked In. The room / bed is taken.</li>
<li><i class="k p">amber</i> <b>Pending</b> – the booking or voucher is made but not yet approved. The room / bed is <b>held</b> so nobody else can book it, and it is subtracted from Available. When the voucher is approved it turns red; if it is cancelled or never confirmed it is released and Available goes up again. The cards show this as “… if pending released”.</li>
<li><b>Available</b> = Total − Occupied − Pending. ▼ check-ins and ▲ check-outs that day. Cell colour: <span style="background:#e3f5e7;padding:1px 6px">plenty free</span> <span style="background:#fff6cf;padding:1px 6px">40%+ full</span> <span style="background:#fde3c0;padding:1px 6px">75%+ full</span> <span style="background:#f6c6c6;padding:1px 6px">full</span>. Cards show the first day (' . $e(date('d M', strtotime($today))) . ').</li></ul></div>
<div class="wrap"><table class="g"><thead><tr>' . $head . '</tr></thead><tbody>' . $body . '</tbody></table></div>
<h2>Bookings in this period</h2>' . ($detail ?: '<p>No bookings in this period.</p>') . '</div></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
