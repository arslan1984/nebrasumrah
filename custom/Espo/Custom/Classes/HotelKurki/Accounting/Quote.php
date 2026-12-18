<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\ORM\EntityManager;

/**
 * The price breakdown of a voucher: visa (guests x rate), hotels (rate sheet), transport (transport rate list), other services.
 * live() prices what is on the form right now; saved() reads the figures a saved voucher was locked with.
 * Every line is converted to the billing (sell) currency. Nothing is posted here.
 */
class Quote
{
    public function __construct(
        private EntityManager $entityManager,
        private RateBook $rates,
        private VoucherAccounts $accounts,
        private AgentLedger $ledger
    ) {}

    private function line(string $label, string $detail, float $amount, bool $missing = false, string $note = ''): array
    {
        return ['label' => $label, 'detail' => $detail, 'amount' => round($amount, 2), 'missing' => $missing, 'note' => $note];
    }

    /** Sharing rooms (male / female) are sold per bed, everything else per room: [units, word] */
    private function units(string $sharing, $beds, int $rooms): array
    {
        return (in_array($sharing, ['Male Sharing', 'Female Sharing'], true) && (int) $beds > 0) ? [(int) $beds, 'bed'] : [max(1, $rooms), 'room'];
    }

    /** A hotel line whose small text follows the currency shown: "7 nights × 2 beds × 1,200 PKR" */
    private function stayLine(string $label, int $nights, int $units, string $word, float $unitRate, string $cur, float $amount, bool $missing, string $note): array
    {
        $l = $this->line($label, '', $amount, $missing, $note);

        if ($unitRate > 0) {
            $l['meta'] = ['q' => $nights . ' nights × ' . $units . ' ' . $word . ($units === 1 ? '' : 's'), 'unit' => $unitRate, 'cur' => $cur];
            $l['detail'] = $l['meta']['q'] . ' × ' . $this->money($unitRate) . ' ' . $cur;
        } else {
            $l['detail'] = $nights . ' nights × ' . $units . ' ' . $word . ($units === 1 ? '' : 's');
        }

        return $l;
    }

    private function money(float $v): string
    {
        return number_format($v, abs($v - round($v)) < 0.005 ? 0 : 2);
    }

    /** Auto-applied price list lines (visa and other services) that apply to this agent and voucher date. */
    private function serviceRates(string $agentName, string $date, string $package = ''): array
    {
        $out = [];

        foreach ($this->entityManager->getRDBRepository('CServiceRate')->where(['active' => true])->find() as $r) {
            /* visa by nights and the visa + transport package are priced by VisaPricing */
            if ($r->get('visaKind')) {
                continue;
            }

            /* package-only lines (Ziarat) apply to the Visa + Transport + Accommodation package only */
            if ($r->get('packageOnly') && $package !== VisaPricing::PACKAGE) {
                continue;
            }

            /* DUMMY test lines are quoted but never billed (autoApply is off for them) */
            if (!$r->get('autoApply') && stripos((string) $r->get('name'), 'DUMMY') !== 0) {
                continue;
            }

            if ($r->get('customer') && strcasecmp(trim((string) $r->get('customer')), trim($agentName)) !== 0) {
                continue;
            }

            if (($r->get('effectiveFrom') && $date < $r->get('effectiveFrom')) || ($r->get('effectiveTo') && $date > $r->get('effectiveTo'))) {
                continue;
            }

            $out[] = $r;
        }

        return $out;
    }

    /** names compared loosely: "Economy Bus" = "Economy By Bus" = "economy  bus", "Madina (Ziarat)" = "madina ziarat" */
    private function nameKey(string $name): string
    {
        /* HKP21: short and long spellings are the same place (JED APT - MAK HOTEL = JEDDAH AIRPORT - MAKKAH) */
        $name = strtolower(preg_replace('/[^a-z0-9]+/i', ' ', $name));
        $same = ['apt' => 'airport', 'jed' => 'jeddah', 'mak' => 'makkah', 'makka' => 'makkah', 'mecca' => 'makkah', 'mad' => 'madinah', 'med' => 'madinah', 'medina' => 'madinah', 'madina' => 'madinah', 'ziarat' => 'ziyarat', 'ziyara' => 'ziyarat'];
        $words = array_filter(explode(' ', $name), fn($w) => $w !== '' && !in_array($w, ['by', 'the', 'and', 'hotel', 'to'], true));
        $words = array_map(fn($w) => $same[$w] ?? $w, array_values($words));

        if (in_array('ziyarat', $words, true)) {
            sort($words);
        }

        return implode(' ', $words);
    }

