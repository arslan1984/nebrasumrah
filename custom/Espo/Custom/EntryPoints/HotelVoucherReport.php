<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\ORM\EntityManager;

/**
 * Travel Voucher report: ?entryPoint=hotelVoucherReport&from=..&to=..&by=voucherDate|travelDate&status=..&agent=..&payment=..[&csv=1]
 * Who may open it is set per role ("Travel Voucher Report" in the role's scope list). Profit, paid and balance are shown only to
 * users who can see the accounts (Agent Ledger).
 */
class HotelVoucherReport implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private \Espo\Entities\User $user) {}

    private static function e(mixed $v): string
    {
        return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
    }

    private static function n(float $v): string
    {
        return number_format($v, 0);
    }

    /** "MAKKAH — HOTEL (27-10-26 → 30-10-26, 3 NIGHTS)" lines -> short plain stay plan with hotel names + night totals */
    private static function stay(string $text): string
    {
        $stays = [];
        $mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

        foreach (preg_split('/\r\n|\r|\n/', trim($text)) as $line) {
            if (preg_match('/^\s*([^—–\-(]+?)\s*[—–-]\s*(.*?)\s*\((\d{2})-(\d{2})-\d{2}\s*(?:→|->)\s*(\d{2})-(\d{2})-\d{2}\s*,\s*(\d+)\s*NIGHTS?\)/iu', $line, $m)) {
                $stays[] = ['city' => mb_strtoupper(trim($m[1])), 'hotel' => trim($m[2]), 'from' => (int) $m[3] . ' ' . $mon[max(0, (int) $m[4] - 1)], 'to' => (int) $m[5] . ' ' . $mon[max(0, (int) $m[6] - 1)], 'n' => (int) $m[7]];
            }
        }

        if (!$stays) {
            return '–';
        }

        $parts = [];
        $tot = [];
        $cnt = [];

        foreach ($stays as $st) {
            $parts[] = '<b>' . self::e($st['city']) . '</b> ' . self::e($st['hotel']) . ' ' . self::e($st['from']) . ' &ndash; ' . self::e($st['to']) . ' &middot; ' . $st['n'] . 'N';
            $tot[$st['city']] = ($tot[$st['city']] ?? 0) + $st['n'];
            $cnt[$st['city']] = ($cnt[$st['city']] ?? 0) + 1;
        }

        $sum = [];

        foreach ($tot as $city => $n) {
            $sum[] = self::e(ucfirst(mb_strtolower($city))) . ': ' . $n . ' nights' . ($cnt[$city] > 1 ? ' (' . $cnt[$city] . ' stays)' : '');
        }

        return '<div class="plan">' . implode(' <span class="ar">&rarr;</span> ', $parts) . '</div><div class="psum">' . implode(' &middot; ', $sum) . '</div>';
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('HotelVoucherReport') || !$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $money = $this->acl->checkScope('CAgentLedger', 'read');
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $from = (string) $request->getQueryParam('from');
        $to = (string) $request->getQueryParam('to');
        $from = preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) ? $from : date('Y-m-01', strtotime($today));
        $to = preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) ? $to : $today;

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $by = $request->getQueryParam('by') === 'travelDate' ? 'travelDate' : 'voucherDate';
        $status = (string) $request->getQueryParam('status');
        $agent = trim((string) $request->getQueryParam('agent'));
        $payment = (string) $request->getQueryParam('payment');
        $groupQ = trim((string) $request->getQueryParam('group'));
        $where = [$by . '>=' => $from, $by . '<=' => $to];

        if (in_array($status, ['Draft', 'Pending', 'Approved', 'Cancelled'], true)) {
            $where['status'] = $status;
        }

        if (in_array($payment, ['Unpaid', 'Partially', 'Paid', 'Refund Due'], true)) {
            $where['paymentStatus'] = $payment;
        }

        if ($agent !== '') {
            $where['agentName'] = $agent;
        }

        $agents = [];

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->select(['agentName'])->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CHotelVoucher'))->group('agentName')->find() as $a) {
            if ((string) $a->get('agentName') !== '') {
                $agents[(string) $a->get('agentName')] = true;
            }
        }

        ksort($agents);
        $rows = [];
        $t = ['count' => 0, 'pax' => 0, 'sellPkr' => 0.0, 'sellSar' => 0.0, 'paid' => 0.0, 'bal' => 0.0, 'profit' => 0.0];
        $list = $this->entityManager->getRDBRepository('CHotelVoucher')->where($where)->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CHotelVoucher'))->order($by)->order('serial')->find();

        $ids = [];

        foreach ($list as $v) {
            $ids[] = $v->getId();
        }

        $groups = [];

        if ($ids) {
            foreach ($this->entityManager->getRDBRepository('CMofaEntry')->select(['hotelVoucherId', 'groupNumber', 'groupName'])->where(['hotelVoucherId' => $ids])->find() as $m) {
                $k = (string) $m->get('hotelVoucherId');
                $groups[$k]['no'][(string) $m->get('groupNumber')] = true;
                $groups[$k]['name'][(string) $m->get('groupName')] = true;
            }
        }

        $join = fn (array $a) => implode(', ', array_filter(array_keys($a), fn ($x) => $x !== ''));

        foreach ($list as $v) {
            $cur = (string) ($v->get('sellCurrency') ?: 'PKR');
            $sell = (float) $v->get('totalSelling');
            $f = $cur === 'SAR' ? 75 : 1;
            $cancelled = $v->get('status') === 'Cancelled';

            $gNo = $join($groups[$v->getId()]['no'] ?? []);
            $gName = $join($groups[$v->getId()]['name'] ?? []);

            if ($groupQ !== '' && stripos($gNo . ' ' . $gName, $groupQ) === false) {
                continue;
            }

            $r = [
                'groupNo' => $gNo, 'groupName' => $gName, 'manual' => (string) $v->get('manualNo'), 'nights' => (int) $v->get('totalNights'), 'hotels' => (string) $v->get('hotelsSummary'),
                'no' => (string) $v->get('name'), 'date' => (string) $v->get('voucherDate'), 'travel' => (string) $v->get('travelDate'),
                'agent' => (string) $v->get('agentName'), 'head' => (string) $v->get('familyHead'), 'pax' => (int) $v->get('pax'),
                'package' => (string) $v->get('packageName'), 'status' => (string) $v->get('status'), 'pay' => (string) $v->get('paymentStatus'),
                'cur' => $cur, 'sell' => $sell, 'sellPkr' => $sell * $f,
                'paid' => (float) $v->get('amountPaid') * $f, 'bal' => (float) $v->get('balance') * $f, 'profit' => (float) $v->get('profit') * $f,
                'id' => $v->getId(),
            ];
            $rows[] = $r;

            if (!$cancelled) {
                $t['count']++;
                $t['pax'] += $r['pax'];
                $t['sellPkr'] += $r['sellPkr'];
                $t['paid'] += $r['paid'];
                $t['bal'] += $r['bal'];
                $t['profit'] += $r['profit'];
            }
        }

        $t['sellSar'] = $t['sellPkr'] / 75;

        if ($request->getQueryParam('csv')) {
            $out = fopen('php://temp', 'w+');
            $head = ['Voucher', 'Manual no', 'Group no', 'Group name', 'Date', 'Travel date', 'Nights', 'Agent', 'Family head', 'Pax', 'Hotels', 'Package', 'Status', 'Payment', 'Currency', 'Selling', 'Selling PKR'];

            if ($money) {
                array_push($head, 'Paid PKR', 'Balance PKR', 'Profit PKR');
            }

            fputcsv($out, $head);

            foreach ($rows as $r) {
                $line = [$r['no'], $r['manual'], $r['groupNo'], $r['groupName'], $r['date'], $r['travel'], $r['nights'], $r['agent'], $r['head'], $r['pax'], preg_replace('/\s+/', ' ', $r['hotels']), $r['package'], $r['status'], $r['pay'], $r['cur'], round($r['sell']), round($r['sellPkr'])];

                if ($money) {
                    array_push($line, round($r['paid']), round($r['bal']), round($r['profit']));
                }

                fputcsv($out, $line);
            }

            rewind($out);
            $response->setHeader('Content-Type', 'text/csv; charset=utf-8');
            $response->setHeader('Content-Disposition', 'attachment; filename="hotel-voucher-report-' . $from . '-to-' . $to . '.csv"');
            $response->writeBody("\xEF\xBB\xBF" . stream_get_contents($out));

            return;
        }

        $opt = fn (array $items, string $cur) => implode('', array_map(fn ($k, $l) => '<option value="' . self::e($k) . '"' . ((string) $k === $cur ? ' selected' : '') . '>' . self::e($l) . '</option>', array_keys($items), $items));
        $statusOpts = $opt(['' => 'All statuses', 'Draft' => 'Draft', 'Pending' => 'Pending approval', 'Approved' => 'Approved', 'Cancelled' => 'Cancelled'], $status);
        $payOpts = $opt(['' => 'Any payment', 'Unpaid' => 'Unpaid', 'Partially' => 'Part paid', 'Paid' => 'Paid', 'Refund Due' => 'Refund due'], $payment);
        $agentOpts = $opt(['' => 'All agents'] + array_combine(array_keys($agents), array_keys($agents)), $agent);
        $byOpts = $opt(['voucherDate' => 'Voucher date', 'travelDate' => 'Travel date'], $by);
        $cols = $money ? 19 : 16;
        $body = '';

        foreach ($rows as $r) {
            $cls = $r['status'] === 'Cancelled' ? ' class="x"' : '';
            $td = fn (string $txt, mixed $val, string $cls = '') => '<td' . ($cls !== '' ? ' class="' . $cls . '"' : '') . ' data-v="' . self::e(is_float($val) || is_int($val) ? $val : mb_strtolower((string) $val)) . '">' . $txt . '</td>';
            $body .= '<tr' . $cls . '>' . $td('<a href="#CHotelVoucher/view/' . self::e($r['id']) . '" target="_top"><b>' . self::e($r['no']) . '</b></a>', $r['no'])
                . $td(self::e($r['manual'] ?: '–'), $r['manual']) . $td(self::e($r['groupNo'] ?: '–'), $r['groupNo']) . $td(self::e($r['groupName'] ?: '–'), $r['groupName'])
                . $td(self::e($r['date'] ? date('d F Y', strtotime($r['date'])) : '–'), $r['date'], 'w') . $td(self::e($r['travel'] ? date('d F Y', strtotime($r['travel'])) : '–'), $r['travel'], 'w') . $td($r['nights'] ?: '–', (float) $r['nights'], 'n')
                . $td(self::e($r['agent']), $r['agent']) . $td(self::e($r['head']), $r['head']) . $td((string) $r['pax'], (float) $r['pax'], 'n')
                . $td(self::stay($r['hotels']), preg_replace('/\s+/', ' ', (string) $r['hotels']))
                . $td(self::e($r['package']), $r['package'])
                . $td('<span class="b ' . strtolower($r['status']) . '">' . self::e($r['status']) . '</span>', $r['status']) . $td(self::e($r['pay']), $r['pay'])
                . $td(self::n($r['sell']) . ' <span class="s">' . $r['cur'] . '</span>', (float) $r['sellPkr'], 'r');

            if ($money) {
                $body .= $td(self::n($r['paid']), (float) $r['paid'], 'r') . $td(self::n($r['bal']), (float) $r['bal'], 'r') . $td(self::n($r['profit']), (float) $r['profit'], 'r');
            }

            $body .= '</tr>';
        }

        if ($body === '') {
            $body = '<tr><td colspan="' . $cols . '" class="empty">No vouchers for these filters.</td></tr>';
        }

        $card = fn (string $v, string $l) => '<div class="c"><b>' . $v . '</b><span>' . $l . '</span></div>';
        $cards = $card((string) $t['count'], 'Vouchers') . $card((string) $t['pax'], 'Guests') . $card(self::n($t['sellPkr']) . ' PKR', 'Selling total') . $card(self::n($t['sellSar']) . ' SAR', 'Selling total');

        if ($money) {
            $cards .= $card(self::n($t['paid']) . ' PKR', 'Collected') . $card(self::n($t['bal']) . ' PKR', 'Balance due') . $card(self::n($t['profit']) . ' PKR', 'Profit');
        }

        $th = fn (string $l, string $cls = '') => '<th' . ($cls !== '' ? ' class="' . $cls . '"' : '') . '><span class="h">' . $l . '</span><span class="so"><i class="u" title="Sort A to Z / low to high">&#9650;</i><i class="d" title="Sort Z to A / high to low">&#9660;</i></span></th>';
        $moneyHead = $money ? $th('Paid PKR', 'r') . $th('Balance PKR', 'r') . $th('Profit PKR', 'r') : '';
        $q = http_build_query(['entryPoint' => 'hotelVoucherReport', 'from' => $from, 'to' => $to, 'by' => $by, 'status' => $status, 'agent' => $agent, 'payment' => $payment, 'group' => $groupQ, 'csv' => 1]);

        $html = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Travel Voucher report</title><style>
