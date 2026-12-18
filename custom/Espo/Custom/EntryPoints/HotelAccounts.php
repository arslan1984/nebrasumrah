<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\ORM\EntityManager;

/**
 * Accounts reports (separate from the CRM screens).
 *   ?entryPoint=hotelAccounts&r=home|receivables|statement|outstanding|collections|profit|rates
 *   &from=YYYY-MM-DD&to=YYYY-MM-DD&agent=<agent id>&cur=PKR|SAR|&by=voucher|agent|month&format=csv
 *
 * Money is shown in the currency it was posted in (PKR and SAR side by side), nothing is converted unless a
 * line says so. Every figure comes from the agent ledger, receipts, vouchers and rate cards.
 */
class HotelAccounts implements EntryPoint
{
    use \Espo\Custom\Classes\HotelKurki\Accounting\BooksReports;
    use \Espo\Custom\Classes\HotelKurki\Accounting\BooksReports2; /* HKAC1 */

    /** @var array<string,string> */
    private array $agentNames = [];
    /** @var array<string,string> */
    private array $voucherNames = [];

    public function __construct(
        private EntityManager $entityManager,
        private Acl $acl,
        private VoucherAccounts $accounts,
        private \Espo\Entities\User $user
    ) {}

    /* ---------------------------------------------------------------- entry */

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CAgentLedger', 'read')) {
            throw new Forbidden('You do not have access to the accounts.');
        }

        $r = (string) ($request->getQueryParam('r') ?: 'home');

        /* a Sub Admin / Agent / Sub Agent sees the agent accounts of his own team only: no profit, rates, suppliers or company books */
        if (\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CHotelVoucher') !== []
            && !in_array($r, ['home', 'receivables', 'statement', 'outstanding', 'collections'], true)) {
            throw new Forbidden('This report is for the office only.');
        }

        $today = date('Y-m-d');
        $from = $this->date((string) $request->getQueryParam('from'), $r === 'home' ? date('Y-m-01') : date('Y-01-01'));
        $to = $this->date((string) $request->getQueryParam('to'), $today);
        $q = [
            'r' => $r, 'from' => $from, 'to' => $to,
            'agent' => (string) $request->getQueryParam('agent'),
            'cur' => in_array($request->getQueryParam('cur'), ['PKR', 'SAR'], true) ? (string) $request->getQueryParam('cur') : '',
            'by' => in_array($request->getQueryParam('by'), ['voucher', 'agent', 'month'], true) ? (string) $request->getQueryParam('by') : 'voucher',
            'method' => (string) $request->getQueryParam('method'),
        ];

        foreach ($this->entityManager->getRDBRepository('CTravelAgent')->select(['id', 'name'])->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CTravelAgent'))->find() as $a) {
            $this->agentNames[$a->getId()] = (string) $a->get('name');
        }

        $report = match ($r) {
            'receivables' => $this->receivables($q),
            'statement' => $this->statement($q),
            'outstanding' => $this->outstanding($q),
            'collections' => $this->collections($q),
            'profit' => $this->profit($q),
            'rates' => $this->rates($q),
            'trial' => $this->trial($q),
            'pnl' => $this->pnl($q),
            'bs' => $this->balanceSheet($q),
            'gl' => $this->generalLedger($q),
            'suppliers' => $this->suppliers($q),
            'services' => $this->services($q),
            'commission' => $this->commission($q),
            'cashbook' => $this->cashbook($q),
            'bankbook' => $this->bankbook($q),
            'daybook' => $this->daybook($q),
            'aging' => $this->aging($q),
            'expenses' => $this->expenses($q),
            'salesum' => $this->salesum($q),
            'hotelsale' => $this->hotelsale($q),
            default => $this->home($q),
        };

        if ($request->getQueryParam('format') === 'csv') {
            $this->csv($report, $response, $r);

            return;
        }

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($this->page($report, $q));
    }

    /* ---------------------------------------------------------------- helpers */

    private function date(string $v, string $default): string
    {
        return preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : $default;
    }

    private function e(mixed $s): string
    {
        return htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
    }

    private function n(float $v, bool $dash = true): string
    {
        $v = round($v, 2);

        return ($dash && abs($v) < 0.005) ? '–' : number_format($v, 2);
    }

    /** balance with Dr (agent owes us) / Cr (we owe the agent or advance) */
    private function bal(float $v): string
    {
        $v = round($v, 2);

        if (abs($v) < 0.005) {
            return '0.00';
        }

        return number_format(abs($v), 2) . ($v > 0 ? ' Dr' : ' Cr');
    }

    private function agentName(?string $id): string
    {
        return $id ? ($this->agentNames[$id] ?? '(deleted agent)') : '';
    }

    private function voucherName(?string $id): string
    {
        if (!$id) {
            return '';
        }

        if (!isset($this->voucherNames[$id])) {
            $v = $this->entityManager->getEntityById('CHotelVoucher', $id);
            $this->voucherNames[$id] = $v ? (string) $v->get('name') : '(deleted)';
        }

        return $this->voucherNames[$id];
    }

    /** @return array<int,\Espo\ORM\Entity> */
    private function ledgerRows(array $where = []): array
    {
        $rows = $this->entityManager->getRDBRepository('CAgentLedger')->where($where)->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CAgentLedger'))->order('entryDate')->order('serial')->find();

        return iterator_to_array($rows, false);
    }

    /**
     * Section: ['title','note','cols'=>[[label,align]],'rows'=>[[...]],'foot'=>[...]|null, 'kpi' optional]
     * Report:  ['title','subtitle','kpi'=>[[label,value,tone]],'sections'=>[...],'orient'=>'landscape|portrait']
     */
    private function section(string $title, array $cols, array $rows, ?array $foot = null, string $note = ''): array
    {
        return ['title' => $title, 'cols' => $cols, 'rows' => $rows, 'foot' => $foot, 'note' => $note];
    }

    /* ---------------------------------------------------------------- aging */

    /**
     * Open invoices of one agent in one currency, oldest paid first (FIFO).
     *
     * @return array{items: array<int,array{date:string,amount:float}>, advance: float}
     */
    private function openItems(array $rows, string $currency): array
    {
        $debits = [];
        $credit = 0.0;

        foreach ($rows as $row) {
            if ($row->get('currency') !== $currency) {
                continue;
            }

            if ((float) $row->get('debit') > 0) {
                $debits[] = ['date' => (string) $row->get('entryDate'), 'amount' => (float) $row->get('debit')];
            }

            $credit += (float) $row->get('credit');
        }

        usort($debits, fn($a, $b) => strcmp($a['date'], $b['date']));
        $open = [];

        foreach ($debits as $d) {
            if ($credit >= $d['amount'] - 0.005) {
                $credit -= $d['amount'];
                continue;
            }

            $d['amount'] -= $credit;
            $credit = 0.0;
            $open[] = $d;
        }

        return ['items' => $open, 'advance' => round($credit, 2)];
    }

    /** @return array{0:float,1:float,2:float,3:float,4:float} not yet due, 1-30, 31-60, 61-90, over 90 (days past the credit period) */
    private function bucket(array $items, int $creditDays): array
    {
        $b = [0.0, 0.0, 0.0, 0.0, 0.0];
        $now = new \DateTime(date('Y-m-d'));

        foreach ($items as $i) {
            $due = (new \DateTime($i['date']))->modify('+' . $creditDays . ' days');
            $late = (int) $now->diff($due)->format('%r%a') * -1; // positive when overdue

            $k = $late <= 0 ? 0 : ($late <= 30 ? 1 : ($late <= 60 ? 2 : ($late <= 90 ? 3 : 4)));
            $b[$k] += $i['amount'];
        }

        return $b;
    }

    /* ---------------------------------------------------------------- reports */

    private function receivables(array $q): array
    {
        $cur = $q['cur'] ?: 'PKR';
        $byAgent = [];

        foreach ($this->ledgerRows(['entryDate<=' => $q['to']]) as $row) {
            $byAgent[(string) $row->get('agentId')][] = $row;
        }

        $rows = [];
        $tot = array_fill(0, 10, 0.0);

        foreach ($byAgent as $agentId => $lines) {
            $agent = $this->entityManager->getEntityById('CTravelAgent', $agentId);
            $days = $agent ? (int) ($agent->get('creditDays') ?? 30) : 30;

            $inv = $rec = $other = $open = 0.0;

            foreach ($lines as $l) {
                if ($l->get('currency') !== $cur) {
                    continue;
                }

                $d = (float) $l->get('debit');
                $c = (float) $l->get('credit');
                $t = (string) $l->get('entryType');

                if ($t === 'Opening Balance') {
                    $open += $d - $c;
                } elseif ($t === 'Invoice') {
                    $inv += $d;
                } elseif ($t === 'Receipt' || $t === 'Receipt Reversal') {
                    $rec += $c - $d;
                } else {
                    $other += $d - $c; // credit notes (negative), refunds, adjustments
                }
            }

            $balance = $open + $inv - $rec + $other;

            if (abs($balance) < 0.005 && abs($inv) < 0.005 && abs($rec) < 0.005) {
                continue;
            }

            $o = $this->openItems($lines, $cur);
            $b = $this->bucket($o['items'], $days);
            $limit = $agent ? (float) $agent->get('creditLimit') : 0.0;

            $rows[] = [$this->e($this->agentName($agentId)), $days . ' d', $limit > 0 ? $this->n($limit) : '–', $this->n($open), $this->n($inv), $this->n($rec), $this->n($other), $this->n($balance, false), $this->n($b[0]), $this->n($b[1]), $this->n($b[2]), $this->n($b[3]), $this->n($b[4]), $limit > 0 && $balance > $limit ? '<span class="tag bad">Over limit</span>' : ''];
            $tot[0] += $open; $tot[1] += $inv; $tot[2] += $rec; $tot[3] += $other; $tot[4] += $balance;
            foreach ($b as $i => $v) { $tot[5 + $i] = ($tot[5 + $i] ?? 0.0) + $v; }
            $rows[count($rows) - 1]['sort'] = $balance;
        }

        usort($rows, fn($a, $b) => $b['sort'] <=> $a['sort']);

        foreach ($rows as &$r) {
            unset($r['sort']);
        }

        $foot = ['Total ' . $cur, '', '', $this->n($tot[0]), $this->n($tot[1]), $this->n($tot[2]), $this->n($tot[3]), $this->n($tot[4], false), $this->n($tot[5]), $this->n($tot[6]), $this->n($tot[7]), $this->n($tot[8]), $this->n($tot[9]), ''];

        return [
            'title' => 'Receivables & Ageing', 'subtitle' => 'Balance of every agent up to ' . $q['to'] . ' — currency ' . $cur,
            'orient' => 'landscape',
            'kpi' => [['Total receivable ' . $cur, $this->n(max(0, $tot[4]), false), 'warn'], ['Overdue (past credit days)', $this->n($tot[6] + $tot[7] + $tot[8] + $tot[9]), 'bad'], ['Received (all time to date)', $this->n($tot[2]), 'good'], ['Invoiced', $this->n($tot[1]), '']],
            'sections' => [$this->section('Agent balances (' . $cur . ')', [['Agent', 'l'], ['Credit period', 'c'], ['Credit limit', 'r'], ['Opening', 'r'], ['Invoiced', 'r'], ['Received', 'r'], ['Credit notes / refunds', 'r'], ['Balance', 'r'], ['Not yet due', 'r'], ['1–30 days', 'r'], ['31–60 days', 'r'], ['61–90 days', 'r'], ['Over 90', 'r'], ['', 'l']], $rows, $foot,
                'Ageing counts days past the agent\'s credit period. Receipts are applied to the oldest invoice first. Dr = the agent owes us, Cr = advance held on account.')],
            'raw' => true,
        ];
    }

    private function statement(array $q): array
    {
        $agents = [];

        foreach ($this->agentNames as $id => $name) {
            $agents[$id] = $name;
        }

        asort($agents);

        $report = ['title' => 'Agent Statement of Account', 'subtitle' => '', 'orient' => 'portrait', 'kpi' => [], 'sections' => [], 'picker' => $agents];

        if ($q['agent'] === '' || !isset($agents[$q['agent']])) {
            $report['subtitle'] = 'Choose an agent above.';

            return $report;
        }

        $agent = $this->entityManager->getEntityById('CTravelAgent', $q['agent']);
        $all = $this->ledgerRows(['agentId' => $q['agent']]);
        $report['subtitle'] = $this->agentName($q['agent']) . ' — ' . $q['from'] . ' to ' . $q['to'];

        $sections = [];
        $kpi = [];

        foreach (['PKR', 'SAR'] as $cur) {
            if ($q['cur'] && $q['cur'] !== $cur) {
                continue;
            }

            $opening = 0.0;
            $rows = [];
            $dr = $cr = 0.0;
            $running = 0.0;

            foreach ($all as $l) {
                if ($l->get('currency') !== $cur) {
                    continue;
                }

                $date = (string) $l->get('entryDate');
                $d = (float) $l->get('debit');
                $c = (float) $l->get('credit');

                if ($date < $q['from']) {
                    $opening += $d - $c;
                    continue;
                }

                if ($date > $q['to']) {
                    continue;
                }

                if (!$rows) {
                    $running = $opening;
                    $rows[] = ['', '', '', '<em>Balance brought forward</em>', '', '', $this->bal($opening)];
                }

                $running += $d - $c;
                $dr += $d;
                $cr += $c;
                $rows[] = [$this->e($date), $this->e($l->get('name')), '<span class="tag">' . $this->e($l->get('entryType')) . '</span>', $this->e($l->get('narration')), $this->n($d), $this->n($c), $this->bal($running)];
            }

            if (!$rows && abs($opening) < 0.005) {
                continue;
            }

            if (!$rows) {
                $running = $opening;
                $rows[] = ['', '', '', '<em>Balance brought forward — no movement in this period</em>', '', '', $this->bal($opening)];
            }

            $closing = $opening + $dr - $cr;
            $sections[] = $this->section('Account in ' . $cur, [['Date', 'l'], ['Entry', 'l'], ['Type', 'l'], ['Narration', 'l'], ['Debit', 'r'], ['Credit', 'r'], ['Balance', 'r']], $rows, ['', '', '', 'Closing balance ' . $cur, $this->n($dr), $this->n($cr), $this->bal($closing)]);
            $kpi[] = [$cur . ' closing balance', $this->bal($closing), $closing > 0.005 ? 'warn' : 'good'];

            $o = $this->openItems($all, $cur);

            if ($o['items'] || $o['advance'] > 0) {
                $b = $this->bucket($o['items'], (int) ($agent ? ($agent->get('creditDays') ?? 30) : 30));
                $sections[] = $this->section('Ageing of unpaid invoices (' . $cur . ', today)', [['Not yet due', 'r'], ['1–30 days', 'r'], ['31–60 days', 'r'], ['61–90 days', 'r'], ['Over 90', 'r'], ['Advance on account', 'r']], [[$this->n($b[0]), $this->n($b[1]), $this->n($b[2]), $this->n($b[3]), $this->n($b[4]), $this->n($o['advance'])]]);
            }
        }

        $report['kpi'] = $kpi;
        $report['sections'] = $sections ?: [$this->section('No ledger entries', [['Message', 'l']], [['This agent has no postings yet.']])];

        return $report;
    }

    private function outstanding(array $q): array
    {
        $rows = [];
        $tot = [];
        $today = new \DateTime(date('Y-m-d'));

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where(['status' => 'Approved'])->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CHotelVoucher'))->order('voucherDate')->find() as $v) {
            $sell = (string) ($v->get('sellCurrency') ?: 'PKR');
            $total = (float) $v->get('totalSelling');
            $paid = (float) $v->get('amountPaid');
            $bal = round($total - $paid, 2);

            if ($bal < 0.005 || ($q['cur'] && $q['cur'] !== $sell)) {
                continue;
            }

            $date = (string) $v->get('voucherDate');
            $age = $date ? (int) $today->diff(new \DateTime($date))->format('%a') : 0;
            $tot[$sell] = ($tot[$sell] ?? [0.0, 0.0, 0.0]);
            $tot[$sell][0] += $total; $tot[$sell][1] += $paid; $tot[$sell][2] += $bal;
            $rows[] = [$this->e($v->get('name')), $this->e($date), $this->e($v->get('agentName') ?: self::DIRECT), $this->e($v->get('familyHead')), $this->e($v->get('travelDate')), $sell, $this->n($total), $this->n($paid), $this->n($bal, false), (string) $age . ' d', '<span class="tag ' . ($paid > 0 ? 'warn' : 'bad') . '">' . ($paid > 0 ? 'Partly paid' : 'Unpaid') . '</span>'];
        }

        $foot = null;
        $kpi = [];

        foreach ($tot as $c => $t) {
            $kpi[] = ['Outstanding ' . $c, $this->n($t[2], false), 'warn'];
        }

        return [
            'title' => 'Outstanding Vouchers', 'subtitle' => 'Approved vouchers with a balance still to collect', 'orient' => 'landscape', 'kpi' => $kpi,
            'sections' => [$this->section('Vouchers to collect', [['Voucher', 'l'], ['Date', 'l'], ['Agent', 'l'], ['Family head', 'l'], ['Travel', 'l'], ['Cur', 'c'], ['Total', 'r'], ['Paid', 'r'], ['Balance', 'r'], ['Age', 'r'], ['Status', 'l']], $rows, $foot)],
        ];
    }

    private const DIRECT = 'Direct Customers';

    private function collections(array $q): array
    {
        $where = ['paymentDate>=' => $q['from'], 'paymentDate<=' => $q['to'], 'status' => 'Posted'];

        if ($q['agent'] !== '') {
            $where['agentId'] = $q['agent'];
        }

        if ($q['cur']) {
            $where['currency'] = $q['cur'];
        }

        if ($q['method'] !== '') {
            $where['method'] = $q['method'];
        }

        $rows = [];
        $byMethod = [];
        $tot = [];

        foreach ($this->entityManager->getRDBRepository('CPayment')->where($where)->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CPayment'))->order('paymentDate')->order('serial')->find() as $p) {
            $cur = (string) $p->get('currency');
            $sign = $p->get('paymentType') === 'Refund' ? -1 : 1;
            $amt = (float) $p->get('amount') * $sign;
            $tot[$cur] = ($tot[$cur] ?? 0.0) + $amt;
            $byMethod[$p->get('method') . '|' . $cur] = ($byMethod[$p->get('method') . '|' . $cur] ?? 0.0) + $amt;
            $rows[] = [$this->e($p->get('paymentDate')), $this->e($p->get('name')), $this->e($this->agentName((string) $p->get('agentId'))), $this->e($this->voucherName((string) $p->get('voucherId')) ?: 'On account'), $this->e($p->get('method')), $this->e($p->get('reference')), $cur, $sign < 0 ? '<span class="tag warn">Refund</span>' : '', $this->n($amt, false)];
        }

        $kpi = [];

        foreach ($tot as $c => $v) {
            $kpi[] = ['Net received ' . $c, $this->n($v, false), 'good'];
        }

        $mrows = [];
        ksort($byMethod);

        foreach ($byMethod as $k => $v) {
            [$m, $c] = explode('|', $k);
            $mrows[] = [$this->e($m), $c, $this->n($v, false)];
        }

        return [
            'title' => 'Collections Register', 'subtitle' => 'Receipts and refunds from ' . $q['from'] . ' to ' . $q['to'], 'orient' => 'landscape', 'kpi' => $kpi,
            'sections' => [
                $this->section('Receipts', [['Date', 'l'], ['Receipt', 'l'], ['Agent', 'l'], ['Voucher', 'l'], ['Method', 'l'], ['Reference', 'l'], ['Cur', 'c'], ['', 'l'], ['Amount', 'r']], $rows),
                $this->section('Summary by method', [['Method', 'l'], ['Cur', 'c'], ['Net amount', 'r']], $mrows),
            ],
        ];
    }

    private function profit(array $q): array
    {
        if (!$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $by = $q['by'];
        $where = ['status' => 'Approved', 'voucherDate>=' => $q['from'], 'voucherDate<=' => $q['to']];

        if ($q['agent'] !== '') {
            $where['agentName'] = $this->agentName($q['agent']);
        }

        $rows = [];
        $groups = [];
        $tot = [];

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where($where)->order('voucherDate')->find() as $v) {
            $sell = (string) ($v->get('sellCurrency') ?: 'PKR');
            $buy = (string) ($v->get('buyCurrency') ?: 'SAR');

            if ($q['cur'] && $q['cur'] !== $sell) {
                continue;
            }

            $selling = (float) $v->get('totalSelling');
            $buying = (float) $v->get('totalBuying');
            $buyInSell = $this->accounts->convert($buying, $buy, $sell);
            $profit = $selling - $buyInSell;
            $margin = $selling > 0 ? $profit / $selling * 100 : 0;
            $agent = (string) ($v->get('agentName') ?: self::DIRECT);
            $month = substr((string) $v->get('voucherDate'), 0, 7);
            $key = $by === 'agent' ? $agent : ($by === 'month' ? $month : '');

            $tot[$sell] = $tot[$sell] ?? [0.0, 0.0, 0.0];
            $tot[$sell][0] += $selling; $tot[$sell][1] += $buyInSell; $tot[$sell][2] += $profit;

            if ($by === 'voucher') {
                $rows[] = [$this->e($v->get('name')), $this->e($v->get('voucherDate')), $this->e($agent), $this->e($v->get('familyHead')), (string) (int) $v->get('totalNights'), $sell, $this->n($selling), $this->n($buying, false) . ' ' . $buy, $this->n($buyInSell), $this->n($profit, false), number_format($margin, 1) . '%'];
            } else {
                $g = &$groups[$key . '|' . $sell];
                $g = $g ?? [$key, $sell, 0, 0.0, 0.0, 0.0];
                $g[2]++; $g[3] += $selling; $g[4] += $buyInSell; $g[5] += $profit;
                unset($g);
            }
        }

        ksort($groups);

        if ($by !== 'voucher') {
            foreach ($groups as $g) {
                $rows[] = [$this->e($g[0]), $g[1], (string) $g[2], $this->n($g[3]), $this->n($g[4]), $this->n($g[5], false), $g[3] > 0 ? number_format($g[5] / $g[3] * 100, 1) . '%' : '–'];
            }
        }

        $kpi = [];

        foreach ($tot as $c => $t) {
            $kpi[] = ['Selling ' . $c, $this->n($t[0]), ''];
            $kpi[] = ['Cost (in ' . $c . ')', $this->n($t[1]), ''];
            $kpi[] = ['Gross profit ' . $c, $this->n($t[2], false), $t[2] >= 0 ? 'good' : 'bad'];
        }

        $cols = $by === 'voucher'
            ? [['Voucher', 'l'], ['Date', 'l'], ['Agent', 'l'], ['Family head', 'l'], ['Nights', 'r'], ['Cur', 'c'], ['Selling', 'r'], ['Buying', 'r'], ['Cost in sell cur.', 'r'], ['Profit', 'r'], ['Margin', 'r']]
            : [[$by === 'agent' ? 'Agent' : 'Month', 'l'], ['Cur', 'c'], ['Vouchers', 'r'], ['Selling', 'r'], ['Cost in sell cur.', 'r'], ['Profit', 'r'], ['Margin', 'r']];

        return [
            'title' => 'Profit Report', 'subtitle' => 'Approved vouchers dated ' . $q['from'] . ' to ' . $q['to'] . ' — profit = selling less buying cost converted at the CRM currency rates', 'orient' => 'landscape', 'kpi' => $kpi,
            'sections' => [$this->section('Profit by ' . $by, $cols, $rows)], 'by' => true,
        ];
    }

    private function rates(array $q): array
    {
        if (!$this->acl->checkScope('CRateCard', 'read')) {
            throw new Forbidden();
        }

        $hotels = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->select(['id', 'name'])->find() as $h) {
            $hotels[$h->getId()] = (string) $h->get('name');
        }

        $uses = [];

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->select(['id', 'rateCardId', 'costCardId', 'voucherId'])->find() as $s) {
            foreach (['rateCardId', 'costCardId'] as $f) {
                if ($s->get($f)) {
                    $uses[(string) $s->get($f)][(string) $s->get('voucherId')] = true;
                }
            }
        }

        $cards = iterator_to_array($this->entityManager->getRDBRepository('CRateCard')->find(), false);
        usort($cards, fn($a, $b) => [$hotels[$a->get('hotelId')] ?? '', $a->get('kind'), $a->get('basis'), $b->get('effectiveFrom')] <=> [$hotels[$b->get('hotelId')] ?? '', $b->get('kind'), $b->get('basis'), $a->get('effectiveFrom')]);

        $today = date('Y-m-d');
        $rows = [];

        foreach ($cards as $c) {
            $live = (string) $c->get('effectiveFrom') <= $today && (string) $c->get('effectiveTo') >= $today;
            $state = $live ? '<span class="tag good">Valid today</span>' : ((string) $c->get('effectiveFrom') > $today ? '<span class="tag warn">Upcoming</span>' : '<span class="tag">Ended</span>');
            $log = trim((string) strtok((string) $c->get('changeLog'), "\n"));
            $cust = $c->get('customerId') ? $this->agentName((string) $c->get('customerId')) : (string) $c->get('customerType');

            $rows[] = array_merge([
                $this->e($hotels[$c->get('hotelId')] ?? ''), ($c->get('kind') === 'Cost' ? 'Cost' : 'Rate') . ' ' . ($c->get('basis') === 'Room Basis' ? 'RB' : 'PP'),
                $this->e($c->get('packageName') ?: 'Any'), $this->e($cust), $this->e($c->get('effectiveFrom')), $this->e($c->get('effectiveTo')), $this->e($c->get('currency')),
            ], array_map(fn($f) => $this->n((float) $c->get($f)), ['sharingRate', 'doubleRate', 'tripleRate', 'quadRate', 'quintRate', 'sixRate', 'separateRate']), [
                (string) count($uses[$c->getId()] ?? []), $state, $this->e($log),
            ]);
        }

        $missing = [];

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['rateSelling' => [0, null]])->find() as $s) {
            $v = $s->get('voucherId') ? $this->entityManager->getEntityById('CHotelVoucher', (string) $s->get('voucherId')) : null;

            if ($v && $v->get('status') !== 'Cancelled') {
                $missing[] = [$this->e($v->get('name')), $this->e($v->get('agentName')), $this->e($s->get('name')), $this->e($s->get('roomType')), $this->e(substr((string) $s->get('checkIn'), 0, 10) . ' → ' . substr((string) $s->get('checkOut'), 0, 10)), '<span class="tag bad">No rate</span>'];
            }
        }

        return [
            'title' => 'Hotel Rate Sheets', 'subtitle' => 'Rates by period, customer type and room type — a voucher keeps the rate it was created with', 'orient' => 'landscape', 'kpi' => [],
            'sections' => [
                $this->section('Rate rows (per person for PP, per room for RB)', [['Hotel', 'l'], ['Type', 'l'], ['Package', 'l'], ['Customer', 'l'], ['Effective', 'l'], ['Cease', 'l'], ['Cur', 'c'], ['Sharing', 'r'], ['Double', 'r'], ['Triple', 'r'], ['Quad', 'r'], ['Quint', 'r'], ['Six', 'r'], ['Separate', 'r'], ['Vouchers', 'r'], ['State', 'l'], ['Last change', 'l']], $rows, null, 'Changing a rate row affects only vouchers created afterwards. The full from → to history is on each rate row.'),
                $this->section('Voucher hotel lines without a selling rate', [['Voucher', 'l'], ['Agent', 'l'], ['Hotel', 'l'], ['Room type', 'l'], ['Stay', 'l'], ['', 'l']], $missing, null, 'Add a rate row covering these dates, or type the rate on the voucher.'),
            ],
        ];
    }

    private function home(array $q): array
    {
        $month = $q['from'];
        $inv = [];
        $rec = [];
        $debtors = [];

        foreach ($this->ledgerRows() as $l) {
            $cur = (string) $l->get('currency');
            $date = (string) $l->get('entryDate');
            $aid = (string) $l->get('agentId');
            $debtors[$aid][$cur] = ($debtors[$aid][$cur] ?? 0.0) + (float) $l->get('debit') - (float) $l->get('credit');

            if ($date >= $month && $date <= $q['to']) {
                if ($l->get('entryType') === 'Invoice' || $l->get('entryType') === 'Credit Note') {
                    $inv[$cur] = ($inv[$cur] ?? 0.0) + (float) $l->get('debit') - (float) $l->get('credit');
                } elseif (in_array($l->get('entryType'), ['Receipt', 'Receipt Reversal', 'Refund'], true)) {
                    $rec[$cur] = ($rec[$cur] ?? 0.0) + (float) $l->get('credit') - (float) $l->get('debit');
                }
            }
        }

        $recv = ['PKR' => 0.0, 'SAR' => 0.0];
        $adv = ['PKR' => 0.0, 'SAR' => 0.0];

        foreach ($debtors as $byCur) {
            foreach ($byCur as $c => $v) {
                if ($v > 0) { $recv[$c] += $v; } else { $adv[$c] += -$v; }
            }
        }

        $top = [];

        foreach ($debtors as $aid => $byCur) {
            $top[] = [$aid, $byCur['PKR'] ?? 0.0, $byCur['SAR'] ?? 0.0];
        }

        usort($top, fn($a, $b) => max($b[1], $b[2]) <=> max($a[1], $a[2]));
        $rows = [];

        foreach (array_slice($top, 0, 10) as $t) {
            if (abs($t[1]) < 0.005 && abs($t[2]) < 0.005) { continue; }
            $rows[] = ['<a href="?entryPoint=hotelAccounts&r=statement&agent=' . $this->e($t[0]) . '">' . $this->e($this->agentName($t[0])) . '</a>', $this->bal($t[1]), $this->bal($t[2])];
        }

        $kpi = [
            ['Receivable PKR', $this->n($recv['PKR'], false), 'warn'], ['Receivable SAR', $this->n($recv['SAR'], false), 'warn'],
            ['Invoiced this period PKR', $this->n($inv['PKR'] ?? 0), ''], ['Invoiced this period SAR', $this->n($inv['SAR'] ?? 0), ''],
            ['Received this period PKR', $this->n($rec['PKR'] ?? 0), 'good'], ['Received this period SAR', $this->n($rec['SAR'] ?? 0), 'good'],
            ['Advances held PKR', $this->n($adv['PKR']), ''], ['Advances held SAR', $this->n($adv['SAR']), ''],
        ];

        $last = [];

        foreach ($this->entityManager->getRDBRepository('CPayment')->where(['status' => 'Posted'])->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CPayment'))->order('paymentDate', 'DESC')->order('serial', 'DESC')->limit(0, 10)->find() as $p) {
            $last[] = [$this->e($p->get('paymentDate')), $this->e($p->get('name')), $this->e($this->agentName((string) $p->get('agentId'))), $this->e($p->get('method')), $p->get('currency'), $this->n((float) $p->get('amount') * ($p->get('paymentType') === 'Refund' ? -1 : 1), false)];
        }

        return [
            'title' => 'Accounts Overview', 'subtitle' => 'Period ' . $q['from'] . ' to ' . $q['to'], 'orient' => 'landscape', 'kpi' => $kpi,
            'sections' => [
                $this->section('Largest balances (Dr = agent owes us)', [['Agent', 'l'], ['PKR', 'r'], ['SAR', 'r']], $rows),
                $this->section('Latest receipts', [['Date', 'l'], ['Receipt', 'l'], ['Agent', 'l'], ['Method', 'l'], ['Cur', 'c'], ['Amount', 'r']], $last),
            ],
        ];
    }

    /* ---------------------------------------------------------------- output */

    private function csv(array $report, Response $response, string $name): void
    {
        $out = fopen('php://temp', 'r+');
        fwrite($out, "\xEF\xBB\xBF");

        foreach ($report['sections'] as $s) {
            fputcsv($out, [$report['title'] . ' — ' . $s['title']]);
            fputcsv($out, array_map(fn($c) => $c[0], $s['cols']));

            foreach ($s['rows'] as $row) {
                fputcsv($out, array_map(fn($c) => trim(html_entity_decode(strip_tags((string) $c), ENT_QUOTES, 'UTF-8')), array_values($row)));
            }

            if ($s['foot']) {
                fputcsv($out, array_map(fn($c) => trim(strip_tags((string) $c)), $s['foot']));
            }

            fputcsv($out, []);
        }

        rewind($out);
        $response->setHeader('Content-Type', 'text/csv; charset=utf-8');
        $response->setHeader('Content-Disposition', 'attachment; filename="' . $name . '-' . date('Ymd') . '.csv"');
        $response->writeBody((string) stream_get_contents($out));
    }

    private function page(array $r, array $q): string
    {
        $self = '?entryPoint=hotelAccounts';
        $keep = fn(array $over = []) => $self . '&' . http_build_query(array_filter(array_merge($q, $over), fn($v) => $v !== ''));

        $tabs = ['home' => 'Overview', 'receivables' => 'Receivables', 'statement' => 'Agent Statement', 'outstanding' => 'Outstanding Vouchers', 'collections' => 'Collections', 'profit' => 'Profit', 'rates' => 'Hotel Rates', 'trial' => 'Trial Balance', 'pnl' => 'Profit & Loss', 'bs' => 'Balance Sheet', 'gl' => 'General Ledger', 'suppliers' => 'Suppliers', 'services' => 'Service Charges', 'commission' => 'Commission', 'cashbook' => 'Cash Book', 'bankbook' => 'Bank Book', 'daybook' => 'Day Book', 'aging' => 'Payables Aging', 'expenses' => 'Daily Expenses', 'salesum' => 'Sale Summary', 'hotelsale' => 'Hotel Sale & Payable'];
        $nav = '';

        foreach ($tabs as $k => $label) {
            $nav .= '<a class="' . ($q['r'] === $k ? 'on' : '') . '" href="' . $this->e($keep(['r' => $k, 'format' => ''])) . '">' . $label . '</a>';
        }

        $month = date('Y-m-01');
        $ranges = [
            'This month' => [$month, date('Y-m-d')],
            'Last month' => [date('Y-m-01', strtotime('first day of last month')), date('Y-m-t', strtotime('first day of last month'))],
            'This year' => [date('Y-01-01'), date('Y-m-d')],
            'All time' => ['2000-01-01', date('Y-m-d')],
        ];

        $quick = '';

        foreach ($ranges as $label => [$a, $b]) {
            $quick .= '<a href="' . $this->e($keep(['from' => $a, 'to' => $b])) . '">' . $label . '</a>';
        }

        $agentSelect = '<select name="agent"><option value="">All agents</option>';
        $names = $this->agentNames;
        asort($names);

        foreach ($names as $id => $n) {
            $agentSelect .= '<option value="' . $this->e($id) . '"' . ($q['agent'] === $id ? ' selected' : '') . '>' . $this->e($n) . '</option>';
        }

        $agentSelect .= '</select>';
        $showAgent = in_array($q['r'], ['statement', 'collections', 'profit'], true);
        $showDates = !in_array($q['r'], ['rates', 'outstanding', 'receivables'], true) || $q['r'] === 'receivables';
        $showCur = in_array($q['r'], ['receivables', 'statement', 'outstanding', 'collections', 'profit', 'cashbook', 'bankbook', 'daybook', 'aging', 'expenses', 'salesum', 'hotelsale'], true);

        $form = '<form class="filters" method="get" action="?"><input type="hidden" name="entryPoint" value="hotelAccounts"><input type="hidden" name="r" value="' . $this->e($q['r']) . '">'
            . ($showDates ? ($q['r'] === 'receivables' ? '' : '<label>From <input type="date" name="from" value="' . $this->e($q['from']) . '"></label>') . '<label>' . ($q['r'] === 'receivables' ? 'As at' : 'To') . ' <input type="date" name="to" value="' . $this->e($q['to']) . '"></label>' : '')
            . ($showAgent ? '<label>Agent ' . $agentSelect . '</label>' : '')
            . ($showCur ? '<label>Currency <select name="cur"><option value="">' . ($q['r'] === 'receivables' ? 'PKR' : 'Both') . '</option><option value="PKR"' . ($q['cur'] === 'PKR' ? ' selected' : '') . '>PKR</option><option value="SAR"' . ($q['cur'] === 'SAR' ? ' selected' : '') . '>SAR</option></select></label>' : '')
            . ($q['r'] === 'collections' ? '<label>Method <select name="method"><option value="">All</option>' . implode('', array_map(fn($m) => '<option' . ($q['method'] === $m ? ' selected' : '') . '>' . $m . '</option>', ['Cash', 'Bank Transfer', 'Cheque', 'Online', 'Card', 'Other'])) . '</select></label>' : '')
            . ($q['r'] === 'profit' ? '<label>Group by <select name="by">' . implode('', array_map(fn($m) => '<option value="' . $m . '"' . ($q['by'] === $m ? ' selected' : '') . '>' . ucfirst($m) . '</option>', ['voucher', 'agent', 'month'])) . '</select></label>' : '')
            . '<button type="submit">Show</button>' . ($showDates ? '<span class="quick">' . $quick . '</span>' : '') . '</form>';

        $kpi = '';

        foreach ($r['kpi'] as [$label, $value, $tone]) {
            $kpi .= '<div class="k ' . $this->e($tone) . '"><small>' . $this->e($label) . '</small><b>' . $value . '</b></div>';
        }

        $body = '';

        foreach ($r['sections'] as $s) {
            $head = '';

            foreach ($s['cols'] as $c) {
                $head .= '<th class="' . $c[1] . '">' . $this->e($c[0]) . '</th>';
            }

            $rows = '';

            foreach ($s['rows'] as $row) {
                $rows .= '<tr>';

                foreach (array_values($row) as $i => $cell) {
                    $rows .= '<td class="' . ($s['cols'][$i][1] ?? 'l') . '">' . $cell . '</td>';
                }

                $rows .= '</tr>';
            }

            if ($rows === '') {
                $rows = '<tr><td colspan="' . count($s['cols']) . '" class="empty">Nothing to show for this selection.</td></tr>';
            }

            $foot = '';

            if ($s['foot']) {
                $foot = '<tfoot><tr>';

                foreach (array_values($s['foot']) as $i => $cell) {
                    $foot .= '<td class="' . ($s['cols'][$i][1] ?? 'l') . '">' . $cell . '</td>';
                }

                $foot .= '</tr></tfoot>';
            }

            $body .= '<section><h2>' . $this->e($s['title']) . '</h2><table><thead><tr>' . $head . '</tr></thead><tbody>' . $rows . '</tbody>' . $foot . '</table>' . ($s['note'] ? '<p class="note">' . $this->e($s['note']) . '</p>' : '') . '</section>';
        }

        $csv = $this->e($keep(['format' => 'csv']));
        $who = $this->e($this->user->get('name') ?: $this->user->get('userName'));

        $css = <<<'CSS'
*{box-sizing:border-box}body{margin:0;background:#e9eef6;font:13px/1.45 Arial,Helvetica,sans-serif;color:#10233f;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.wrap{max-width:1280px;margin:14px auto;background:#fff;box-shadow:0 2px 14px rgba(10,44,85,.12)}
.top{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 22px;background:#0a2c55;color:#fff;border-bottom:4px solid #d9b25f}
.brand{display:flex;align-items:center;gap:12px}.brand img{max-height:44px;max-width:120px;background:#fff;border-radius:6px;padding:3px}.brand b{font-size:20px;letter-spacing:3px}.brand small{display:block;color:#e3bc66;letter-spacing:2px;font-size:10px}
.ttl{text-align:right}.ttl h1{margin:0;font-size:22px}.ttl span{color:#cfdcf2;font-size:12px}
.nav{display:flex;flex-wrap:wrap;gap:4px;padding:8px 22px 0;background:#f1f5fb;border-bottom:1px solid #d6e0ef}.nav a{padding:9px 14px;color:#0a2c55;text-decoration:none;font-weight:600;border-radius:8px 8px 0 0}.nav a.on{background:#fff;border:1px solid #d6e0ef;border-bottom-color:#fff;margin-bottom:-1px;color:#0a2c55}
.filters{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:end;padding:12px 22px;background:#fff;border-bottom:1px solid #e3eaf4}.filters label{font-size:11px;font-weight:700;color:#51648a;text-transform:uppercase;display:flex;flex-direction:column;gap:3px}
.filters input,.filters select{font:13px Arial;padding:6px 8px;border:1px solid #c5d2e6;border-radius:6px;min-width:130px}.filters button{background:#0a2c55;color:#fff;border:0;padding:8px 20px;border-radius:20px;font-weight:700;cursor:pointer}
.quick a{margin-left:10px;color:#1b6bb5;font-size:12px;text-decoration:none}.tools{margin-left:auto;display:flex;gap:8px}.tools a,.tools button{background:#d9b25f;color:#0a2c55;border:0;border-radius:20px;padding:7px 16px;font-weight:700;text-decoration:none;cursor:pointer;font-size:12px}
.sub{padding:12px 22px 0;color:#51648a}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;padding:12px 22px}.k{border:1px solid #d6e0ef;border-left:5px solid #0a2c55;border-radius:10px;padding:10px 14px;background:#fbfcff}.k small{display:block;color:#6d7c99;font-size:11px;text-transform:uppercase;letter-spacing:.4px}.k b{font-size:19px;color:#0a2c55}
.k.good{border-left-color:#1b8a5a}.k.warn{border-left-color:#d98a00}.k.bad{border-left-color:#c62828}
section{padding:6px 22px 14px}section h2{margin:14px 0 8px;font-size:14px;letter-spacing:1px;text-transform:uppercase;color:#0a2c55;border-bottom:2px solid #d9b25f;padding-bottom:4px}
table{width:100%;border-collapse:collapse;font-size:12px}th{background:#0a2c55;color:#fff;padding:7px 8px;font-size:11px;text-align:left;white-space:nowrap}td{padding:6px 8px;border-bottom:1px solid #e3e9f3;vertical-align:top}
tbody tr:nth-child(even){background:#f8fafd}.l{text-align:left}.r{text-align:right;font-variant-numeric:tabular-nums}.c{text-align:center}th.r{text-align:right}th.c{text-align:center}
tfoot td{background:#eef4fb;font-weight:700;border-top:2px solid #0a2c55;border-bottom:0}.empty{text-align:center;color:#6d7c99;padding:18px}.note{color:#6d7c99;font-size:11px;margin:6px 0 0}
.tag{display:inline-block;padding:1px 8px;border-radius:99px;background:#e6eef9;color:#0a2c55;font-size:10.5px;font-weight:700}.tag.good{background:#dff3e8;color:#1b6b45}.tag.warn{background:#fff0d1;color:#8a5a00}.tag.bad{background:#fde2e2;color:#a12727}
a{color:#1b6bb5}em{color:#6d7c99}.foot{padding:10px 22px 16px;color:#6d7c99;font-size:11px;display:flex;justify-content:space-between;border-top:1px solid #e3eaf4}
CSS;

        $print = $r['orient'] === 'portrait' ? 'A4 portrait' : 'A4 landscape';
        $logo = '<img src="?entryPoint=LogoImage&size=large" alt="" onerror="this.style.display=\'none\'">';

        return '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $this->e($r['title']) . ' — Nebras</title><style>' . $css
            . '@page{size:' . $print . ';margin:10mm}@media print{body{background:#fff}.wrap{box-shadow:none;margin:0;max-width:none}.nav,.filters,.tools{display:none}.top{border-radius:0}section{page-break-inside:auto}tr{page-break-inside:avoid}thead{display:table-header-group}}</style></head><body><div class="wrap">'
            . '<div class="top"><div class="brand">' . $logo . '<div><b>NEBRAS</b><small>QUALITY STAYS · BETTER JOURNEYS</small></div></div><div class="ttl"><h1>' . $this->e($r['title']) . '</h1><span>' . $this->e($r['subtitle']) . '</span></div></div>'
            . '<div class="nav">' . $nav . '<span class="tools" style="margin-left:auto;padding-bottom:6px"><a href="' . $csv . '">Export CSV</a><button onclick="window.print()">Print</button></span></div>'
            . $form
            . ($kpi !== '' ? '<div class="kpis">' . $kpi . '</div>' : '') . $body
            . '<div class="foot"><span>Prepared by ' . $who . ' · ' . date('d M Y H:i') . '</span><span>PKR and SAR are kept in separate ledgers. Dr = agent owes us · Cr = advance / we owe the agent.</span></div>'
            . '</div></body></html>';
    }
}
