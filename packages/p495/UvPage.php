<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Utils\Config;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * HKUS495: the page a QR scan opens: the same UV document the CRM shows for an approved booking (same layout, same CSS), built from the
 * booking itself (its own status, live data), read only. Passports show only their last 4 digits. Nothing is written.
 */
class UvPage
{
    private static function e($v): string
    {
        return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
    }

    private static function up($v): string
    {
        return self::e(mb_strtoupper(trim((string) $v)));
    }

    private static function arr($j): array
    {
        $a = json_decode((string) $j, true);

        return is_array($a) ? $a : [];
    }

    private static function fd(?int $t): string
    {
        return $t === null ? '' : gmdate('d F Y', $t);
    }

    private static function day(string $ymd): string
    {
        $t = strtotime(substr($ymd, 0, 10) . ' 00:00:00 UTC');

        return $t ? gmdate('l', $t) . ' | ' . gmdate('d F Y', $t) : '';
    }

    private static function add(string $d, int $n): ?int
    {
        $t = preg_match('/^\d{4}-\d{2}-\d{2}/', $d) ? strtotime(substr($d, 0, 10) . ' 00:00:00 UTC') : false;

        return $t ? $t + $n * 86400 : null;
    }

    private static function mask(string $p): string
    {
        $c = preg_replace('/\s+/', '', $p);

        return $c === '' ? '' : (strlen($c) > 4 ? '•••• ' . substr($c, -4) : $c);
    }

    private static function logo(EntityManager $em, string $flightId): string
    {
        if ($flightId === '') {
            return '';
        }

        try {
            $f = $em->getEntityById('CFlight', $flightId);
            $id = $f ? (string) $f->get('logoId') : '';
            $a = $id !== '' ? $em->getEntityById('Attachment', $id) : null;
            $fn = $a ? (string) ($a->get('sourceId') ?: $a->getId()) : '';
            $path = $fn !== '' ? dirname(__DIR__, 5) . '/data/upload/' . $fn : '';

            if ($path !== '' && is_file($path)) {
                return 'data:' . ($a->get('type') ?: 'image/png') . ';base64,' . base64_encode((string) file_get_contents($path));
            }
        } catch (\Throwable $x) {
        }

        return '';
    }

    /** the Instructions and help block (data/hotel-kurki-voucher.json), same text as the CRM document */
    private static function ih(): string
    {
        $d = ['supportPhone' => '', 'supportMakkah' => '', 'supportMadinah' => '', 'supportTransport' => '', 'email' => '', 'website' => '', 'checkInTime' => '3:00 PM', 'checkOutTime' => '12:00 PM'];
        $f = dirname(__DIR__, 5) . '/data/hotel-kurki-voucher.json';
        $j = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;
        $c = is_array($j) ? array_merge($d, $j) : $d;
        $notes = ['Please carry this voucher with you during your travel.', 'Check-in time is ' . $c['checkInTime'] . ' and check-out time is ' . $c['checkOutTime'] . ', Saudi Arabia time (unless otherwise advised).', 'Guest must present valid passport at check-in.', 'Any changes are subject to hotel policy and availability.'];

        if (!empty($c['notes']) && is_array($c['notes'])) {
            $notes = [];

            foreach ($c['notes'] as $n) {
                if (stripos((string) $n, 'contact our support team') === false) {
                    $notes[] = rtrim((string) $n, '.') . '.';
                }
            }
        }

        $li = '';

        foreach ($notes as $n) {
            $li .= '<li>' . self::e($n) . '</li>';
        }

        $hp = '';

        foreach ([['Makkah', 'supportMakkah'], ['Madinah', 'supportMadinah'], ['Transport', 'supportTransport'], ['Support', 'supportPhone']] as [$l, $k]) {
            if (trim((string) $c[$k]) !== '') {
                $hp .= '<div>' . self::e($l) . ' <b>' . self::e(trim((string) $c[$k])) . '</b></div>';
            }
        }

        if (trim((string) $c['email']) !== '') {
            $hp .= '<div>' . self::e(trim((string) $c['email'])) . '</div>';
        }

        if (trim((string) $c['website']) !== '') {
            $hp .= '<div><b>' . self::e(trim((string) $c['website'])) . '</b></div>';
        }

        return '<div class="ih"><div class="ihh">Instructions and help</div><div class="ihb"><ul>' . $li . '</ul><div class="ihr"><b>Help line &middot; 24/7</b>' . $hp . '</div></div></div>';
    }