    /**
     * Selling price of a transport route from the Transport Rate list: [sell, sellCurrency, cost, costCurrency].
     * A complete route with no rate of its own (e.g. JED-MAK-MED-MAK-JED) is priced leg by leg and the legs are added up;
     * a vehicle with no rate of its own is priced as its usual equivalent (Economy By Bus = Bus, Private Car = Car (4 Pax)).
     */
    public function transportRate(string $route, string $vehicle, string $date, string $agentName, int $pax = 0): ?array
    {
        $perPerson = $this->perPerson($vehicle);
        $vehicles = [$vehicle];
        $alias = ['economy bus' => 'BUS', 'private car' => 'CAR (4 PAX)'][$this->nameKey($vehicle)] ?? null;

        if ($alias) {
            $vehicles[] = $alias;
        }

        foreach ($vehicles as $veh) {
            $r = $this->legRate($route, $veh, $date, $agentName) ?? $this->summedLegs($route, $veh, $date, $agentName);

            if ($r) {
                /* buses are priced per guest (the rate list's per-person rate x guests); cars and other full-charge vehicles at the full vehicle rate */
                if ($perPerson && $r[4] > 0) {
                    return [$r[4] * max(1, $pax), $r[1], $r[5] * max(1, $pax), $r[3], true];
                }

                return [$r[0], $r[1], $r[2], $r[3], false];
            }
        }

        return null;
    }

    /** True when the chosen vehicle is not a full-charge vehicle (a bus): its rate is per guest */
    private function perPerson(string $vehicle): bool
    {
        $found = null;

        foreach ($this->entityManager->getRDBRepository('CTransportType')->find() as $t) {
            if ($this->nameKey((string) $t->get('name')) !== $this->nameKey($vehicle)) {
                continue;
            }

            if (!$found || ($t->get('status') === 'Active' && $found->get('status') !== 'Active')) {
                $found = $t;
            }
        }

        return $found !== null && !$found->get('fullCharges');
    }

    /** JED-MAK-MED-MAK-JED -> Jed Apt - Mak Hotel, Mak Hotel - Med Hotel, Med Hotel - Mak Hotel, Mak Hotel - Jed Apt; every leg must have a rate */
    private function summedLegs(string $route, string $vehicle, string $date, string $agentName): ?array
    {
        $names = ['JED' => 'JED', 'JEDDAH' => 'JED', 'MAK' => 'MAK', 'MAKKAH' => 'MAK', 'MED' => 'MED', 'MADINA' => 'MED', 'MADINAH' => 'MED', 'MADINAA' => 'MED'];
        $stops = [];

        foreach (preg_split('/\s*-\s*/', strtoupper(trim($route))) as $w) {
            $w = trim($w);

            if ($w === '') {
                continue;
            }

            if (!isset($names[$w])) {
                return null;
            }

            $stops[] = $names[$w];
        }

        if (count($stops) < 3) {
            return null;
        }

        $place = fn(string $c, bool $end) => $c === 'JED' ? 'JED APT' : $c . ' HOTEL';
        $sum = [0.0, '', 0.0, '', 0.0, 0.0];

        for ($i = 0; $i < count($stops) - 1; $i++) {
            if ($stops[$i] === $stops[$i + 1]) {
                return null;
            }

            $leg = $this->legRate($place($stops[$i], false) . ' - ' . $place($stops[$i + 1], true), $vehicle, $date, $agentName);

            if (!$leg || ($sum[1] !== '' && ($sum[1] !== $leg[1] || $sum[3] !== $leg[3]))) {
                return null;
            }

            $sum = [$sum[0] + $leg[0], $leg[1], $sum[2] + $leg[2], $leg[3], $sum[4] + $leg[4], $sum[5] + $leg[5]];
        }

        return $sum;
    }

