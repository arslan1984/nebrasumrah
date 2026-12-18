<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

/**
 * More books for the Accounts Reports page (HKAC1): Cash Book, Bank Book, Day Book, Payables Aging,
 * Daily Expenses, Sale Summary, Hotel Sale & Payable. Everything is read from the general ledger (CJournal).
 * Used together with BooksReports by the HotelAccounts entry point.
 */
trait BooksReports2
{
    private function ac1Curs(array $q): array
    {
        return $q['cur'] ? [$q['cur']] : ['PKR', 'SAR'];
    }

    private function ac1Day(string $d): string
    {
        return $d ? date('d F Y', strtotime($d)) : '';
    }

    /** Cash Book (1100) or Bank Book (1110): opening balance, every movement with a running balance, closing balance. */
    private function ac1Book(array $q, string $code, string $title): array
    {
        $kpi = [];
        $sections = [];

        foreach ($this->ac1Curs($q) as $cur) {
            $open = 0.0;

            foreach ($this->journal(['accountCode' => $code, 'currency' => $cur, 'entryDate<' => $q['from']]) as $r) {
                $open += (float) $r->get('debit') - (float) $r->get('credit');
            }

            $rows = [];
            $in = $out = 0.0;
            $run = $open;

            foreach ($this->journal(['accountCode' => $code, 'currency' => $cur, 'entryDate>=' => $q['from'], 'entryDate<=' => $q['to']]) as $r) {
                $d = (float) $r->get('debit');
                $c = (float) $r->get('credit');
                $run += $d - $c;
                $in += $d;
                $out += $c;
                $rows[] = [$this->ac1Day((string) $r->get('entryDate')), $this->e($r->get('voucherName') ?: $r->get('name')), $this->e($r->get('partyName')), $this->e($r->get('narration')), $this->n($d), $this->n($c), $this->n($run, false)];
            }

            if (!$rows && abs($open) < 0.005) {
                continue;
            }

            $kpi[] = [$cur . ' opening', $this->n($open, false), ''];
            $kpi[] = [$cur . ' in', $this->n($in, false), 'good'];
            $kpi[] = [$cur . ' out', $this->n($out, false), 'warn'];
            $kpi[] = [$cur . ' closing', $this->n($run, false), 'good'];
            $sections[] = $this->section($title . ' in ' . $cur, [['Date', 'l'], ['Entry', 'l'], ['Party', 'l'], ['Narration', 'l'], ['In', 'r'], ['Out', 'r'], ['Balance', 'r']], array_merge([['', '', '', '<em>Opening balance</em>', '', '', $this->n($open, false)]], $rows), ['', '', '', 'Total / closing', $this->n($in), $this->n($out), $this->n($run, false)]);
        }

        return ['title' => $title, 'subtitle' => $this->ac1Day($q['from']) . ' to ' . $this->ac1Day($q['to']) . ' · account ' . $code, 'orient' => 'landscape', 'kpi' => $kpi, 'sections' => $sections ?: [$this->section('Nothing posted yet', [['', 'l']], [['No entries in this period.']])]];
    }

    private function cashbook(array $q): array
    {
        return $this->ac1Book($q, '1100', 'Cash Book');
    }

    private function bankbook(array $q): array
    {
        return $this->ac1Book($q, '1110', 'Bank Book');
    }

