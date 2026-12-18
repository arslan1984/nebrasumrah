<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

/** Double-entry reports (trial balance, P&L, balance sheet, general ledger, suppliers, services, commission). Used by the HotelAccounts entry point. */
trait BooksReports
{
    /** @return array<int,\Espo\ORM\Entity> */
    private function journal(array $where = []): array
    {
        return iterator_to_array($this->entityManager->getRDBRepository('CJournal')->where($where)->order('entryDate')->order('serial')->find(), false);
    }

    private function chart(): array
    {
        $out = [];

        foreach ($this->entityManager->getRDBRepository('CAccount')->order('code')->find() as $a) {
            $out[(string) $a->get('code')] = ['name' => (string) $a->get('name'), 'type' => (string) $a->get('accountType')];
        }

        return $out + array_map(fn($c) => ['name' => $c[0], 'type' => $c[1]], Gl::CHART);
    }

    /** @return array<string,array<string,array{dr:float,cr:float}>> code => currency => totals */
    private function totals(array $rows): array
    {
        $t = [];

        foreach ($rows as $r) {
            $c = (string) $r->get('accountCode');
            $cur = (string) $r->get('currency');
            $t[$c][$cur]['dr'] = ($t[$c][$cur]['dr'] ?? 0.0) + (float) $r->get('debit');
            $t[$c][$cur]['cr'] = ($t[$c][$cur]['cr'] ?? 0.0) + (float) $r->get('credit');
        }

        ksort($t);

        return $t;
    }

    private function trial(array $q): array
    {
        $chart = $this->chart();
        $t = $this->totals($this->journal(['entryDate<=' => $q['to']]));
        $sections = [];
        $kpi = [];

        foreach (['PKR', 'SAR'] as $cur) {
            $rows = [];
            $dr = $cr = 0.0;

            foreach ($t as $code => $by) {
                $d = $by[$cur]['dr'] ?? 0.0;
                $c = $by[$cur]['cr'] ?? 0.0;

                if (abs($d) < 0.005 && abs($c) < 0.005) {
                    continue;
                }

                $net = $d - $c;
                $rows[] = [$code, $this->e($chart[$code]['name'] ?? $code), $this->e($chart[$code]['type'] ?? ''), $this->n($d), $this->n($c), $this->n(max($net, 0)), $this->n(max(-$net, 0))];
                $dr += max($net, 0);
                $cr += max(-$net, 0);
            }

            if (!$rows) {
                continue;
            }

            $ok = abs($dr - $cr) < 0.01;
            $kpi[] = ['Trial balance ' . $cur, $ok ? 'Balanced ✔' : 'OUT BY ' . $this->n($dr - $cr, false), $ok ? 'good' : 'bad'];
            $sections[] = $this->section('Trial balance in ' . $cur . ' as at ' . $q['to'], [['Code', 'l'], ['Account', 'l'], ['Type', 'l'], ['Total debits', 'r'], ['Total credits', 'r'], ['Debit balance', 'r'], ['Credit balance', 'r']], $rows, ['', 'Total', '', '', '', $this->n($dr), $this->n($cr)]);
        }

        return ['title' => 'Trial Balance', 'subtitle' => 'As at ' . $q['to'] . ' · every figure comes from the automatic journal', 'orient' => 'portrait', 'kpi' => $kpi, 'sections' => $sections ?: [$this->section('No postings yet', [['', 'l']], [['Approve a voucher and the journal fills by itself.']])]];
    }

    /** income - expense per currency for a period */
    private function result(array $rows, array $chart): array
    {
        $inc = $exp = [];

        foreach ($this->totals($rows) as $code => $by) {
            $type = $chart[$code]['type'] ?? '';

            foreach ($by as $cur => $x) {
                if ($type === 'Income') {
                    $inc[$code][$cur] = $x['cr'] - $x['dr'];
                } elseif ($type === 'Expense') {
                    $exp[$code][$cur] = $x['dr'] - $x['cr'];
                }
            }
        }

        return [$inc, $exp];
    }

    /** SAR -> PKR rate used for the "all in PKR" column (?roe=75 changes it). */
    private function roe(): float
    {
        $r = (float) ($_GET['roe'] ?? 0);

        return $r > 1 ? $r : 75.0;
    }

