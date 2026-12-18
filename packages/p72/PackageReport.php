<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * ?entryPoint=packageReport&type=package|daily&from=YYYY-MM-DD&to=YYYY-MM-DD[&pdf=1]   (HKPR72)
 * Opens in its own tab (the CRM opens every ?entryPoint= link in a new tab), same look as the other reports.
 *  package : PACKAGE SELLING REPORT       - Umrah packages departing in the dates, seats sold and left
 *  daily   : DAILY PACKAGE SELLING REPORT - bookings made on each date with sector / package / customer totals
 */
class PackageReport implements EntryPoint
{
    private const TZ = 'Asia/Karachi';
    private array $flights = [];
    private array $pkgs = [];

    public function __construct(private EntityManager $em, private User $user, private Acl $acl) {}

    public function run(Request $request, Response $response): void
    {
        $type = (string) $request->getQueryParam('type') === 'daily' ? 'daily' : 'package';
        $tz = new \DateTimeZone(self::TZ);
        $today = new \DateTime('now', $tz);
        $ok = fn ($s) => (bool) preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $s) && strtotime((string) $s) !== false;
        $from = (string) $request->getQueryParam('from');
        $to = (string) $request->getQueryParam('to');

        if (!$ok($from) || !$ok($to)) {
            if ($type === 'daily') {
                $from = (clone $today)->modify('-6 days')->format('Y-m-d');
                $to = $today->format('Y-m-d');
            } else {
                $from = $today->format('Y-m-01');
                $to = $today->format('Y-m-t');
            }
        }

        if ($to < $from) { [$from, $to] = [$to, $from]; }
        if ((strtotime($to) - strtotime($from)) / 86400 > 400) { $to = date('Y-m-d', strtotime($from . ' +400 days')); }

        $pdf = (string) $request->getQueryParam('pdf') === '1';

