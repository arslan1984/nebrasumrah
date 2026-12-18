<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\Custom\Classes\HotelKurki\Select\ReportScope;
use Espo\ORM\EntityManager;

/**
 * HKP3 Voucher Analysis: package & nights, pax summary, hotel nights, profit by agent / month, repeat guests.
 * ?entryPoint=voucherAnalysis&view=pkg|pax|hotel|plAgent|plMonth|repeat&from=..&to=..&agent=..[&csv=1]
 */
class VoucherAnalysis implements EntryPoint
{
    private const VIEWS = ['pkg' => 'Package & Nights', 'pax' => 'Pax Summary', 'hotel' => 'Hotel Nights', 'plAgent' => 'Profit & Loss by Agent', 'plMonth' => 'Profit & Loss by Month', 'repeat' => 'Repeat Guests'];

    public function __construct(private EntityManager $entityManager, private Acl $acl, private \Espo\Entities\User $user) {}

    private static function up(mixed $v): string
    {
        return mb_strtoupper(trim((string) $v));
    }

    private static function n(float $v): string
    {
        return number_format($v, 0);
    }

    private static function json(mixed $v): array
    {
        $a = json_decode((string) $v, true);

        return is_array($a) ? array_values(array_filter($a, 'is_array')) : [];
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('HotelVoucherReport') || !$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $money = $this->acl->checkScope('CAgentLedger', 'read');
        $today = P::today();
        $view = array_key_exists((string) $request->getQueryParam('view'), self::VIEWS) ? (string) $request->getQueryParam('view') : 'pkg';
        $from = P::date($request->getQueryParam('from'), date('Y-m-01', strtotime($today . ' -2 months')));
        $to = P::date($request->getQueryParam('to'), $today);

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $agentF = self::up($request->getQueryParam('agent'));
        $agents = [];
        $list = [];

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where(['voucherDate>=' => $from, 'voucherDate<=' => $to, 'status!=' => 'Cancelled'])->where(ReportScope::cond($this->entityManager, $this->user, 'CHotelVoucher'))->order('serial')->find() as $v) {
            $a = self::up($v->get('agentName'));
            $agents[$a] = $a;

            if ($agentF === '' || $agentF === $a) {
                $list[] = $v;
            }
        }

        ksort($agents);
        $f = fn ($v) => (string) ($v->get('sellCurrency') ?: 'PKR') === 'SAR' ? 75 : 1;
        $head = [];
        $rows = [];
        $cards = [];
        $right = [];