    private function pnl(array $q): array
    {
        $chart = $this->chart();
        $roe = $this->roe();
        [$inc, $exp] = $this->result($this->journal(['entryDate>=' => $q['from'], 'entryDate<=' => $q['to']]), $chart);
        $rows = [];
        $sum = ['i' => ['PKR' => 0.0, 'SAR' => 0.0], 'e' => ['PKR' => 0.0, 'SAR' => 0.0]];
        $all = fn(float $p, float $s) => $p + $s * $roe;

        $block = function (string $label, array $data, string $k) use (&$rows, &$sum, $chart, $all) {
            $rows[] = ['<b>' . $label . '</b>', '', '', ''];

            foreach ($data as $code => $by) {
                $rows[] = ['&nbsp;&nbsp;' . $code . ' · ' . $this->e($chart[$code]['name'] ?? $code), $this->n($by['PKR'] ?? 0), $this->n($by['SAR'] ?? 0), $this->n($all($by['PKR'] ?? 0, $by['SAR'] ?? 0))];
                $sum[$k]['PKR'] += $by['PKR'] ?? 0;
                $sum[$k]['SAR'] += $by['SAR'] ?? 0;
            }

            $rows[] = ['<b>Total ' . strtolower($label) . '</b>', '<b>' . $this->n($sum[$k]['PKR'], false) . '</b>', '<b>' . $this->n($sum[$k]['SAR'], false) . '</b>', '<b>' . $this->n($all($sum[$k]['PKR'], $sum[$k]['SAR']), false) . '</b>'];
        };

        $block('Income', $inc, 'i');
        $block('Expenses', $exp, 'e');
        $np = $sum['i']['PKR'] - $sum['e']['PKR'];
        $ns = $sum['i']['SAR'] - $sum['e']['SAR'];
        $na = $all($np, $ns);

        return [
            'title' => 'Profit & Loss', 'subtitle' => 'Period ' . $q['from'] . ' to ' . $q['to'] . ' · PKR and SAR side by side, and everything together in PKR at SAR 1 = PKR ' . $this->n($roe, false) . ' (add &roe=NN to the address to change the rate)', 'orient' => 'portrait',
            'kpi' => [['Net profit PKR', $this->n($np, false), $np >= 0 ? 'good' : 'bad'], ['Net profit SAR', $this->n($ns, false), $ns >= 0 ? 'good' : 'bad'], ['Net profit — all in PKR', $this->n($na, false), $na >= 0 ? 'good' : 'bad']],
            'sections' => [$this->section('Income statement', [['Account', 'l'], ['PKR', 'r'], ['SAR', 'r'], ['All in PKR', 'r']], $rows, ['Net profit / (loss)', $this->n($np, false), $this->n($ns, false), $this->n($na, false)])],
        ];
    }

    private function balanceSheet(array $q): array
    {
        $chart = $this->chart();
        $roe = $this->roe();
        $all = $this->journal(['entryDate<=' => $q['to']]);
        $t = $this->totals($all);
        [$inc, $exp] = $this->result($all, $chart);
        $rows = [];
        $sum = [];
        $ap = fn(float $p, float $s) => $p + $s * $roe;

        $block = function (string $label, string $type, int $sign) use (&$rows, &$sum, $t, $chart, $ap) {
            $rows[] = ['<b>' . $label . '</b>', '', '', ''];
            $s = ['PKR' => 0.0, 'SAR' => 0.0];

            foreach ($t as $code => $by) {
                if (($chart[$code]['type'] ?? '') !== $type) {
                    continue;
                }

                $v = [];

                foreach (['PKR', 'SAR'] as $cur) {
                    $v[$cur] = $sign * (($by[$cur]['dr'] ?? 0) - ($by[$cur]['cr'] ?? 0));
                    $s[$cur] += $v[$cur];
                }

                $rows[] = ['&nbsp;&nbsp;' . $code . ' · ' . $this->e($chart[$code]['name'] ?? $code), $this->n($v['PKR']), $this->n($v['SAR']), $this->n($ap($v['PKR'], $v['SAR']))];
            }

            $sum[$type] = $s;
            $rows[] = ['<b>Total ' . strtolower($label) . '</b>', '<b>' . $this->n($s['PKR'], false) . '</b>', '<b>' . $this->n($s['SAR'], false) . '</b>', '<b>' . $this->n($ap($s['PKR'], $s['SAR']), false) . '</b>'];
        };

        $block('Assets', 'Asset', 1);
        $block('Liabilities', 'Liability', -1);
        $block('Equity', 'Equity', -1);

        $earn = ['PKR' => 0.0, 'SAR' => 0.0];

        foreach (['PKR', 'SAR'] as $cur) {
            foreach ($inc as $by) {
                $earn[$cur] += $by[$cur] ?? 0;
            }

            foreach ($exp as $by) {
                $earn[$cur] -= $by[$cur] ?? 0;
            }
        }

        $rows[] = ['&nbsp;&nbsp;Profit retained to date (all time)', $this->n($earn['PKR']), $this->n($earn['SAR']), $this->n($ap($earn['PKR'], $earn['SAR']))];
        $le = ['PKR' => $sum['Liability']['PKR'] + $sum['Equity']['PKR'] + $earn['PKR'], 'SAR' => $sum['Liability']['SAR'] + $sum['Equity']['SAR'] + $earn['SAR']];
        $rows[] = ['<b>Total liabilities + equity</b>', '<b>' . $this->n($le['PKR'], false) . '</b>', '<b>' . $this->n($le['SAR'], false) . '</b>', '<b>' . $this->n($ap($le['PKR'], $le['SAR']), false) . '</b>'];
        $okP = abs($sum['Asset']['PKR'] - $le['PKR']) < 0.01;
        $okS = abs($sum['Asset']['SAR'] - $le['SAR']) < 0.01;

        return [
            'title' => 'Balance Sheet', 'subtitle' => 'As at ' . $q['to'] . ' · the last column puts everything together in PKR at SAR 1 = PKR ' . $this->n($roe, false) . ' (add &roe=NN to change the rate)', 'orient' => 'portrait',
            'kpi' => [['Assets = Liabilities + Equity (PKR)', $okP ? 'Balanced ✔' : 'OUT', $okP ? 'good' : 'bad'], ['Assets = Liabilities + Equity (SAR)', $okS ? 'Balanced ✔' : 'OUT', $okS ? 'good' : 'bad'], ['Total assets — all in PKR', $this->n($ap($sum['Asset']['PKR'], $sum['Asset']['SAR']), false), 'good']],
            'sections' => [$this->section('Statement of financial position', [['', 'l'], ['PKR', 'r'], ['SAR', 'r'], ['All in PKR', 'r']], $rows)],
        ];
    }