    /** The rate of exactly this route and vehicle */
    private function legRate(string $route, string $vehicle, string $date, string $agentName): ?array
    {
        $best = null;

        foreach ($this->entityManager->getRDBRepository('CTransportRate')->where(['active' => true])->find() as $r) {
            if ($this->nameKey((string) $r->get('routeName')) !== $this->nameKey($route) || $this->nameKey((string) $r->get('vehicleTypeName')) !== $this->nameKey($vehicle)) {
                continue;
            }

            if ($r->get('customer') && strcasecmp(trim((string) $r->get('customer')), trim($agentName)) !== 0) {
                continue;
            }

            if ($date !== '' && (($r->get('effectiveFrom') && $date < $r->get('effectiveFrom')) || ($r->get('effectiveTo') && $date > $r->get('effectiveTo')))) {
                continue;
            }

            if (!$best || ($r->get('customer') && !$best->get('customer'))) {
                $best = $r;
            }
        }

        if (!$best) {
            return null;
        }

        $seats = (int) $best->get('seats');
        $sellPp = (float) $best->get('sellPerPerson') ?: ($seats > 0 ? (float) $best->get('sellRate') / $seats : 0.0);
        $costPp = (float) $best->get('costPerPerson') ?: ($seats > 0 ? (float) $best->get('costRate') / $seats : 0.0);

        return [(float) $best->get('sellRate'), (string) ($best->get('sellCurrency') ?: 'PKR'), (float) $best->get('costRate'), (string) ($best->get('costCurrency') ?: 'SAR'), $sellPp, $costPp];
    }

    private function paxFrom(array $in): int
    {
        $pax = (int) ($in['pax'] ?? 0);

        if ($pax < 1) {
            $rows = json_decode((string) ($in['mutamers'] ?? ''), true);
            $pax = is_array($rows) ? count(array_filter($rows, fn($r) => is_array($r) && trim((string) ($r['name'] ?? $r['passport'] ?? '')) !== '')) : 0;
        }

        return $pax;
    }