        if ($view === 'pkg' || $view === 'pax') {
            $g = [];

            foreach ($list as $v) {
                $k = self::up($v->get('packageName') ?: 'Not set') . ($view === 'pkg' ? '|' . (int) $v->get('totalNights') : '');
                $g[$k] ??= ['n' => 0, 'pax' => 0, 'a' => 0, 'c' => 0, 'i' => 0, 'sell' => 0.0, 'profit' => 0.0];
                $g[$k]['n']++;
                $g[$k]['pax'] += (int) $v->get('pax');
                $g[$k]['a'] += (int) $v->get('adults');
                $g[$k]['c'] += (int) $v->get('children');
                $g[$k]['i'] += (int) $v->get('infants');
                $g[$k]['sell'] += (float) $v->get('totalSelling') * $f($v);
                $g[$k]['profit'] += (float) $v->get('profit') * $f($v);
            }

            ksort($g);
            $head = $view === 'pkg' ? ['Package', 'Nights', 'Vouchers', 'Pax'] : ['Package', 'Vouchers', 'Pax', 'Adults', 'Children', 'Infants'];
            $t = ['n' => 0, 'pax' => 0, 'a' => 0, 'c' => 0, 'i' => 0, 'sell' => 0.0, 'profit' => 0.0];

            foreach ($g as $k => $x) {
                [$name, $nights] = array_pad(explode('|', $k), 2, '');
                $rows[] = $view === 'pkg' ? [$name, $nights ?: '-', (string) $x['n'], (string) $x['pax']] : [$name, (string) $x['n'], (string) $x['pax'], (string) $x['a'], (string) $x['c'], (string) $x['i']];

                if ($money && $view === 'pkg') {
                    $rows[count($rows) - 1][] = self::n($x['sell']);
                    $rows[count($rows) - 1][] = self::n($x['profit']);
                }

                foreach ($t as $kk => $_) {
                    $t[$kk] += $x[$kk];
                }
            }

            if ($money && $view === 'pkg') {
                array_push($head, 'Selling PKR', 'Profit PKR');
            }

            $right = $view === 'pkg' ? [1, 2, 3, 4, 5] : [1, 2, 3, 4, 5];
            $cards = [[$t['n'], 'Vouchers'], [$t['pax'], 'Pax'], [$t['a'] . ' / ' . $t['c'] . ' / ' . $t['i'], 'Adults / Children / Infants']];

            if ($money) {
                $cards[] = [self::n($t['profit']), 'Profit PKR'];
            }
        } elseif ($view === 'hotel') {
            $g = [];

            foreach ($list as $v) {
                $pax = max(1, (int) $v->get('pax'));

                foreach (self::json($v->get('accommodation')) as $s) {
                    if (empty($s['checkIn']) || empty($s['checkOut'])) {
                        continue;
                    }

                    $nights = max(0, (int) round((strtotime($s['checkOut']) - strtotime($s['checkIn'])) / 86400));
                    $k = self::up($s['hotelName'] ?? 'Not set') . '|' . self::up($s['city'] ?? '');
                    $g[$k] ??= ['v' => [], 'rn' => 0, 'pn' => 0];
                    $g[$k]['v'][$v->getId()] = 1;
                    $g[$k]['rn'] += $nights * max(1, (int) ($s['rooms'] ?? 1));
                    $g[$k]['pn'] += $nights * $pax;
                }
            }

            ksort($g);
            $head = ['Hotel', 'City', 'Vouchers', 'Room-nights', 'Pax-nights'];
            $rn = $pn = 0;

            foreach ($g as $k => $x) {
                [$h, $c] = explode('|', $k);
                $rows[] = [$h, $c, (string) count($x['v']), (string) $x['rn'], (string) $x['pn']];
                $rn += $x['rn'];
                $pn += $x['pn'];
            }

            $right = [2, 3, 4];
            $cards = [[count($g), 'Hotels'], [$rn, 'Room-nights'], [$pn, 'Pax-nights']];
        } elseif ($view === 'plAgent' || $view === 'plMonth') {
            if (!$money) {
                throw new Forbidden();
            }

            $g = [];

            foreach ($list as $v) {
                $k = $view === 'plAgent' ? self::up($v->get('agentName') ?: 'Not set') : strtoupper(date('Y-m F', strtotime((string) $v->get('voucherDate'))));
                $g[$k] ??= ['n' => 0, 'pax' => 0, 'sell' => 0.0, 'paid' => 0.0, 'profit' => 0.0];
                $g[$k]['n']++;
                $g[$k]['pax'] += (int) $v->get('pax');
                $g[$k]['sell'] += (float) $v->get('totalSelling') * $f($v);
                $g[$k]['paid'] += (float) $v->get('amountPaid') * $f($v);
                $g[$k]['profit'] += (float) $v->get('profit') * $f($v);
            }

            ksort($g);
            $head = [$view === 'plAgent' ? 'Agent' : 'Month', 'Vouchers', 'Pax', 'Selling PKR', 'Paid PKR', 'Profit PKR'];
            $t = ['n' => 0, 'pax' => 0, 'sell' => 0.0, 'paid' => 0.0, 'profit' => 0.0];

            foreach ($g as $k => $x) {
                $rows[] = [$view === 'plMonth' ? substr($k, 8) . ' ' . substr($k, 0, 4) : $k, (string) $x['n'], (string) $x['pax'], self::n($x['sell']), self::n($x['paid']), self::n($x['profit'])];

                foreach ($t as $kk => $_) {
                    $t[$kk] += $x[$kk];
                }
            }

            $right = [1, 2, 3, 4, 5];
            $cards = [[$t['n'], 'Vouchers'], [self::n($t['sell']), 'Selling PKR'], [self::n($t['paid']), 'Paid PKR'], [self::n($t['profit']), 'Profit PKR']];
        } else {
            $g = [];

            foreach ($list as $v) {
                $ms = self::json($v->get('mutamers'));
                $seen = [];

                foreach ($ms as $m) {
                    $pp = self::up($m['passport'] ?? '');

                    if ($pp === '' || isset($seen[$pp])) {
                        continue;
                    }

                    $seen[$pp] = 1;
                    $g[$pp]['name'] = self::up($m['name'] ?? '');
                    $g[$pp]['v'][(string) $v->get('name')] = 1;
                }

                $pp = self::up($v->get('passportNo'));

                if ($pp !== '' && !isset($seen[$pp])) {
                    $g[$pp]['name'] ??= self::up($v->get('familyHead'));
                    $g[$pp]['v'][(string) $v->get('name')] = 1;
                }
            }

            ksort($g);
            $head = ['Passport', 'Name', 'Times', 'Vouchers'];

            foreach ($g as $pp => $x) {
                if (count($x['v']) > 1) {
                    $rows[] = [$pp, $x['name'], (string) count($x['v']), implode(', ', array_keys($x['v']))];
                }
            }

            $right = [2];
            $cards = [[count($rows), 'Repeat guests']];
        }

        $cards = array_map(fn ($c) => [(string) $c[0], $c[1]], $cards);
        P::send($response, [
            'title' => 'Voucher Analysis — ' . self::VIEWS[$view], 'entry' => 'voucherAnalysis',
            'filters' => [
                ['view', 'View', 'select', self::VIEWS, $view],
                ['from', 'From', 'date', null, $from],
                ['to', 'To', 'date', null, $to],
                ['agent', 'Agent', 'select', ['' => 'All agents'] + $agents, $agentF],
            ],
            'cards' => $cards, 'head' => $head, 'rows' => $rows, 'right' => $right,
            'note' => 'Based on vouchers dated in the period (cancelled ones left out). Money columns are shown only to users who can see the accounts.',
            'csv' => (bool) $request->getQueryParam('csv'), 'csvName' => 'Voucher_Analysis_' . $view,
        ]);
    }
}