    private function generalLedger(array $q): array
    {
        $chart = $this->chart();
        $by = [];

        foreach ($this->journal(['entryDate>=' => $q['from'], 'entryDate<=' => $q['to']]) as $r) {
            $by[(string) $r->get('accountCode')][(string) $r->get('currency')][] = $r;
        }

        ksort($by);
        $sections = [];

        foreach ($by as $code => $curs) {
            foreach ($curs as $cur => $list) {
                $rows = [];
                $run = $dr = $cr = 0.0;

                foreach ($list as $r) {
                    $run += (float) $r->get('debit') - (float) $r->get('credit');
                    $dr += (float) $r->get('debit');
                    $cr += (float) $r->get('credit');
                    $rows[] = [$this->e($r->get('entryDate')), $this->e($r->get('name')), $this->e($r->get('partyName')), $this->e($r->get('voucherName')), $this->e($r->get('narration')), $this->n((float) $r->get('debit')), $this->n((float) $r->get('credit')), $this->bal($run)];
                }

                $sections[] = $this->section($code . ' · ' . ($chart[$code]['name'] ?? $code) . ' (' . $cur . ')', [['Date', 'l'], ['Journal', 'l'], ['Party', 'l'], ['Voucher', 'l'], ['Narration', 'l'], ['Debit', 'r'], ['Credit', 'r'], ['Balance', 'r']], $rows, ['', '', '', '', 'Period total', $this->n($dr), $this->n($cr), $this->bal($run)]);
            }
        }

        return ['title' => 'General Ledger', 'subtitle' => 'Period ' . $q['from'] . ' to ' . $q['to'], 'orient' => 'landscape', 'kpi' => [], 'sections' => $sections ?: [$this->section('No postings in this period', [['', 'l']], [['—']])]];
    }

    private function suppliers(array $q): array
    {
        $names = [];

        foreach ($this->entityManager->getRDBRepository('CSupplier')->find() as $s) {
            $names[$s->getId()] = (string) $s->get('name');
        }

        $agg = [];

        foreach ($this->journal(['accountCode' => Gl::AP, 'entryDate<=' => $q['to']]) as $r) {
            $key = ($r->get('partyId') ?: 'n:' . $r->get('partyName')) . '|' . $r->get('currency');
            $agg[$key] ??= ['name' => $r->get('partyId') ? ($names[$r->get('partyId')] ?? $r->get('partyName')) : (string) ($r->get('partyName') ?: 'Supplier not assigned'), 'cur' => (string) $r->get('currency'), 'open' => 0.0, 'chg' => 0.0, 'pay' => 0.0];
            $key2 = (string) $r->get('postingKey');
            $amt = (float) $r->get('credit') - (float) $r->get('debit');

            if (str_starts_with($key2, 'SOPEN:')) {
                $agg[$key]['open'] += $amt;
            } elseif (str_starts_with($key2, 'SP:')) {
                $agg[$key]['pay'] += -$amt;
            } else {
                $agg[$key]['chg'] += $amt;
            }
        }

        uasort($agg, fn($a, $b) => strcmp($a['name'], $b['name']));
        $rows = [];
        $tot = ['PKR' => 0.0, 'SAR' => 0.0];

        foreach ($agg as $a) {
            $bal = $a['open'] + $a['chg'] - $a['pay'];
            $tot[$a['cur']] = ($tot[$a['cur']] ?? 0) + $bal;
            $rows[] = [$this->e($a['name']), $a['cur'], $this->n($a['open']), $this->n($a['chg']), $this->n($a['pay']), $this->n($bal, false)];
        }

        return [
            'title' => 'Supplier Payables', 'subtitle' => 'What we owe suppliers as at ' . $q['to'] . ' · built from service-charge costs and supplier payments', 'orient' => 'portrait',
            'kpi' => [['We owe PKR', $this->n($tot['PKR'], false), ''], ['We owe SAR', $this->n($tot['SAR'], false), '']],
            'sections' => [$this->section('Suppliers', [['Supplier', 'l'], ['Cur', 'c'], ['Opening', 'r'], ['Costs charged', 'r'], ['Paid', 'r'], ['Balance owed', 'r']], $rows)],
        ];
    }