    /** the transport lines, the same ones the CRM document shows (assigned transporter, Nebras Al Fawz when none is named) */
    private static function transport(EntityManager $em, Entity $b, array $dd): string
    {
        $legs = [];

        foreach (['arr' => 'Arrival', 'dep' => 'Departure', 'ex' => 'Extra'] as $k => $_) {
            $rid = (string) ($dd['transport']['legs'][$k]['reqId'] ?? '');
            $q = $rid !== '' ? $em->getEntityById('CTransportRequest', $rid) : null;

            if (!$q || $q->get('status') === 'CANCELLED') {
                continue;
            }

            $tid = (string) $q->get('tripId');
            $trip = $tid !== '' ? $em->getEntityById('CTransportTrip', $tid) : null;
            $asg = in_array((string) $q->get('status'), ['ASSIGNED', 'DONE'], true);
            $legs[] = ['key' => $k, 'route' => str_replace(' - ', ' → ', (string) $q->get('route')), 'date' => (string) $q->get('travelDate'), 'tr' => $asg && $trip ? strtoupper(trim((string) $trip->get('vendorName'))) : ''];
        }

        $rows = [];

        try {
            $rows = UrTransport::rows($em, $b);
        } catch (\Throwable $x) {
            $rows = [];
        }

        $vend = ['arr' => '', 'dep' => ''];

        foreach ($legs as $l) {
            if (isset($vend[$l['key']])) {
                $vend[$l['key']] = $l['tr'];
            }
        }

        foreach ($rows as $i => $r) {
            if (($r['transporter'] ?? '') === '') {
                if (preg_match('/^JEDDAH AIRPORT\s*-/i', (string) $r['route'])) {
                    $rows[$i]['transporter'] = $vend['arr'];
                } elseif (preg_match('/-\s*JEDDAH AIRPORT$/i', (string) $r['route'])) {
                    $rows[$i]['transporter'] = $vend['dep'];
                }
            }
        }

        if (!$rows) {
            foreach ($legs as $l) {
                $rows[] = ['date' => $l['date'], 'type' => 'BUS', 'service' => $l['key'] === 'arr' ? 'Airport Transfer' : ($l['key'] === 'dep' ? 'Jeddah Airport' : 'Other'), 'route' => $l['route'], 'transporter' => $l['tr']];
            }
        }

        if (!$rows) {
            return '';
        }

        $h = '<div class="fh">Transport</div><table class="trt"><tr><th>Date</th><th>Type</th><th>Service</th><th>Route</th><th>Transporter</th></tr>';

        foreach ($rows as $x) {
            $h .= '<tr><td>' . self::e(!empty($x['date']) ? self::day((string) $x['date']) : '') . '</td><td><b>' . self::e($x['type'] ?: 'BUS') . '</b></td><td>' . self::e($x['service'] ?? '') . '</td><td>' . self::e($x['route'] ?? '') . '</td><td><b style="color:#0b2a5b">' . (($x['transporter'] ?? '') !== '' ? self::e($x['transporter']) : 'NEBRAS AL FAWZ') . '</b></td></tr>';
        }

        return $h . '</table>';
    }