body{margin:0;font-family:"Segoe UI",Arial,sans-serif;font-size:14px;background:#eef3fa;color:#0d2748}
.wrap{max-width:none;margin:0 auto;padding:22px 28px}
h1{font-size:20px;margin:0 0 14px}
form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}
input,select,button,a.btn{font:inherit;padding:8px 10px;border:1px solid #cfd9e8;border-radius:8px;background:#fff;color:#0d2748}
button,a.btn{background:#0d2748;color:#fff;font-weight:700;cursor:pointer;border:0;text-decoration:none}button.g,a.g{background:#d9b25f;color:#0d2748}
.cards{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px}.c{background:#fff;border-radius:14px;padding:10px 18px;border-top:4px solid #d9b25f;box-shadow:0 6px 22px rgba(8,34,68,.08)}.c b{display:block;font-size:19px}.c span{font-size:11px;font-weight:700;color:#5f7391;text-transform:uppercase;letter-spacing:.06em}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 6px 22px rgba(8,34,68,.08)}
th{background:#f4f7fc;color:#5f7391;font-size:11px;text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:10px 12px;border-bottom:2px solid #dbe4f0;white-space:nowrap}
td{font-size:13px;padding:9px 12px;border-top:1px solid #edf1f7;vertical-align:top}td.n{text-align:center;font-weight:700}td.r,th.r{text-align:right;white-space:nowrap}.s{font-size:11px;color:#5f7391}
a{color:#0a2c55;text-decoration:none}tr.x td{color:#9aa7ba;text-decoration:line-through}.empty{text-align:center;padding:30px;color:#5f7391}
.b{padding:2px 9px;border-radius:99px;font-size:11px;font-weight:700;background:#e8edf5}.b.approved{background:#e3f6ea;color:#1a7f45}.b.pending{background:#fff1da;color:#b9670c}.b.cancelled{background:#fde5e5;color:#c0392b}
th .h{vertical-align:middle}.so{display:inline-flex;flex-direction:column;margin-left:6px;vertical-align:middle;line-height:8px}.so i{font-style:normal;font-size:9px;cursor:pointer;color:#a9b8cf;padding:0 2px}.so i:hover{color:#0d2748}.so i.on{color:#d9a21b}
.tw{overflow-x:auto;border-radius:14px}.tw table{min-width:1500px}.plan{white-space:nowrap;font-size:13px}.ar{color:#8a99b2}.psum{font-size:12px;color:#5f7391;margin-top:2px;white-space:nowrap}.tw td{white-space:nowrap;vertical-align:middle}.tw td:nth-child(4),.tw td:nth-child(8),.tw td:nth-child(9){max-width:210px;overflow:hidden;text-overflow:ellipsis}.tw table{min-width:1700px}th.n{text-align:center}
@media print{form,.nopr{display:none}body{background:#fff}.wrap{padding:0}}
</style></head><body><div class="wrap"><h1>Travel Voucher report &mdash; ' . self::e(date('d M Y', strtotime($from))) . ' to ' . self::e(date('d M Y', strtotime($to))) . '</h1>
<form method="get"><input type="hidden" name="entryPoint" value="hotelVoucherReport"><select name="by">' . $byOpts . '</select><input type="date" name="from" value="' . $from . '"><span>to</span><input type="date" name="to" value="' . $to . '"><select name="status">' . $statusOpts . '</select><select name="payment">' . $payOpts . '</select><select name="agent">' . $agentOpts . '</select><input type="search" name="group" value="' . self::e($groupQ) . '" placeholder="Group no / name" style="width:150px"><button>Show</button><button type="button" class="g" onclick="window.print()">Print</button><a class="btn g" href="?' . self::e($q) . '">Download CSV</a></form>
<div class="cards">' . $cards . '</div>
<div class="tw"><table id="vt"><thead><tr>' . $th('Voucher') . $th('Manual no') . $th('Group no') . $th('Group name') . $th('Date') . $th('Travel') . $th('Nights', 'n') . $th('Agent') . $th('Family head') . $th('Pax', 'n') . $th('Hotels') . $th('Package') . $th('Status') . $th('Payment') . $th('Selling (PKR)', 'r') . $moneyHead . '</tr></thead><tbody>' . $body . '</tbody></table></div>
<script>(function(){var t=document.getElementById("vt");if(!t){return;}var tb=t.tBodies[0];t.tHead.querySelectorAll("th").forEach(function(th,ci){th.querySelectorAll(".so i").forEach(function(a){a.addEventListener("click",function(){var dir=a.className.indexOf("u")===0?1:-1,rows=[].slice.call(tb.rows).filter(function(r){return r.cells.length>ci&&r.cells[ci].hasAttribute("data-v");});rows.sort(function(x,y){var p=x.cells[ci].getAttribute("data-v"),q=y.cells[ci].getAttribute("data-v"),a1=parseFloat(p),b1=parseFloat(q),num=p!==""&&q!==""&&!isNaN(a1)&&!isNaN(b1)&&/^-?[0-9.]+$/.test(p)&&/^-?[0-9.]+$/.test(q);var c=num?a1-b1:(p<q?-1:p>q?1:0);return c*dir;});rows.forEach(function(r){tb.appendChild(r);});t.querySelectorAll(".so i").forEach(function(i){i.classList.remove("on");});a.classList.add("on");});});});})();</script>
<p class="s">Cancelled vouchers are listed but not counted in the totals. SAR is converted at 75 PKR.</p></div></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