    /** Day Book: every ledger line of the period, in date order. */
    private function daybook(array $q): array
    {
        $chart = $this->chart();
        $rows = [];
        $dr = $cr = [];

        foreach ($this->journal(['entryDate>=' => $q['from'], 'entryDate<=' => $q['to']]) as $r) {
            $cur = (string) $r->get('currency');

            if ($q['cur'] && $q['cur'] !== $cur) {
                continue;
            }

            $d = (float) $r->get('debit');
            $c = (float) $r->get('credit');
            $dr[$cur] = ($dr[$cur] ?? 0.0) + $d;
            $cr[$cur] = ($cr[$cur] ?? 0.0) + $c;
            $code = (string) $r->get('accountCode');
            $rows[] = [$this->ac1Day((string) $r->get('entryDate')), $this->e($r->get('voucherName') ?: $r->get('name')), $this->e($code . ' ' . ($chart[$code]['name'] ?? '')), $this->e($r->get('partyName')), $this->e($r->get('narration')), $cur, $this->n($d), $this->n($c)];
        }

        $kpi = [];

        foreach ($dr as $cur => $v) {
            $kpi[] = [$cur . ' debits', $this->n($v, false), ''];
            $kpi[] = [$cur . ' credits', $this->n($cr[$cur] ?? 0, false), ''];
        }

        $foot = null;

        if ($q['cur']) {
            $foot = ['', '', '', '', 'Total ' . $q['cur'], '', $this->n($dr[$q['cur']] ?? 0), $this->n($cr[$q['cur']] ?? 0)];
        }

        return ['title' => 'Day Book', 'subtitle' => $this->ac1Day($q['from']) . ' to ' . $this->ac1Day($q['to']) . ' · every entry of the general ledger', 'orient' => 'landscape', 'kpi' => $kpi, 'sections' => [$this->section('All entries', [['Date', 'l'], ['Entry', 'l'], ['Account', 'l'], ['Party', 'l'], ['Narration', 'l'], ['Cur', 'l'], ['Debit', 'r'], ['Credit', 'r']], $rows, $foot, $q['cur'] ? '' : 'Choose a currency to see the totals.')]];
    }

    /** What we owe suppliers, by how old each purchase is (oldest is paid first). */
    private function aging(array $q): array
    {
        $now = new \DateTime($q['to']);
        $sections = [];
        $kpi = [];

        foreach ($this->ac1Curs($q) as $cur) {
            $by = [];

            foreach ($this->journal(['accountCode' => '2100', 'currency' => $cur, 'entryDate<=' => $q['to']]) as $r) {
                $k = (string) ($r->get('partyName') ?: 'Supplier not assigned');
                $by[$k]['cr'][] = ['d' => (string) $r->get('entryDate'), 'a' => (float) $r->get('credit')];
                $by[$k]['paid'] = ($by[$k]['paid'] ?? 0.0) + (float) $r->get('debit');
            }

            ksort($by);
            $rows = [];
            $tot = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0];

            foreach ($by as $name => $x) {
                $paid = (float) ($x['paid'] ?? 0);
                $items = array_values(array_filter($x['cr'] ?? [], fn($i) => $i['a'] > 0));
                usort($items, fn($a, $b) => strcmp($a['d'], $b['d']));
                $b = [0.0, 0.0, 0.0, 0.0];

                foreach ($items as $i) {
                    if ($paid >= $i['a'] - 0.005) {
                        $paid -= $i['a'];
                        continue;
                    }

                    $amt = $i['a'] - $paid;
                    $paid = 0.0;
                    $age = (int) $now->diff(new \DateTime($i['d']))->format('%r%a') * -1;
                    $b[$age <= 30 ? 0 : ($age <= 60 ? 1 : ($age <= 90 ? 2 : 3))] += $amt;
                }

                $adv = round($paid, 2);
                $total = array_sum($b);

                if ($total < 0.005 && $adv < 0.005) {
                    continue;
                }

                $rows[] = [$this->e($name), $this->n($b[0]), $this->n($b[1]), $this->n($b[2]), $this->n($b[3]), $this->n($total, false), $this->n($adv)];

                foreach ($b as $i => $v) {
                    $tot[$i] += $v;
                }

                $tot[4] += $total;
                $tot[5] += $adv;
            }

            if (!$rows) {
                continue;
            }

            $kpi[] = ['We owe suppliers ' . $cur, $this->n($tot[4], false), 'warn'];
            $sections[] = $this->section('Payables aging in ' . $cur . ' as at ' . $this->ac1Day($q['to']), [['Supplier', 'l'], ['0-30 days', 'r'], ['31-60', 'r'], ['61-90', 'r'], ['Over 90', 'r'], ['Total owed', 'r'], ['Paid in advance', 'r']], $rows, ['Total', $this->n($tot[0]), $this->n($tot[1]), $this->n($tot[2]), $this->n($tot[3]), $this->n($tot[4]), $this->n($tot[5])], 'Age is counted from the date of each purchase to the "To" date. Money owed BY agents is on the Receivables tab.');
        }

