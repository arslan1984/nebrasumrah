<?php

namespace Espo\Custom\Api;

use Espo\Core\Acl;
use Espo\Core\Api\Action;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Api\ResponseComposer;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * GET /HkPkgReport?type=package|daily&from=YYYY-MM-DD&to=YYYY-MM-DD   (HKPR68)
 *  package : PACKAGE SELLING REPORT - every Umrah package departing in the dates, seats sold and left
 *  daily   : DAILY PACKAGE SELLING REPORT - bookings made on each date with the summaries
 * Answers {pdf: base64, filename, rows, pax}. Staff only (not agents).
 */
class HkPkgReport implements Action
{
    private const TZ = 'Asia/Karachi';
    private array $flights = [];

    public function __construct(private EntityManager $em, private User $user, private Acl $acl) {}

    public function process(Request $request): Response
    {
        if ($this->user->isPortal() || !($this->user->isAdmin() || $this->acl->check('CPackage', 'read'))) {
            throw new Forbidden();
        }

        $type = (string) $request->getQueryParam('type') === 'daily' ? 'daily' : 'package';
        $from = (string) $request->getQueryParam('from');
        $to = (string) $request->getQueryParam('to');

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) || $to < $from) {
            throw new BadRequest('Check the dates');
        }

        if ((strtotime($to) - strtotime($from)) / 86400 > 400) {
            throw new BadRequest('Choose a shorter period (up to 400 days)');
        }

        [$html, $rows, $pax] = $type === 'daily' ? $this->daily($from, $to) : $this->packages($from, $to);

        $o = new \Dompdf\Options();
        $o->set('defaultFont', 'Helvetica');
        $o->set('isRemoteEnabled', false);
        $d = new \Dompdf\Dompdf($o);
        $d->loadHtml($html, 'UTF-8');
        $d->setPaper('A4', 'portrait');
        $d->render();
        $c = $d->getCanvas();
        $f = $d->getFontMetrics()->getFont('Helvetica');
        $c->page_text(40, 818, 'NEBRAS UMRAH', $f, 7, [0.04, 0.14, 0.28]);
        $c->page_text(500, 818, 'PAGE {PAGE_NUM} OF {PAGE_COUNT}', $f, 7, [0.04, 0.14, 0.28]);

        $name = ($type === 'daily' ? 'DAILY_PACKAGE_SELLING_REPORT_' : 'PACKAGE_SELLING_REPORT_') . $from . '_TO_' . $to . '.pdf';

        return ResponseComposer::json(['pdf' => base64_encode($d->output()), 'filename' => $name, 'rows' => $rows, 'pax' => $pax]);
    }

    private function up(?string $s): string
    {
        return htmlspecialchars(mb_strtoupper((string) $s), ENT_QUOTES, 'UTF-8');
    }

    private function dm(?string $ymd): string
    {
        $t = $ymd ? strtotime($ymd) : false;

        return $t ? strtoupper(date('d M', $t)) : '';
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
        $t = array_values(array_filter(preg_split('/[\s\-\/>→]+/', strtoupper((string) $route))));

        if (count($t) < 2) { return [$t[0] ?? '', '']; }

        foreach ($t as $i => $x) {
            if (in_array($x, ['JED', 'MED'], true) && $i > 0) { return [implode('-', array_slice($t, 0, $i)), $x]; }
        }

        return [$t[0], $t[1]];
    }

    private function css(string $head): string
    {
        return '<style>@page{margin:34px 36px 40px 36px}body{font-family:Helvetica,sans-serif;color:#0b2447;font-size:8px}h1{text-align:center;font-size:17px;margin:0 0 3px}' .
            '.g{text-align:center;font-style:italic;font-size:8px;margin-bottom:10px}table{width:100%;border-collapse:collapse}th{font-size:7px;text-align:left;padding:4px 4px;' . $head . '}' .
            'td{padding:3px 4px}.c{text-align:center}.r{text-align:right}.b{font-weight:bold}</style>';
    }

    /* ---------- PACKAGE SELLING REPORT ---------- */
    private function packages(string $from, string $to): array
    {
        $repo = $this->em->getRDBRepository('CPackage');
        $rank = [];
        $n = 0;

        foreach ($repo->select(['id'])->order('createdAt')->find() as $p) { $rank[$p->getId()] = ++$n; }

        $pk = $repo->where(['departureDate>=' => $from, 'departureDate<=' => $to])->order('departureDate')->order('createdAt')->find();
        $sold = [];
        $ids = [];

        foreach ($pk as $p) { $ids[] = $p->getId(); }

        if ($ids) {
            foreach ($this->em->getRDBRepository('CPackageBooking')->where(['packageId' => $ids, 'status' => ['On Hold', 'Confirmed']])->find() as $b) {
                $sold[$b->get('packageId')] = ($sold[$b->get('packageId')] ?? 0) + (int) $b->get('seats');
            }
        }

        $body = '';
        $T = 0;
        $S = 0;
        $cnt = 0;

        foreach ($pk as $p) {
            $tot = (int) $p->get('totalSeats');
            $s = (int) ($sold[$p->getId()] ?? 0);
            $pc = $tot > 0 ? (int) round($s * 100 / $tot) : 0;
            $bg = $pc >= 100 ? '#5dbb63' : ($pc >= 50 ? '#b5d98a' : ($pc > 0 ? '#f3e3b0' : '#ffffff'));
            [$sf, $st] = $this->sector($p->get('route'));
            $T += $tot;
            $S += $s;
            $cnt++;
            $body .= '<tr><td style="border:.5px solid #9a8f6d">UP-' . (100000 + ($rank[$p->getId()] ?? 0)) . '</td><td style="border:.5px solid #9a8f6d">' . $this->up($p->get('name')) . '</td>' .
                '<td class="c" style="border:.5px solid #9a8f6d">' . $tot . '</td><td class="c" style="border:.5px solid #9a8f6d">' . ($tot > $s ? $tot - $s : '') . '</td><td class="c" style="border:.5px solid #9a8f6d">' . ($s ?: '') . '</td>' .
                '<td class="c" style="border:.5px solid #9a8f6d">' . $this->dm($p->get('departureDate')) . '</td><td class="c" style="border:.5px solid #9a8f6d">' . $this->up($sf) . '</td><td class="c" style="border:.5px solid #9a8f6d">' . $this->up($st) .
                '</td><td class="c" style="border:.5px solid #9a8f6d;background:' . $bg . '">' . ($s ? $pc . '%' : '') . '</td></tr>';
        }

        if (!$cnt) { $body = '<tr><td colspan="9" class="c" style="padding:18px;border:.5px solid #9a8f6d">NO PACKAGES DEPART IN THESE DATES</td></tr>'; }

        $tp = $T > 0 ? (int) round($S * 100 / $T) : 0;
        $body .= '<tr class="b" style="background:#f6efdc"><td style="border:.5px solid #9a8f6d"></td><td style="border:.5px solid #9a8f6d">TOTAL</td><td class="c" style="border:.5px solid #9a8f6d">' . $T . '</td><td class="c" style="border:.5px solid #9a8f6d">' . ($T - $S) .
            '</td><td class="c" style="border:.5px solid #9a8f6d">' . $S . '</td><td style="border:.5px solid #9a8f6d"></td><td style="border:.5px solid #9a8f6d"></td><td style="border:.5px solid #9a8f6d"></td><td class="c" style="border:.5px solid #9a8f6d">' . $tp . '%</td></tr>';

        $h = '<html><head><meta charset="utf-8">' . $this->css('background:#0b2447;color:#fff;border:.5px solid #9a8f6d') . '</head><body><h1>PACKAGE SELLING REPORT</h1><div class="g">GENERATED: ' . $this->gen() . ' &nbsp;·&nbsp; PACKAGES DEPARTING ' . $this->dm($from) . ' ' . substr($from, 0, 4) . ' TO ' . $this->dm($to) . ' ' . substr($to, 0, 4) . '</div>' .
            '<table><thead><tr><th>PACKAGE CODE</th><th>PACKAGE TITLE</th><th class="c">TOTAL PAX</th><th class="c">AVAILABLE</th><th class="c">SOLD</th><th class="c">TRAVEL DATE</th><th class="c">FROM</th><th class="c">TO</th><th class="c">SOLD %</th></tr></thead><tbody>' . $body . '</tbody></table></body></html>';

        return [$h, $cnt, $S];
    }

    private function gen(): string
    {
        return strtoupper((new \DateTime('now', new \DateTimeZone(self::TZ)))->format('d F Y H:i'));
    }

    /* ---------- DAILY PACKAGE SELLING REPORT ---------- */
    private function daily(string $from, string $to): array
    {
        $tz = new \DateTimeZone(self::TZ);
        $utc = new \DateTimeZone('UTC');
        $a = (new \DateTime($from . ' 00:00:00', $tz))->setTimezone($utc)->format('Y-m-d H:i:s');
        $z = (new \DateTime($to . ' 23:59:59', $tz))->setTimezone($utc)->format('Y-m-d H:i:s');
        $bk = $this->em->getRDBRepository('CPackageBooking')->where(['createdAt>=' => $a, 'createdAt<=' => $z, 'status' => ['On Hold', 'Confirmed']])->order('createdAt', 'DESC')->find();
        $days = [];
        $pkgs = [];

        foreach ($bk as $b) {
            $d = (new \DateTime((string) $b->get('createdAt'), $utc))->setTimezone($tz)->format('Y-m-d');
            $days[$d][] = $b;
        }

        krsort($days);
        $out = '';
        $rows = 0;
        $pax = 0;
        $th = 'background:#e9d8a6;color:#0b2447';

        foreach ($days as $d => $list) {
            $lab = $this->dm($d);
            $hold = 0;
            $conf = 0;
            $sec = [];
            $pkg = [];
            $cus = [];
            $tr = '';

            foreach ($list as $b) {
                $p = $b->get('packageId') ? ($pkgs[$b->get('packageId')] ??= $this->em->getEntityById('CPackage', $b->get('packageId'))) : null;
                $n = (int) $b->get('seats');
                $rows++;
                $pax += $n;
                $isHold = $b->get('status') === 'On Hold';
                if ($isHold) { $hold += $n; } else { $conf += $n; }
                $title = $b->get('packageName') ?: ($p ? $p->get('name') : '');
                $cust = $b->get('agentName') ?: (string) $b->get('agentName');
                [$sf] = $this->sector($p ? $p->get('route') : '');
                $key = trim($this->flightName($p ? $p->get('airlineId') : null) . ' ' . $sf);
                $sec[$key] = ($sec[$key] ?? 0) + $n;
                $pkg[$title] = ($pkg[$title] ?? 0) + $n;
                $cus[$cust] = ($cus[$cust] ?? 0) + $n;
                $tr .= '<tr><td>' . $this->up($b->get('name')) . '</td><td>' . $this->dm($d) . '</td><td>' . $this->up($cust) . '</td><td>' . $this->up($title) . '</td><td class="c">' . ($p ? $this->dm($p->get('departureDate')) : '') .
                    '</td><td class="c">' . $n . '</td><td>' . ($isHold ? 'ON HOLD' : 'CONFIRMED') . '</td></tr>';
            }

            $sum = function (string $t, array $m): string {
                ksort($m);
                $s = '<table style="width:270px;margin:6px 0 0 auto;page-break-inside:avoid"><tr><td colspan="2" class="b" style="background:#e9d8a6;font-size:7px">' . $t . '</td></tr>';
                $tot = 0;

                foreach ($m as $k => $v) { $tot += $v; $s .= '<tr><td>' . $this->up((string) $k) . '</td><td class="r">' . $v . '</td></tr>'; }

                return $s . '<tr class="b"><td style="border-top:.6px solid #0b2447">TOTAL</td><td class="r" style="border-top:.6px solid #0b2447">' . $tot . '</td></tr></table>';
            };

            $out .= '<div style="page-break-inside:auto;margin-bottom:16px"><table><thead><tr><th style="' . $th . '">BOOKING NO</th><th style="' . $th . '">BOOKING DATE</th><th style="' . $th . '">CUSTOMER</th><th style="' . $th . '">PACKAGE TITLE</th><th class="c" style="' . $th . '">TRAVEL DATE</th><th class="c" style="' . $th . '">PAX</th><th style="' . $th . '">STATUS</th></tr></thead><tbody>' . $tr . '</tbody></table>' .
                '<table style="width:270px;margin:6px 0 0 auto;page-break-inside:avoid"><tr class="b"><td>TOTAL PAX FOR ' . $lab . '</td><td class="r">' . ($hold + $conf) . '</td></tr><tr class="b"><td>ON HOLD</td><td class="r">' . $hold . '</td></tr><tr class="b"><td>CONFIRMED</td><td class="r">' . $conf . '</td></tr></table>' .
                $sum('SECTOR SUMMARY OF ' . $lab, $sec) . $sum('PACKAGE SUMMARY OF ' . $lab, $pkg) . $sum('CUSTOMER SUMMARY OF ' . $lab, $cus) . '</div>';
        }

        if (!$days) { $out = '<div style="text-align:center;padding:40px;font-size:10px">NO PACKAGE BOOKINGS IN THESE DATES</div>'; }

        $h = '<html><head><meta charset="utf-8">' . $this->css('') . '</head><body><h1>DAILY PACKAGE SELLING REPORT</h1><div class="g">GENERATED: ' . $this->gen() . ' &nbsp;·&nbsp; BOOKINGS MADE ' . $this->dm($from) . ' ' . substr($from, 0, 4) . ' TO ' . $this->dm($to) . ' ' . substr($to, 0, 4) . '</div>' . $out . '</body></html>';

        return [$h, $rows, $pax];
    }
}