        try {
            if ($this->user->isPortal() || !($this->user->isAdmin() || $this->acl->check('CPackage', 'read'))) {
                $this->out($response, 'text/html; charset=utf-8', $this->page('Not allowed', '<div class="empty">THIS REPORT IS FOR STAFF ONLY</div>'), 403);

                return;
            }

            $d = $type === 'daily' ? $this->daily($from, $to) : $this->packages($from, $to);

            if ($pdf) {
                $o = new \Dompdf\Options();
                $o->set('defaultFont', 'Helvetica');
                $o->set('isRemoteEnabled', false);
                $p = new \Dompdf\Dompdf($o);
                $p->loadHtml($this->pdfHtml($type, $d, $from, $to), 'UTF-8');
                $p->setPaper('A4', 'portrait');
                $p->render();
                $c = $p->getCanvas();
                $f = $p->getFontMetrics()->getFont('Helvetica');
                $c->page_text(40, 818, 'NEBRAS UMRAH', $f, 7, [0.04, 0.14, 0.28]);
                $c->page_text(500, 818, 'PAGE {PAGE_NUM} OF {PAGE_COUNT}', $f, 7, [0.04, 0.14, 0.28]);
                $name = ($type === 'daily' ? 'DAILY_PACKAGE_SELLING_REPORT_' : 'PACKAGE_SELLING_REPORT_') . $from . '_TO_' . $to . '.pdf';
                $response->setHeader('Content-Disposition', 'inline; filename="' . $name . '"');
                $this->out($response, 'application/pdf', $p->output());

                return;
            }

            $this->out($response, 'text/html; charset=utf-8', $this->screen($type, $d, $from, $to));
        } catch (\Throwable $e) {
            $msg = $this->user->isAdmin() ? ' (' . htmlspecialchars($e->getMessage()) . ' @ ' . basename($e->getFile()) . ':' . $e->getLine() . ')' : '';
            $this->out($response, 'text/html; charset=utf-8', $this->page('Report', '<div class="empty">THE REPORT COULD NOT BE MADE' . $msg . '</div>'), 500);
        }
    }

    private function out(Response $r, string $ct, string $body, int $status = 200): void
    {
        $r->setStatus($status);
        $r->setHeader('Content-Type', $ct);
        $r->setHeader('Cache-Control', 'no-store');
        $r->writeBody($body);
    }

    private function h($s): string { return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8'); }
    private function up($s): string { return $this->h(mb_strtoupper((string) $s)); }

    private function dm(?string $ymd): string
    {
        $t = $ymd ? strtotime($ymd) : false;

        return $t ? strtoupper(date('d M', $t)) : '';
    }

    private function dmy(?string $ymd): string
    {
        $t = $ymd ? strtotime($ymd) : false;

        return $t ? strtoupper(date('d M Y', $t)) : '';
    }

    private function gen(): string
    {
        return strtoupper((new \DateTime('now', new \DateTimeZone(self::TZ)))->format('d F Y H:i'));
    }

    private function flightName(?string $id): string
    {
        if (!$id) { return ''; }

        if (!array_key_exists($id, $this->flights)) {
            $f = $this->em->getEntityById('CFlight', $id);
            $this->flights[$id] = $f ? (string) $f->get('name') : '';
        }

        return $this->flights[$id];
    }

    /** route "PEW-DOH-JED-DOH-PEW" -> [from "PEW-DOH", to "JED"] */
    private function sector(?string $route): array
    {
        $t = array_values(array_filter(preg_split('/[^A-Z0-9]+/', strtoupper((string) $route))));

        if (count($t) < 2) { return [$t[0] ?? '', '']; }

        foreach ($t as $i => $x) {
            if (in_array($x, ['JED', 'MED'], true) && $i > 0) { return [implode('-', array_slice($t, 0, $i)), $x]; }
        }

        return [$t[0], $t[1]];
    }

    /* ---------------- data ---------------- */
    private function packages(string $from, string $to): array
    {
        $repo = $this->em->getRDBRepository('CPackage');
        $all = [];

        foreach ($repo->find() as $p) { $all[] = $p; }

        usort($all, fn ($a, $b) => strcmp((string) $a->get('createdAt'), (string) $b->get('createdAt')));
        $rank = [];

        foreach ($all as $i => $p) { $rank[$p->getId()] = $i + 1; }

        $pk = array_values(array_filter($all, fn ($p) => (string) $p->get('departureDate') >= $from && (string) $p->get('departureDate') <= $to));
        usort($pk, fn ($a, $b) => strcmp((string) $a->get('departureDate') . $a->get('createdAt'), (string) $b->get('departureDate') . $b->get('createdAt')));
        $sold = [];
        $ids = array_map(fn ($p) => $p->getId(), $pk);

        if ($ids) {
            foreach ($this->em->getRDBRepository('CPackageBooking')->where(['packageId' => $ids])->find() as $b) {
                if (in_array($b->get('status'), ['On Hold', 'Confirmed'], true)) {
                    $sold[$b->get('packageId')] = ($sold[$b->get('packageId')] ?? 0) + (int) $b->get('seats');
                }
            }
        }

        $rows = [];
        $T = 0;
        $S = 0;

        foreach ($pk as $p) {
            $tot = (int) $p->get('totalSeats');
            $s = (int) ($sold[$p->getId()] ?? 0);
            [$sf, $st] = $this->sector($p->get('route'));
            $T += $tot;
            $S += $s;
            $rows[] = ['code' => 'UP-' . (100000 + ($rank[$p->getId()] ?? 0)), 'title' => (string) $p->get('name'), 'total' => $tot, 'sold' => $s, 'left' => max(0, $tot - $s),
                'travel' => $this->dm($p->get('departureDate')), 'from' => $sf, 'to' => $st, 'pct' => $tot > 0 ? (int) round($s * 100 / $tot) : 0];
        }

        return ['rows' => $rows, 'total' => $T, 'sold' => $S, 'pct' => $T > 0 ? (int) round($S * 100 / $T) : 0];
    }

    private function daily(string $from, string $to): array
    {
        $tz = new \DateTimeZone(self::TZ);
        $utc = new \DateTimeZone('UTC');
        $a = (new \DateTime($from . ' 00:00:00', $tz))->setTimezone($utc)->format('Y-m-d H:i:s');
        $z = (new \DateTime($to . ' 23:59:59', $tz))->setTimezone($utc)->format('Y-m-d H:i:s');
        $days = [];

        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['createdAt>=' => $a, 'createdAt<=' => $z])->find() as $b) {
            if (!in_array($b->get('status'), ['On Hold', 'Confirmed'], true)) { continue; }

            $d = (new \DateTime((string) $b->get('createdAt'), $utc))->setTimezone($tz);
            $days[$d->format('Y-m-d')][] = [$d->format('H:i:s'), $b];
        }

        krsort($days);
        $out = [];
        $rows = 0;
        $pax = 0;

        foreach ($days as $day => $list) {
            usort($list, fn ($x, $y) => strcmp($y[0], $x[0]));
            $o = ['date' => $day, 'label' => $this->dm($day), 'items' => [], 'hold' => 0, 'conf' => 0, 'sec' => [], 'pkg' => [], 'cus' => []];

            foreach ($list as [$t, $b]) {
                $pid = $b->get('packageId');
                $p = $pid ? ($this->pkgs[$pid] ??= $this->em->getEntityById('CPackage', $pid)) : null;
                $n = (int) $b->get('seats');
                $isHold = $b->get('status') === 'On Hold';
                $title = (string) ($b->get('packageName') ?: ($p ? $p->get('name') : ''));
                $cust = (string) $b->get('agentName');
                [$sf] = $this->sector($p ? $p->get('route') : '');
                $key = trim($this->flightName($p ? $p->get('airlineId') : null) . ' ' . $sf);
                $rows++;
                $pax += $n;
                if ($isHold) { $o['hold'] += $n; } else { $o['conf'] += $n; }
                $o['sec'][$key] = ($o['sec'][$key] ?? 0) + $n;
                $o['pkg'][$title] = ($o['pkg'][$title] ?? 0) + $n;
                $o['cus'][$cust] = ($o['cus'][$cust] ?? 0) + $n;
                $o['items'][] = ['no' => (string) $b->get('name'), 'time' => $t, 'cust' => $cust, 'title' => $title, 'travel' => $p ? $this->dm($p->get('departureDate')) : '', 'pax' => $n, 'status' => $isHold ? 'ON HOLD' : 'CONFIRMED'];
            }

            ksort($o['sec']); ksort($o['pkg']); ksort($o['cus']);
            $out[] = $o;
        }

        return ['days' => $out, 'rows' => $rows, 'pax' => $pax];
    }

    /* ---------------- screen (same look as the other reports) ---------------- */
    private function css(): string
    {
        return "body{margin:0;font-family:\"Segoe UI\",Arial,sans-serif;font-size:14px;background:#eef3fa;color:#0d2748}\n.wrap{max-width:1400px;margin:0 auto;padding:22px}h1{font-size:20px;margin:0 0 14px}h2{font-size:15px;margin:22px 0 8px}\n" .
            "form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}label{display:flex;gap:6px;align-items:center;font-size:12px;color:#5f7391;font-weight:700}\n" .
            "input,select,button,a.btn{font:inherit;padding:8px 10px;border:1px solid #cfd9e8;border-radius:8px;background:#fff;color:#0d2748}\n" .
            "button,a.btn{background:#0d2748;color:#fff;font-weight:700;cursor:pointer;border:0;text-decoration:none}button.g,a.g{background:#d9b25f;color:#0d2748}a.on{outline:2px solid #0d2748}\n" .
            ".cards{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px}.c{background:#fff;border-radius:14px;padding:10px 18px;border-top:4px solid #d9b25f;box-shadow:0 6px 22px rgba(8,34,68,.08)}.c b{display:block;font-size:19px}.c span{font-size:11px;font-weight:700;color:#5f7391;text-transform:uppercase;letter-spacing:.06em}\n" .
            "table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 6px 22px rgba(8,34,68,.08)}\n" .
            "th{background:#f4f7fc;color:#5f7391;font-size:11px;text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:10px 12px;border-bottom:2px solid #dbe4f0;white-space:nowrap}\n" .
            "td{font-size:13px;padding:9px 12px;border-top:1px solid #edf1f7;vertical-align:top}td.r,th.r{text-align:right;white-space:nowrap}td.m,th.m{text-align:center;white-space:nowrap}.empty{text-align:center;padding:30px;color:#5f7391}.s{font-size:11px;color:#5f7391}\n" .
            ".sm{display:flex;flex-wrap:wrap;gap:12px;margin:10px 0 4px}.sm table{width:auto;min-width:300px;flex:1}.tt td{font-weight:700;background:#f4f7fc}\n" .
            "@media print{form,.nopr{display:none}body{background:#fff}.wrap{padding:0}}";
    }

    private function page(string $title, string $body): string
    {
        return '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $this->h($title) . '</title><style>' . $this->css() . '</style></head><body><div class="wrap">' . $body . '</div></body></html>';
    }

    private function screen(string $type, array $d, string $from, string $to): string
    {
        $tz = new \DateTimeZone(self::TZ);
        $t = new \DateTime('now', $tz);
        $ymd = fn (\DateTime $x) => $x->format('Y-m-d');
        $pre = [
            'TODAY' => [$ymd($t), $ymd($t)],
            'LAST 7 DAYS' => [$ymd((clone $t)->modify('-6 days')), $ymd($t)],
            'NEXT 7 DAYS' => [$ymd($t), $ymd((clone $t)->modify('+6 days'))],
            'THIS MONTH' => [$t->format('Y-m-01'), $t->format('Y-m-t')],
        ];
        $base = '?entryPoint=packageReport&type=' . $type;
        $title = $type === 'daily' ? 'Daily Package Selling Report' : 'Package Selling Report';
        $h = '<h1>' . $title . ' — ' . $this->dmy($from) . ' to ' . $this->dmy($to) . '</h1><form method="get"><input type="hidden" name="entryPoint" value="packageReport"><input type="hidden" name="type" value="' . $type . '">';

        foreach ($pre as $k => [$a, $b]) { $h .= '<a class="btn g' . ($a === $from && $b === $to ? ' on' : '') . '" href="' . $base . '&from=' . $a . '&to=' . $b . '">' . $k . '</a>'; }

        $h .= '<label>' . ($type === 'daily' ? 'Booked from' : 'Departing from') . '<input type="date" name="from" value="' . $from . '"></label><label>To<input type="date" name="to" value="' . $to . '"></label><button>Show</button>' .
            '<button type="button" class="g" onclick="window.print()">Print</button><a class="btn g" target="_blank" href="' . $base . '&from=' . $from . '&to=' . $to . '&pdf=1">Download PDF</a></form>';

        if ($type === 'package') {
            $h .= '<div class="cards"><div class="c"><b>' . count($d['rows']) . '</b><span>Packages</span></div><div class="c"><b>' . $d['total'] . '</b><span>Total pax</span></div><div class="c"><b>' . $d['sold'] . '</b><span>Sold</span></div><div class="c"><b>' . ($d['total'] - $d['sold']) . '</b><span>Available</span></div><div class="c"><b>' . $d['pct'] . '%</b><span>Sold</span></div></div>';
            $h .= '<table><tr><th>Package code</th><th>Package title</th><th class="m">Total pax</th><th class="m">Available</th><th class="m">Sold</th><th class="m">Travel date</th><th class="m">From</th><th class="m">To</th><th class="m">Sold %</th></tr>';

            foreach ($d['rows'] as $r) {
                $bg = $r['pct'] >= 100 ? '#5dbb63' : ($r['pct'] >= 50 ? '#b5d98a' : ($r['pct'] > 0 ? '#f3e3b0' : 'transparent'));
                $h .= '<tr><td>' . $this->h($r['code']) . '</td><td>' . $this->up($r['title']) . '</td><td class="m">' . $r['total'] . '</td><td class="m">' . ($r['left'] ?: '') . '</td><td class="m">' . ($r['sold'] ?: '') . '</td><td class="m">' . $r['travel'] . '</td><td class="m">' . $this->up($r['from']) . '</td><td class="m">' . $this->up($r['to']) . '</td><td class="m" style="background:' . $bg . ';font-weight:700">' . ($r['sold'] ? $r['pct'] . '%' : '') . '</td></tr>';
            }

            return $this->page($title, $h . ($d['rows'] ? '' : '<tr><td colspan="9" class="empty">NO PACKAGES DEPART IN THESE DATES</td></tr>') . '</table><p class="s">GENERATED ' . $this->gen() . ' · SOLD = ON HOLD + CONFIRMED PAX</p>');
        }

        $h .= '<div class="cards"><div class="c"><b>' . $d['rows'] . '</b><span>Bookings</span></div><div class="c"><b>' . $d['pax'] . '</b><span>Pax</span></div><div class="c"><b>' . count($d['days']) . '</b><span>Days</span></div></div>';

        if (!$d['days']) { $h .= '<div class="empty">NO PACKAGE BOOKINGS IN THESE DATES</div>'; }

        foreach ($d['days'] as $o) {
            $h .= '<h2>' . $this->dmy($o['date']) . ' — ' . ($o['hold'] + $o['conf']) . ' PAX (ON HOLD ' . $o['hold'] . ' · CONFIRMED ' . $o['conf'] . ')</h2><table><tr><th>Booking no</th><th>Time</th><th>Customer</th><th>Package title</th><th class="m">Travel date</th><th class="m">Pax</th><th>Status</th></tr>';

            foreach ($o['items'] as $i) {
                $h .= '<tr><td>' . $this->up($i['no']) . '</td><td>' . substr($i['time'], 0, 5) . '</td><td>' . $this->up($i['cust']) . '</td><td>' . $this->up($i['title']) . '</td><td class="m">' . $i['travel'] . '</td><td class="m">' . $i['pax'] . '</td><td style="font-weight:700;color:' . ($i['status'] === 'ON HOLD' ? '#b8860b' : '#1a7f37') . '">' . $i['status'] . '</td></tr>';
            }

            $h .= '</table><div class="sm">';

            foreach (['SECTOR' => 'sec', 'PACKAGE' => 'pkg', 'CUSTOMER' => 'cus'] as $lab => $k) {
                $h .= '<table><tr><th>' . $lab . ' SUMMARY OF ' . $o['label'] . '</th><th class="r">Pax</th></tr>';

                foreach ($o[$k] as $n => $v) { $h .= '<tr><td>' . $this->up($n) . '</td><td class="r">' . $v . '</td></tr>'; }

                $h .= '<tr class="tt"><td>TOTAL</td><td class="r">' . array_sum($o[$k]) . '</td></tr></table>';
            }

            $h .= '</div>';
        }

        return $this->page($title, $h . '<p class="s">GENERATED ' . $this->gen() . ' · ON HOLD AND CONFIRMED BOOKINGS ONLY · TIMES IN PAKISTAN TIME</p>');
    }

    /* ---------------- PDF ---------------- */
    private function pdfHtml(string $type, array $d, string $from, string $to): string
    {
        $bd = 'border:.5px solid #9a8f6d;';
        $head = '<html><head><meta charset="utf-8"><style>@page{margin:34px 36px 40px 36px}body{font-family:Helvetica,sans-serif;color:#0b2447;font-size:8px}h1{text-align:center;font-size:17px;margin:0 0 5px}.g{text-align:center;font-style:italic;font-size:8px;margin-bottom:10px}table{width:100%;border-collapse:collapse}th{font-size:7px;text-align:left;padding:4px}td{padding:3px 4px}.c{text-align:center}.r{text-align:right}.b{font-weight:bold}</style></head><body>';
        $sub = $this->gen() . ' &nbsp;·&nbsp; ' . ($type === 'daily' ? 'BOOKINGS MADE ' : 'PACKAGES DEPARTING ') . $this->dmy($from) . ' TO ' . $this->dmy($to);

        if ($type === 'package') {
            $b = '';

            foreach ($d['rows'] as $r) {
                $bg = $r['pct'] >= 100 ? '#5dbb63' : ($r['pct'] >= 50 ? '#b5d98a' : ($r['pct'] > 0 ? '#f3e3b0' : '#ffffff'));
                $b .= '<tr><td style="' . $bd . '">' . $this->h($r['code']) . '</td><td style="' . $bd . '">' . $this->up($r['title']) . '</td><td class="c" style="' . $bd . '">' . $r['total'] . '</td><td class="c" style="' . $bd . '">' . ($r['left'] ?: '') . '</td><td class="c" style="' . $bd . '">' . ($r['sold'] ?: '') . '</td><td class="c" style="' . $bd . '">' . $r['travel'] . '</td><td class="c" style="' . $bd . '">' . $this->up($r['from']) . '</td><td class="c" style="' . $bd . '">' . $this->up($r['to']) . '</td><td class="c" style="' . $bd . 'background:' . $bg . '">' . ($r['sold'] ? $r['pct'] . '%' : '') . '</td></tr>';
            }

            if (!$d['rows']) { $b = '<tr><td colspan="9" class="c" style="padding:18px;' . $bd . '">NO PACKAGES DEPART IN THESE DATES</td></tr>'; }

            $b .= '<tr class="b" style="background:#f6efdc"><td style="' . $bd . '"></td><td style="' . $bd . '">TOTAL</td><td class="c" style="' . $bd . '">' . $d['total'] . '</td><td class="c" style="' . $bd . '">' . ($d['total'] - $d['sold']) . '</td><td class="c" style="' . $bd . '">' . $d['sold'] . '</td><td style="' . $bd . '"></td><td style="' . $bd . '"></td><td style="' . $bd . '"></td><td class="c" style="' . $bd . '">' . $d['pct'] . '%</td></tr>';

            return $head . '<h1>PACKAGE SELLING REPORT</h1><div class="g">GENERATED: ' . $sub . '</div><table><thead><tr style="background:#0b2447;color:#fff"><th style="' . $bd . '">PACKAGE CODE</th><th style="' . $bd . '">PACKAGE TITLE</th><th class="c" style="' . $bd . '">TOTAL PAX</th><th class="c" style="' . $bd . '">AVAILABLE</th><th class="c" style="' . $bd . '">SOLD</th><th class="c" style="' . $bd . '">TRAVEL DATE</th><th class="c" style="' . $bd . '">FROM</th><th class="c" style="' . $bd . '">TO</th><th class="c" style="' . $bd . '">SOLD %</th></tr></thead><tbody>' . $b . '</tbody></table></body></html>';
        }

        $th = 'background:#e9d8a6;color:#0b2447;';
        $out = '';

        foreach ($d['days'] as $o) {
            $tr = '';

            foreach ($o['items'] as $i) {
                $tr .= '<tr><td>' . $this->up($i['no']) . '</td><td>' . $o['label'] . '</td><td>' . $this->up($i['cust']) . '</td><td>' . $this->up($i['title']) . '</td><td class="c">' . $i['travel'] . '</td><td class="c">' . $i['pax'] . '</td><td>' . $i['status'] . '</td></tr>';
            }

            $sum = function (string $t, array $m): string {
                $s = '<table style="width:270px;margin:6px 0 0 auto;page-break-inside:avoid"><tr><td colspan="2" class="b" style="background:#e9d8a6;font-size:7px">' . $t . '</td></tr>';

                foreach ($m as $k => $v) { $s .= '<tr><td>' . $this->up($k) . '</td><td class="r">' . $v . '</td></tr>'; }

                return $s . '<tr class="b"><td style="border-top:.6px solid #0b2447">TOTAL</td><td class="r" style="border-top:.6px solid #0b2447">' . array_sum($m) . '</td></tr></table>';
            };

            $out .= '<div style="margin-bottom:16px"><table><thead><tr><th style="' . $th . '">BOOKING NO</th><th style="' . $th . '">BOOKING DATE</th><th style="' . $th . '">CUSTOMER</th><th style="' . $th . '">PACKAGE TITLE</th><th class="c" style="' . $th . '">TRAVEL DATE</th><th class="c" style="' . $th . '">PAX</th><th style="' . $th . '">STATUS</th></tr></thead><tbody>' . $tr . '</tbody></table>' .
                '<table style="width:270px;margin:6px 0 0 auto;page-break-inside:avoid"><tr class="b"><td>TOTAL PAX FOR ' . $o['label'] . '</td><td class="r">' . ($o['hold'] + $o['conf']) . '</td></tr><tr class="b"><td>ON HOLD</td><td class="r">' . $o['hold'] . '</td></tr><tr class="b"><td>CONFIRMED</td><td class="r">' . $o['conf'] . '</td></tr></table>' .
                $sum('SECTOR SUMMARY OF ' . $o['label'], $o['sec']) . $sum('PACKAGE SUMMARY OF ' . $o['label'], $o['pkg']) . $sum('CUSTOMER SUMMARY OF ' . $o['label'], $o['cus']) . '</div>';
        }

        if (!$d['days']) { $out = '<div style="text-align:center;padding:40px;font-size:10px">NO PACKAGE BOOKINGS IN THESE DATES</div>'; }

        return $head . '<h1>DAILY PACKAGE SELLING REPORT</h1><div class="g">GENERATED: ' . $sub . '</div>' . $out . '</body></html>';
    }
}