        return ['title' => 'Payables Aging', 'subtitle' => 'What we owe suppliers, as at ' . $this->ac1Day($q['to']), 'orient' => 'landscape', 'kpi' => $kpi, 'sections' => $sections ?: [$this->section('Nothing owed', [['', 'l']], [['We owe no supplier anything.']])]];
    }

    /** Office expenses by day (accounts 5600-5699) and trip expenses (5350). */
    private function expenses(array $q): array
    {
        $chart = $this->chart();
        $sections = [];
        $kpi = [];

        foreach ($this->ac1Curs($q) as $cur) {
            $rows = [];
            $byAcc = [];
            $tot = 0.0;

            foreach ($this->journal(['currency' => $cur, 'entryDate>=' => $q['from'], 'entryDate<=' => $q['to'], 'accountCode*' => '56%']) as $r) {
                $a = (float) $r->get('debit') - (float) $r->get('credit');
                $code = (string) $r->get('accountCode');
                $byAcc[$code] = ($byAcc[$code] ?? 0.0) + $a;
                $tot += $a;
                $rows[] = [$this->ac1Day((string) $r->get('entryDate')), $this->e($code . ' ' . ($chart[$code]['name'] ?? '')), $this->e($r->get('narration')), $this->n($a, false)];
            }

            foreach ($this->journal(['currency' => $cur, 'entryDate>=' => $q['from'], 'entryDate<=' => $q['to'], 'accountCode' => '5350']) as $r) {
                $a = (float) $r->get('debit') - (float) $r->get('credit');
                $byAcc['5350'] = ($byAcc['5350'] ?? 0.0) + $a;
                $tot += $a;
                $rows[] = [$this->ac1Day((string) $r->get('entryDate')), $this->e('5350 ' . ($chart['5350']['name'] ?? '')), $this->e($r->get('narration')), $this->n($a, false)];
            }

            if (!$rows) {
                continue;
            }

            $kpi[] = ['Expenses ' . $cur, $this->n($tot, false), 'bad'];
            $sum = [];
            ksort($byAcc);

            foreach ($byAcc as $code => $v) {
                $sum[] = [$this->e($code . ' ' . ($chart[$code]['name'] ?? '')), $this->n($v, false)];
            }

            $sections[] = $this->section('Summary by account in ' . $cur, [['Account', 'l'], ['Amount', 'r']], $sum, ['Total', $this->n($tot, false)]);
            $sections[] = $this->section('Every expense in ' . $cur, [['Date', 'l'], ['Account', 'l'], ['What for', 'l'], ['Amount', 'r']], $rows, ['', '', 'Total', $this->n($tot, false)]);
        }

        return ['title' => 'Daily Expenses', 'subtitle' => $this->ac1Day($q['from']) . ' to ' . $this->ac1Day($q['to']) . ' · office and trip expenses', 'orient' => 'portrait', 'kpi' => $kpi, 'sections' => $sections ?: [$this->section('No expenses', [['', 'l']], [['No expense was posted in this period.']])]];
    }

    /** Sales by income account and by month. */
    private function salesum(array $q): array
    {
        $chart = $this->chart();
        $sections = [];
        $kpi = [];

        foreach ($this->ac1Curs($q) as $cur) {
            $byAcc = [];
            $byMon = [];

            foreach ($this->journal(['currency' => $cur, 'entryDate>=' => $q['from'], 'entryDate<=' => $q['to'], 'accountCode*' => '4%']) as $r) {
                $a = (float) $r->get('credit') - (float) $r->get('debit');
                $code = (string) $r->get('accountCode');
                $m = date('F Y', strtotime((string) $r->get('entryDate')));
                $byAcc[$code] = ($byAcc[$code] ?? 0.0) + $a;
                $byMon[date('Y-m', strtotime((string) $r->get('entryDate')))] = ['l' => $m, 'v' => (($byMon[date('Y-m', strtotime((string) $r->get('entryDate')))]['v'] ?? 0.0) + $a)];
            }

            if (!$byAcc) {
                continue;
            }

            ksort($byAcc);
            ksort($byMon);
            $tot = array_sum($byAcc);
            $kpi[] = ['Sales ' . $cur, $this->n($tot, false), 'good'];
            $rows = [];

            foreach ($byAcc as $code => $v) {
                $rows[] = [$this->e($code . ' ' . ($chart[$code]['name'] ?? '')), $this->n($v, false), $tot > 0 ? number_format($v / $tot * 100, 1) . '%' : ''];
            }

            $sections[] = $this->section('Sales by type in ' . $cur, [['Sales account', 'l'], ['Amount', 'r'], ['Share', 'r']], $rows, ['Total', $this->n($tot, false), '']);
            $sections[] = $this->section('Sales by month in ' . $cur, [['Month', 'l'], ['Amount', 'r']], array_map(fn($m) => [$this->e($m['l']), $this->n($m['v'], false)], array_values($byMon)), ['Total', $this->n($tot, false)]);
        }

        return ['title' => 'Sale Summary', 'subtitle' => $this->ac1Day($q['from']) . ' to ' . $this->ac1Day($q['to']) . ' · income accounts', 'orient' => 'portrait', 'kpi' => $kpi, 'sections' => $sections ?: [$this->section('No sales', [['', 'l']], [['No sale was posted in this period.']])]];
    }

    /** Hotel sale (4100), hotel cost (5100) and what we still owe our own hotels (2200). */
    private function hotelsale(array $q): array
    {
        $sections = [];
        $kpi = [];

        foreach ($this->ac1Curs($q) as $cur) {
            $mon = [];

            foreach ($this->journal(['currency' => $cur, 'entryDate>=' => $q['from'], 'entryDate<=' => $q['to'], 'accountCode' => ['4100', '5100']]) as $r) {
                $k = date('Y-m', strtotime((string) $r->get('entryDate')));
                $mon[$k]['l'] = date('F Y', strtotime((string) $r->get('entryDate')));
                $key = $r->get('accountCode') === '4100' ? 's' : 'c';
                $mon[$k][$key] = ($mon[$k][$key] ?? 0.0) + ($key === 's' ? (float) $r->get('credit') - (float) $r->get('debit') : (float) $r->get('debit') - (float) $r->get('credit'));
            }

            $pay = 0.0;

            foreach ($this->journal(['currency' => $cur, 'accountCode' => '2200', 'entryDate<=' => $q['to']]) as $r) {
                $pay += (float) $r->get('credit') - (float) $r->get('debit');
            }

            if (!$mon && abs($pay) < 0.005) {
                continue;
            }

            ksort($mon);
            $rows = [];
            $ts = $tc = 0.0;

            foreach ($mon as $m) {
                $s = $m['s'] ?? 0.0;
                $c = $m['c'] ?? 0.0;
                $ts += $s;
                $tc += $c;
                $rows[] = [$this->e($m['l']), $this->n($s), $this->n($c), $this->n($s - $c, false)];
            }

            $kpi[] = ['Hotel sale ' . $cur, $this->n($ts, false), 'good'];
            $kpi[] = ['Hotel cost ' . $cur, $this->n($tc, false), 'warn'];
            $kpi[] = ['Owed to hotels ' . $cur, $this->n($pay, false), 'bad'];
            $sections[] = $this->section('Hotel sale and cost in ' . $cur, [['Month', 'l'], ['Hotel sale', 'r'], ['Hotel cost', 'r'], ['Difference', 'r']], $rows, ['Total', $this->n($ts), $this->n($tc), $this->n($ts - $tc, false)], 'Owed to our own hotels in ' . $cur . ' as at ' . $this->ac1Day($q['to']) . ': ' . number_format($pay, 2) . '. Sale is in the selling currency and cost in the buying currency, so compare them only when both sit in one currency.');
        }

        return ['title' => 'Hotel Sale & Payable', 'subtitle' => $this->ac1Day($q['from']) . ' to ' . $this->ac1Day($q['to']) . ' · accounts 4100, 5100 and 2200', 'orient' => 'portrait', 'kpi' => $kpi, 'sections' => $sections ?: [$this->section('No hotel postings', [['', 'l']], [['No hotel sale or cost in this period.']])]];
    }
}