    private function services(array $q): array
    {
        $by = [];
        $attention = [];

        foreach ($this->entityManager->getRDBRepository('CCharge')->where(['status' => 'Active', 'chargeDate>=' => $q['from'], 'chargeDate<=' => $q['to']])->order('chargeDate')->find() as $c) {
            $k = $c->get('chargeType') . '|' . $c->get('sellCurrency') . '|' . $c->get('costCurrency');
            $by[$k] ??= ['t' => $c->get('chargeType'), 'sc' => $c->get('sellCurrency'), 'cc' => $c->get('costCurrency'), 'n' => 0, 'q' => 0, 's' => 0.0, 'c' => 0.0];
            $by[$k]['n']++;
            $by[$k]['q'] += (int) $c->get('qty');
            $by[$k]['s'] += (float) $c->get('totalSell');
            $by[$k]['c'] += (float) $c->get('totalCost');

            if ((float) $c->get('sellRate') <= 0 || (float) $c->get('costRate') <= 0 || !$c->get('supplierId')) {
                $attention[] = [$this->e($c->get('chargeDate')), $this->e($c->get('name')), $this->e($this->voucherName((string) $c->get('voucherId'))), $this->e($c->get('agentName')), $this->e($c->get('chargeType')), (string) (int) $c->get('qty'),
                    ((float) $c->get('sellRate') <= 0 ? 'no sell rate ' : '') . ((float) $c->get('costRate') <= 0 ? 'no cost rate ' : '') . (!$c->get('supplierId') ? 'no supplier' : '')];
            }
        }

        $rows = [];

        foreach ($by as $x) {
            $rows[] = [$this->e($x['t']), (string) $x['n'], (string) $x['q'], $x['sc'], $this->n($x['s']), $x['cc'], $this->n($x['c'])];
        }

        return [
            'title' => 'Service Charges', 'subtitle' => 'Visa and other services billed automatically · period ' . $q['from'] . ' to ' . $q['to'], 'orient' => 'portrait', 'kpi' => [['Charges needing attention', (string) count($attention), $attention ? 'bad' : 'good']],
            'sections' => [
                $this->section('Summary by service', [['Service', 'l'], ['Charges', 'r'], ['Quantity', 'r'], ['Sell cur', 'c'], ['Sold', 'r'], ['Cost cur', 'c'], ['Cost', 'r']], $rows, null, 'Sold and cost are in their own currencies. The journal gives the profit in each currency.'),
                $this->section('Needs the accounts department (missing rate or supplier)', [['Date', 'l'], ['Charge', 'l'], ['Voucher', 'l'], ['Agent', 'l'], ['Service', 'l'], ['Qty', 'r'], ['Missing', 'l']], $attention, null, 'Open the charge, fill the rates / supplier; the journal and the agent ledger update by themselves.'),
            ],
        ];
    }

    private function commission(array $q): array
    {
        $agg = [];

        foreach ($this->journal(['accountCode' => Gl::COMMISSION, 'entryDate>=' => $q['from'], 'entryDate<=' => $q['to']]) as $r) {
            $k = $r->get('partyName') . '|' . $r->get('currency');
            $agg[$k] ??= [(string) $r->get('partyName'), (string) $r->get('currency'), 0.0];
            $agg[$k][2] += (float) $r->get('debit') - (float) $r->get('credit');
        }

        ksort($agg);
        $rows = [];

        foreach ($agg as $a) {
            if (abs($a[2]) >= 0.005) {
                $rows[] = [$this->e($a[0]), $a[1], $this->n($a[2], false)];
            }
        }

        return ['title' => 'Agent Commission', 'subtitle' => 'Accrued when vouchers are approved · period ' . $q['from'] . ' to ' . $q['to'], 'orient' => 'portrait', 'kpi' => [],
            'sections' => [$this->section('Commission by agent', [['Agent', 'l'], ['Cur', 'c'], ['Commission', 'r']], $rows, null, 'Set the percentage on each travel agent (Commission %). It is deducted from the agent\'s balance automatically.')]];
    }
}