    /** @param array<string,mixed> $in agentName, sellCurrency, buyCurrency, packageName, pax, mutamers, voucherDate, accommodation (json), transportRows (json) */
    public function live(array $in): array
    {
        $sell = (string) ($in['sellCurrency'] ?: 'PKR');
        $agentName = trim((string) ($in['agentName'] ?? ''));
        $date = (string) (($in['voucherDate'] ?? '') ?: date('Y-m-d'));
        $pax = $this->paxFrom($in);
        $agent = $this->ledger->agentByName($agentName, false);
        $direct = !$agent || $agent->get('name') === AgentLedger::DIRECT;
        $out = ['currency' => $sell, 'pax' => $pax, 'visa' => [], 'hotel' => [], 'transport' => [], 'other' => []];

        /* visa and other services from the accounts price list */
        foreach ($this->serviceRates($agentName, $date, (string) ($in['packageName'] ?? '')) as $r) {
            $qty = $r->get('perPerson') ? $pax : 1;
            $amt = $this->accounts->convert((float) $r->get('sellRate') * $qty, (string) ($r->get('sellCurrency') ?: 'PKR'), $sell);
            $group = $r->get('chargeType') === 'Visa' ? 'visa' : 'other';

            if ($qty < 1) {
                $out[$group][] = $this->line((string) $r->get('name'), 'Add the guests to price it', 0, true);
            } else {
                $out[$group][] = $this->line((string) $r->get('name'), $qty . ($r->get('perPerson') ? ' guests' : '') . ' × ' . $this->money((float) $r->get('sellRate')) . ' ' . $r->get('sellCurrency'), $amt, $amt <= 0 && (float) $r->get('sellRate') > 0, $amt <= 0 && (float) $r->get('sellRate') > 0 ? 'No exchange rate for ' . $r->get('sellCurrency') . ' → ' . $sell : '');
            }
        }

        /* visa by hotel nights, or the Visa + Transport package */
        $vp = new VisaPricing($this->entityManager);
        $vres = $vp->price($vp->contextFromInput($in));
        $this->addVisaLines($out, $vres, $sell);
        $covered = $vres['covered'];

        /* hotels */
        $acc = json_decode((string) ($in['accommodation'] ?? ''), true);

        foreach (is_array($acc) ? $acc : [] as $row) {
            $name = trim((string) ($row['hotelName'] ?? ''));
            $ci = substr((string) ($row['checkIn'] ?? ''), 0, 10);
            $co = substr((string) ($row['checkOut'] ?? ''), 0, 10);

            if ($name === '' || $ci === '' || $co === '' || $co <= $ci) {
                continue;
            }

            $rooms = max(1, (int) ($row['rooms'] ?? 1));
            [$units, $word] = $this->units((string) ($row['sharing'] ?? ''), $row['beds'] ?? 0, $rooms);
            $nights = (int) round((strtotime($co) - strtotime($ci)) / 86400);
            $label = $name . ' — ' . ($row['roomType'] ?? '');
            $manual = (float) ($row['rateSelling'] ?? 0);

            if ($manual > 0) {
                $out['hotel'][] = $this->stayLine($label . ' (typed rate)', $nights, $units, $word, $manual, $sell, $manual * $nights * $units, false, '');

                continue;
            }

            $hid = $this->rates->hotelIdByName(($row['hotelId'] ?? '') ?: null, $name);
            $stay = $hid && ($row['roomType'] ?? '') !== '' ? $this->rates->stay($hid, 'Selling', $ci, $co, (string) $row['roomType'], [
                'agentId' => $direct ? null : (string) $agent->getId(), 'customerType' => $direct ? 'Direct' : 'Sale Agent',
                'package' => (string) ($in['packageName'] ?? ''), 'meal' => (string) ($row['meal'] ?? 'RO') ?: 'RO',
            ]) : null;

            if (!$stay) {
                $out['hotel'][] = $this->stayLine($label, $nights, $units, $word, 0, $sell, 0, true, ($row['roomType'] ?? '') === '' ? 'Choose the room type' : 'No rate in the rate sheet for these dates');

                continue;
            }

            $total = 0.0;

            foreach ($stay as $n) {
                $total += $this->accounts->convert($n['rate'], $n['currency'], $sell);
            }

            $total *= $units;
            $avg = $total / max(1, $nights * $units);
            $out['hotel'][] = $this->stayLine($label, $nights, $units, $word, $avg, $sell, $total, $total <= 0, $total <= 0 ? 'No exchange rate for the rate currency' : '');
        }

        /* transport */
        $tr = json_decode((string) ($in['transportRows'] ?? ''), true);

        foreach (is_array($tr) ? $tr : [] as $ti => $row) {
            $route = trim((string) ($row['route'] ?? ''));
            $veh = trim((string) ($row['vehicleType'] ?? ''));

            if ($route === '' && $veh === '') {
                continue;
            }

            $label = ($route ?: 'Transport') . ($veh !== '' ? ' — ' . $veh : '');

            if (!empty($covered[$ti])) {
                $out['transport'][] = $this->line($label, 'Included in the Visa + Transport package', 0);

                continue;
            }

            $manual = (float) ($row['priceSelling'] ?? 0);

            if ($manual > 0) {
                $out['transport'][] = $this->line($label, 'typed price', $manual);

                continue;
            }

            $r = $this->transportRate($route, $veh, substr((string) ($row['travelDate'] ?? ''), 0, 10), $agentName, $pax);

            if ($r && ($r[4] ?? false) && $pax < 1) {
                $out['transport'][] = $this->line($label, 'Add the guests to price it', 0, true);

                continue;
            }

            if (!$r) {
                $out['transport'][] = $this->line($label, '', 0, true, $route === '' || $veh === '' ? 'Choose route and type' : 'No rate in the transport rate list');

                continue;
            }

            $amt = $this->accounts->convert($r[0], $r[1], $sell);
            $out['transport'][] = $this->line($label, (($r[4] ?? false) ? $pax . ' guests × ' . $this->money($r[0] / max(1, $pax)) : $this->money($r[0])) . ' ' . $r[1], $amt, $amt <= 0 && $r[0] > 0, $amt <= 0 && $r[0] > 0 ? 'No exchange rate' : '');
        }

        return $this->totals($out);
    }