    public static function html(EntityManager $em, Config $cfg, Entity $b, string $qrUrl): string
    {
        $base = __DIR__ . '/';
        $css = (string) @file_get_contents($base . 'uv-card.css');
        $logo = trim((string) @file_get_contents($base . 'uv-logo.txt'));
        $g = $b->get('packageId') ? $em->getEntityById('CPackage', (string) $b->get('packageId')) : null;
        $pax = array_values(array_filter(self::arr($b->get('passengers')), 'is_array'));
        $dd = self::arr($b->get('deptData'));
        $agent = $b->get('agentId') ? $em->getEntityById('CTravelAgent', (string) $b->get('agentId')) : null;
        $legs = $g ? self::arr($g->get('outbound')) : [];

        if ($g && $g->get('groupType') === 'Return/Two way') {
            $legs = array_merge($legs, self::arr($g->get('inbound')));
        }

        $legs = array_values(array_filter($legs, 'is_array'));
        $gv = fn(string $k) => $g ? (string) $g->get($k) : '';
        $logos = [];
        $airLogo = function (array $l) use ($em, $g, &$logos): string {
            $id = (string) ($l['airlineId'] ?? '') ?: ($g ? (string) $g->get('airlineId') : '');

            if (!isset($logos[$id])) {
                $logos[$id] = self::logo($em, $id);
            }

            return $logos[$id] !== '' ? '<img alt="" src="' . $logos[$id] . '">' : self::e(mb_strtoupper((string) ($l['airlineName'] ?? '') ?: ($g ? (string) $g->get('airlineName') : '')));
        };

        /* sector */
        $codes = [];

        foreach ($legs as $i => $l) {
            if ($i === 0 && !empty($l['depCode'])) {
                $codes[] = $l['depCode'];
            }

            if (!empty($l['destCode']) && end($codes) !== $l['destCode']) {
                $codes[] = $l['destCode'];
            }
        }

        $sector = count($codes) > 1 ? implode('-', $codes) : ($g ? (string) $g->get('name') : '');
        $mkN = (int) $gv('makkahNights');
        $mk2N = (int) $gv('makkahNights2');
        $mdN = (int) $gv('madinahNights');
        $nn = $mkN + $mdN + $mk2N;

        if (!$nn && count($legs) > 1 && !empty($legs[0]['arrDate']) && !empty($legs[count($legs) - 1]['depDate'])) {
            $nn = (int) round((strtotime($legs[count($legs) - 1]['depDate']) - strtotime($legs[0]['arrDate'] ?: $legs[0]['depDate'])) / 86400);
        }

        /* guests */
        $c = ['Adult' => 0, 'Child' => 0, 'Infant' => 0];

        foreach ($pax as $x) {
            $c[preg_match('/inf/i', (string) ($x['type'] ?? '')) ? 'Infant' : (preg_match('/chi/i', (string) ($x['type'] ?? '')) ? 'Child' : 'Adult')]++;
        }

        $tot = array_sum($c);
        $parts = [];

        foreach ($c as $k => $n) {
            if ($n) {
                $parts[] = $n . ' ' . $k;
            }
        }

        $named = array_values(array_filter($pax, fn($p) => !empty($p['name'])));
        $fam = (string) $b->get('familyHead') ?: ($named ? (string) $named[0]['name'] : '');
        $pnr = trim((string) ($dd['flight']['pnr'] ?? ''));
        $em0 = fn(int $w) => '<span class="em" style="min-width:' . $w . 'px"></span>';

        $info = '<div class="info hq"><div><span>Sector</span>' . self::e($sector) . ($nn > 0 ? ' (' . $nn . ' Nights)' : '') . '</div>'
            . ($tot ? '<div><span>Guest Total</span>' . $tot . ' (' . implode(', ', $parts) . ')</div>' : '')
            . '<div><span>Family Head</span>' . ($fam !== '' ? self::up($fam) : $em0(150)) . '</div>'
            . '<div><span>Agent Name</span>' . self::up($agent ? $agent->get('name') : $b->get('agentName')) . '</div>'
            . '<div><span>PNR</span>' . ($pnr !== '' ? self::up($pnr) : $em0(150)) . '</div>'
            . '<div class="qr" id="hkqr"></div></div>';

        /* passengers (passports: last 4 only) */
        $prow = '';

        foreach ($pax as $i => $p) {
            $sx = strtoupper((string) ($p['sex'] ?? ''));
            $gd = $sx === 'M' ? 'Male' : ($sx === 'F' ? 'Female' : (string) ($p['sex'] ?? ''));
            $type = (string) ($p['type'] ?? 'Adult') ?: 'Adult';
            $nb = ($p['bed'] ?? '') === 'No' || $type === 'Infant' || ($type === 'Child' && preg_match('/without/i', (string) ($p['childBed'] ?? '')));
            $hd = ($i === 0 && !empty($p['name'])) ? ' <small style="color:#8a6d1f">(Head)</small>' : '';
            $room = !empty($p['room']) && empty($p['seatHold']) ? self::e(!empty($p['quint']) ? 'Quint' : $p['room']) . (!empty($p['sharing']) ? ' <small>(' . self::e($p['sharing']) . ')</small>' : '') : $em0(60);
            $prow .= '<tr><td>' . ($i + 1) . '</td><td>' . (!empty($p['passport']) ? self::e(self::mask((string) $p['passport'])) : $em0(90)) . '</td><td>'
                . (!empty($p['name']) ? '<b style="font-weight:700">' . self::up($p['name']) . '</b>' . $hd : '<span style="color:#8a93a8;font-weight:600">To Be Advised</span>') . '</td><td>'
                . (!empty($p['name']) && $gd !== '' ? self::e($gd) : $em0(50)) . '</td><td>' . self::e($type) . '</td><td>' . $room . '</td><td>'
                . (!empty($p['name']) ? ($nb ? 'No' : 'Yes') : $em0(30)) . '</td><td>' . (!empty($p['groupNo']) ? self::e($p['groupNo']) : $em0(60)) . '</td></tr>';
        }

        $plane = '<svg viewBox="0 0 576 512" width="16" height="14" fill="currentColor" aria-hidden="true"><path d="M482.3 192c34.2 0 93.7 29 93.7 64c0 36-59.5 64-93.7 64l-116.6 0L265.2 495.9c-5.7 10-16.3 16.1-27.8 16.1l-56.2 0c-10.6 0-18.3-10.2-15.4-20.4l49-171.6L112 320 68.8 377.6c-3 4-7.8 6.4-12.8 6.4l-42 0c-7.8 0-14-6.3-14-14c0-1.3 .2-2.6 .5-3.9L32 256 .5 145.9c-.4-1.3-.5-2.6-.5-3.9c0-7.8 6.3-14 14-14l42 0c5 0 9.8 2.4 12.8 6.4L112 192l102.9 0-49-171.6C162.9 10.2 170.6 0 181.2 0l56.2 0c11.5 0 22.1 6.2 27.8 16.1L365.7 192l116.6 0z"/></svg>';
        $fal = [];
        $fl = '';

        foreach ($legs as $i => $l) {
            $h = $airLogo($l);

            if ($h !== '' && !in_array($h, $fal, true)) {
                $fal[] = $h;
            }

            $back = $i > 0 && (strtoupper((string) ($l['destCode'] ?? '')) === strtoupper((string) ($legs[0]['depCode'] ?? '')) || $i === count($legs) - 1);
            $d1 = self::add((string) ($l['depDate'] ?? ''), 0);
            $d2 = !empty($l['arrDate']) ? self::add((string) $l['arrDate'], 0) : ($d1 !== null && !empty($l['arrTime']) && !empty($l['depTime']) && (string) $l['arrTime'] < (string) $l['depTime'] ? self::add((string) $l['depDate'], 1) : $d1);
            $fl .= '<div class="fr2"><b class="fc1">' . self::up($l['depCode'] ?? '') . '</b><span class="pl2' . ($back ? ' rv' : '') . '">' . $plane . '</span><b class="fc2">' . self::up($l['destCode'] ?? '') . '</b><span class="fn">' . self::e(trim((string) ($l['flightCode'] ?? '') . ' ' . (string) ($l['flightNo'] ?? ''))) . '</span>'
                . '<span class="fdp"><span class="fdl">DEPARTURE</span><span class="fdv"><span>' . self::e(self::fd($d1)) . '</span><span class="tm">' . self::e($l['depTime'] ?? '') . '</span></span></span>'
                . '<span class="fdp"><span class="fdl">ARRIVAL</span><span class="fdv"><span>' . self::e(self::fd($d2)) . '</span><span class="tm">' . self::e($l['arrTime'] ?? '') . '</span></span></span></div>';
        }

        if ($legs) {
            $fl = '<div class="fr2 fhd fhf"><span class="hs"></span><span class="hc2">Departure</span><span class="hc2">Arrival</span></div>' . $fl;
        }

        /* hotels: the split stays the Transport team's voucher uses when there are any, else the package's own */
        $hrs = '<div class="fr2 fhd"><span class="hs hs2"></span><span class="hc2">Check-In</span><span class="hc2">Check-Out</span><span class="hn">Nights</span></div><div>';
        $hot = [];

        try {
            $hot = UrTransport::hotels($em, $b);
        } catch (\Throwable $x) {
            $hot = [];
        }

        $hrow = function (string $city, string $name, ?int $a, ?int $z, int $n): string {
            return '<div class="fr2 hr3"><span class="dd"><span class="hc">' . self::e($city) . '</span><span class="hn3">' . self::up($name) . (stripos($name, 'SIMILAR') !== false ? '' : ' / SIMILAR') . '</span></span><span class="fdp"><span class="fdl">CHECK-IN</span><span class="fdv">' . self::e(self::fd($a)) . '</span></span><span class="fdp"><span class="fdl">CHECK-OUT</span><span class="fdv">' . self::e(self::fd($z)) . '</span></span><span class="nts">' . $n . ' nights</span></div>';
        };

        if ($hot) {
            foreach ($hot as $h) {
                $hrs .= $hrow((string) $h['city'], (string) $h['name'], self::add((string) $h['from'], 0), self::add((string) $h['to'], 0), (int) $h['nights']);
            }
        } else {
            $cur = 0;
            $d0 = $legs ? ((string) ($legs[0]['arrDate'] ?? '') ?: (string) ($legs[0]['depDate'] ?? '')) : '';

            foreach ([['Makkah', $gv('makkahHotel'), $mkN], ['Madinah', $gv('madinahHotel'), $mdN], ['Makkah', $gv('makkahHotel2'), $mk2N]] as [$city, $name, $n]) {
                if ($name === '') {
                    continue;
                }

                $a = self::add($d0, $cur);
                $z = self::add($d0, $cur + $n);
                $cur += $n;
                $hrs .= $hrow($city, $name, $a, $z, $n);
            }
        }

        $hrs .= '</div>';

        $name = (string) $b->get('name');
        $ct = strtotime((string) $b->get('createdAt') . ' UTC');
        $cdate = $ct ? (function () use ($ct) { $d = new \DateTime('@' . $ct); $d->setTimezone(new \DateTimeZone('Asia/Karachi')); return $d->format('l') . ' | ' . $d->format('d F Y'); })() : '';
        $wm = '<div class="hk-wm">' . ($logo !== '' ? '<img class="wl" alt="" src="' . $logo . '">' : '') . '<span class="wt ap">APPROVED</span></div>';

        $card = '<div class="hk-rc tvd"><div class="hd"><div class="lg">' . ($logo !== '' ? '<img alt="Nebras" src="' . $logo . '">' : '') . '</div>'
            . '<div class="stamp ok"><b>APPROVED FOR TRAVELLING</b></div>'
            . '<div class="urw"><div class="urn tv"><span>UV #</span><b>' . self::e($name) . '</b></div><div class="urd">' . self::e($cdate) . '</div></div></div>'
            . '<div class="bd" style="position:relative">' . $wm . $info
            . '<div class="fh">Passengers</div><table><tr><th>Sr #</th><th>Passport #</th><th>Passenger Name</th><th>Gender</th><th>Type</th><th>Room</th><th>Bed</th><th>Group No</th></tr>' . $prow . '</table>'
            . '<div class="fh">Flights' . ($fal ? '<span class="fal">' . implode('', $fal) . '</span>' : '') . '</div>' . $fl
            . '<div class="fh">Hotels</div>' . $hrs
            . self::transport($em, $b, $dd)
            . '<div class="fh pki">Package Includes</div><div class="cps"><span>Air tickets</span><span>Umrah visa</span><span>Round trip bus transport</span><span>Accommodation</span><span>Ziyarat</span></div>'
            . self::ih()
            . '<div class="ft">This is a computer-generated document by Nebras Al Fawz.</div></div></div>';

        $qrJs = (string) @file_get_contents(dirname(__DIR__, 5) . '/client/custom/src/hk-qr.js');
        $qrScript = $qrJs === '' ? '' : '<script>(function(){var M;window.define=function(n,d,f){M=f()};' . $qrJs . ';try{var el=document.getElementById("hkqr");if(el&&M)el.innerHTML=M.svg(' . json_encode($qrUrl) . ',112)}catch(e){}})();</script>';

        return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Voucher ' . self::e($name) . '</title>'
            . '<style>html,body{margin:0;padding:0;background:#f5efdd}body{font-family:Arial,Helvetica,sans-serif}.wrap{width:860px;margin:12px auto}.hk-rc{max-width:none!important;margin:0!important}'
            . $css . '@media print{.wrap{width:auto!important;margin:0!important;transform:none!important}body{height:auto!important}}</style></head><body><div class="wrap">' . $card . '</div>' . $qrScript
            . '<script>(function(){var w=document.querySelector(".wrap");function sc(){if(window.matchMedia&&window.matchMedia("print").matches)return;var vw=document.documentElement.clientWidth,s=Math.min(1,(vw-8)/860);w.style.transformOrigin="0 0";if(s<1){w.style.transform="scale("+s+")";w.style.margin="4px";document.body.style.height=(w.offsetHeight*s+16)+"px";document.body.style.overflowX="hidden"}else{w.style.transform="none";w.style.margin="12px auto";document.body.style.height=""}}window.addEventListener("resize",sc);window.addEventListener("load",sc);sc()})();</script></body></html>';
    }
}