    /** Visa lines of VisaPricing::price() as price-panel lines, each saying what it is (visa only / visa + transport / nights) */
    private function addVisaLines(array &$out, array $vres, string $sell): void
    {
        foreach ($vres['lines'] as $l) {
            $r = $l['rate'];
            $amt = $this->accounts->convert((float) $r->get('sellRate') * $l['qty'], (string) ($r->get('sellCurrency') ?: 'PKR'), $sell);
            $detail = $l['qty'] . ' guest' . ($l['qty'] === 1 ? '' : 's') . ' × ' . $this->money((float) $r->get('sellRate')) . ' ' . $r->get('sellCurrency');
            $bad = $amt <= 0 && (float) $r->get('sellRate') > 0;
            $out['visa'][] = $this->line($l['label'], $detail, $amt, $bad, $bad ? 'No exchange rate for ' . $r->get('sellCurrency') . ' → ' . $sell : '');
        }

        if ($vres['warning'] !== '') {
            $needsNights = str_contains($vres['warning'], 'hotel stay') || str_contains($vres['warning'], 'No visa rate');
            $out['visa'][] = $this->line($needsNights ? 'Visa' : 'Visa + Transport package', $needsNights ? '' : 'Priced as visa only', 0, $needsNights, $vres['warning']);
        }
    }

    /** The figures of a saved voucher. */
    public function saved(string $id): ?array
    {
        $v = $this->entityManager->getEntityById('CHotelVoucher', $id);

        if (!$v) {
            return null;
        }

        $sell = (string) ($v->get('sellCurrency') ?: 'PKR');
        $out = ['currency' => $sell, 'pax' => (int) $v->get('pax'), 'visa' => [], 'hotel' => [], 'transport' => [], 'other' => [], 'saved' => true];

        $agent = $this->ledger->agentByName((string) $v->get('agentName'), false);
        $direct = !$agent || $agent->get('name') === AgentLedger::DIRECT;

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $id])->order('checkIn')->find() as $s) {
            $amount = (float) $s->get('amountSelling');
            $rate = (float) $s->get('rateSelling');
            $rooms = max(1, (int) $s->get('rooms'));
            [$units, $word] = $this->units((string) $s->get('sharing'), $s->get('beds'), $rooms);
            $nights = (int) $s->get('nights');
            $ci = substr((string) $s->get('checkIn'), 0, 10);
            $co = substr((string) $s->get('checkOut'), 0, 10);

            /* a stay saved before the rate existed is priced from the rate sheet now */
            if ($amount <= 0 && $ci !== '' && $co > $ci && (string) $s->get('roomType') !== '') {
                $hid = $this->rates->hotelIdByName($s->get('hotelId') ? (string) $s->get('hotelId') : null, (string) $s->get('name'));
                $stay = $hid ? $this->rates->stay($hid, 'Selling', $ci, $co, (string) $s->get('roomType'), [
                    'agentId' => $direct ? null : (string) $agent->getId(), 'customerType' => $direct ? 'Direct' : 'Sale Agent',
                    'package' => (string) $v->get('packageName'), 'meal' => (string) ($s->get('meal') ?: 'RO'),
                ]) : null;

                if ($stay) {
                    $total = 0.0;

                    foreach ($stay as $n) {
                        $total += $this->accounts->convert($n['rate'], $n['currency'], $sell);
                    }

                    $amount = $total * $units;
                    $rate = $total / max(1, count($stay));
                }
            }

            $out['hotel'][] = $this->stayLine(trim((string) $s->get('name') . ' — ' . $s->get('roomType'), ' —'), $nights, $units, $word, $rate, $sell, $amount, $amount <= 0, $amount <= 0 ? 'No rate in the rate sheet' : '');
        }

        $vp = new VisaPricing($this->entityManager);
        $vres = $vp->price($vp->contextFromVoucher($v));
        $covered = $vres['covered'];

        foreach ($this->entityManager->getRDBRepository('CTransport')->where(['voucherId' => $id, 'status!=' => 'Cancelled'])->order('travelDate')->find() as $t) {
            if (!empty($covered[$t->getId()])) {
                $out['transport'][] = $this->line(trim((string) ($t->get('route') ?: $t->get('serviceType')) . ' — ' . $t->get('vehicleType'), ' —'), 'Included in the Visa + Transport package', 0);

                continue;
            }

            $price = (float) $t->get('priceSelling');

            if ($price <= 0) {
                $rate = $this->transportRate((string) ($t->get('route') ?: $t->get('serviceType')), (string) $t->get('vehicleType'), substr((string) $t->get('travelDate'), 0, 10), (string) $v->get('agentName'), (int) $v->get('pax'));
                $price = $rate ? $this->accounts->convert($rate[0], $rate[1], $sell) : 0.0;
            }

            $out['transport'][] = $this->line(trim((string) ($t->get('route') ?: $t->get('serviceType')) . ' — ' . $t->get('vehicleType'), ' —'), '', $price, $price <= 0, $price <= 0 ? 'No price' : '');
        }

        foreach ($this->entityManager->getRDBRepository('CCharge')->where(['voucherId' => $id, 'status' => 'Active'])->order('serial')->find() as $c) {
            $amt = $this->accounts->convert((float) $c->get('totalSell'), (string) ($c->get('sellCurrency') ?: $sell), $sell);
            $g = $c->get('chargeType') === 'Visa' ? 'visa' : 'other';
            $out[$g][] = $this->line(trim((string) $c->get('chargeType') . ' ' . $c->get('detail')), (int) $c->get('qty') . ' × ' . $this->money((float) $c->get('sellRate')) . ' ' . $c->get('sellCurrency'), $amt);
        }

        /* a voucher not yet approved shows what the visa will cost */
        if (!$out['visa']) {
            $this->addVisaLines($out, $vres, $sell);
        }

        /* DUMMY test visa / services are shown (never billed) so the final price can be checked before real prices exist */
        if (!$out['visa']) {
            $pax = max(1, (int) $v->get('pax'));

            foreach ($this->serviceRates((string) $v->get('agentName'), (string) ($v->get('voucherDate') ?: date('Y-m-d'))) as $r) {
                if ($r->get('autoApply') || $r->get('chargeType') !== 'Visa') {
                    continue;
                }

                $qty = $r->get('perPerson') ? $pax : 1;
                $out['visa'][] = $this->line((string) $r->get('name'), $qty . ' × ' . $this->money((float) $r->get('sellRate')) . ' ' . $r->get('sellCurrency'), $this->accounts->convert((float) $r->get('sellRate') * $qty, (string) ($r->get('sellCurrency') ?: 'PKR'), $sell), false, 'Test rate — not billed to the agent');
            }
        }

        $out = $this->totals($out);
        $out['paid'] = round((float) $v->get('amountPaid'), 2);
        $out['balance'] = round($out['subtotal'] - $out['paid'], 2);
        $out['status'] = (string) $v->get('status');

        return $out;
    }

    /** Shows the whole breakdown in another currency (PKR / SAR) using the CRM currency rates. */
    public function showIn(array $q, string $to): array
    {
        $from = (string) $q['currency'];

        if ($to === '' || $to === $from || !in_array($to, ['PKR', 'SAR'], true)) {
            return $q;
        }

        $noRate = false;

        foreach (['visa', 'hotel', 'transport', 'other'] as $g) {
            foreach ($q[$g] as &$l) {
                if (!empty($l['meta'])) {
                    $u = $this->accounts->convert((float) $l['meta']['unit'], $from, $to);
                    $l['meta']['unit'] = round($u, 2);
                    $l['meta']['cur'] = $to;
                    $l['detail'] = $l['meta']['q'] . ' × ' . $this->money(round($u, 2)) . ' ' . $to;
                }

                if ($l['amount'] != 0.0) {
                    $c = $this->accounts->convert((float) $l['amount'], $from, $to);

                    if ($c <= 0) {
                        $noRate = true;
                    }

                    $l['amount'] = round($c, 2);
                }
            }

            unset($l);
        }

        $q['currency'] = $to;
        $q = $this->totals($q);

        foreach (['paid', 'balance'] as $k) {
            if (isset($q[$k])) {
                $q[$k] = round($this->accounts->convert((float) $q[$k], $from, $to), 2);
            }
        }

        $q['noRate'] = $noRate;

        return $q;
    }

    private function totals(array $out): array
    {
        $sum = 0.0;

        foreach (['visa', 'hotel', 'transport', 'other'] as $g) {
            $out[$g . 'Total'] = round(array_sum(array_column($out[$g], 'amount')), 2);
            $sum += $out[$g . 'Total'];
        }

        $out['subtotal'] = round($sum, 2);
        $out['missing'] = count(array_filter(array_merge($out['visa'], $out['hotel'], $out['transport'], $out['other']), fn($l) => $l['missing']));

        return $out;
    }
}
