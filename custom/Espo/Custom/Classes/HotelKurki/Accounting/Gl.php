<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * The general ledger (CJournal): double entry, one journal line per account / party / currency.
 * Debit is positive, credit is negative in every "signed" figure here.
 *
 * Nothing is typed by hand. Each business document (voucher, service charge, receipt, supplier payment,
 * opening balance) owns a posting key; reconcile() compares what the key has posted with what the document says now
 * and posts only the difference, so the history stays complete and the books always agree with the documents.
 * Every key is balanced by construction (debits = credits in each currency), so the trial balance always agrees.
 */
class Gl
{
    public static bool $allow = false;

    public const AR = '1200';
    public const CASH = '1100';
    public const BANK = '1110';
    public const AP = '2100';
    public const HOTEL_PAYABLE = '2200';
    public const OPENING_EQUITY = '3000';
    public const COMMISSION = '5500';

    /** HKBUY226: no buying rates are kept, so the cost of a package booking is its selling price less this share (0.10 = 10%) */
    public const BUY_CUT = 0.10;

    /** code => [name, type] */
    public const CHART = [
        '1100' => ['Cash in Hand', 'Asset'],
        '1110' => ['Bank Accounts', 'Asset'],
        '1200' => ['Accounts Receivable – Travel Agents', 'Asset'],
        '2100' => ['Accounts Payable – Suppliers', 'Liability'],
        '2200' => ['Hotel Cost Payable – Own Hotels', 'Liability'],
        '3000' => ['Opening Balance Equity', 'Equity'],
        '3100' => ['Owner Capital', 'Equity'],
        '3200' => ['Owner Drawings', 'Equity'],
        '4100' => ['Hotel Accommodation Sales', 'Income'],
        '4150' => ['Umrah Package Sales', 'Income'],
        '4200' => ['Visa Sales', 'Income'],
        '4300' => ['Transport Sales', 'Income'],
        '4400' => ['Other Services Sales', 'Income'],
        '4500' => ['Flight Ticket Sales', 'Income'],
        '4900' => ['Other Income', 'Income'],
        '5100' => ['Hotel Accommodation Cost', 'Expense'],
        '5150' => ['Umrah Package Cost', 'Expense'],
        '5200' => ['Visa Cost', 'Expense'],
        '5300' => ['Transport Cost', 'Expense'],
        '5400' => ['Other Services Cost', 'Expense'],
        '5450' => ['Flight Ticket Cost', 'Expense'],
        '5350' => ['Transport Trip Expenses', 'Expense'],
        '5500' => ['Agent Commission', 'Expense'],
        '5600' => ['Office Rent', 'Expense'],
        '5610' => ['Staff Salaries', 'Expense'],
        '5620' => ['Electricity, Water & Internet', 'Expense'],
        '5630' => ['Telephone & Communication', 'Expense'],
        '5640' => ['Bank Charges', 'Expense'],
        '5650' => ['Marketing & Advertising', 'Expense'],
        '5660' => ['Office Travel & Fuel', 'Expense'],
        '5690' => ['Other Office Expenses', 'Expense'],
    ];

    /** Accounts offered on the Office Expenses form (code => name). */
    public const EXPENSE_ACCOUNTS = ['5600', '5610', '5620', '5630', '5640', '5650', '5660', '5690'];

    /** @var array<string,string> */
    private array $names = [];
    private bool $chartReady = false;

    public function __construct(private EntityManager $entityManager, private AgentLedger $ledger) {}

    /** Creates the chart of accounts when it is not there yet. */
    public function ensureChart(): void
    {
        if ($this->chartReady) {
            return;
        }

        $have = [];

        foreach ($this->entityManager->getRDBRepository('CAccount')->find() as $a) {
            $have[(string) $a->get('code')] = (string) $a->get('name');
        }

        foreach (self::CHART as $code => [$name, $type]) {
            if (!isset($have[$code])) {
                $a = $this->entityManager->getNewEntity('CAccount');
                $a->set(['code' => $code, 'name' => $name, 'accountType' => $type, 'isSystem' => true, 'active' => true]);
                $this->entityManager->saveEntity($a);
                $have[$code] = $name;
            }
        }

        $this->names = $have;
        $this->chartReady = true;
    }

    public function accountName(string $code): string
    {
        $this->ensureChart();

        return $this->names[$code] ?? (self::CHART[$code][0] ?? $code);
    }

    /** Line helper: [code, partyType, partyId, partyName, currency, signed] */
    public static function line(string $code, string $currency, float $signed, string $partyType = '', string $partyId = '', string $partyName = ''): array
    {
        return [$code, $partyType, $partyId, $partyName, $currency, round($signed, 2)];
    }

    /**
     * @param array<int,array> $desired lines made with line()
     * @param array<string,mixed> $meta date, narration, voucherId, voucherName
     */
    public function reconcile(string $key, array $desired, array $meta): void
    {
        $this->ensureChart();

        $want = [];

        foreach ($desired as $l) {
            [$code, $pt, $pid, $pname, $cur, $signed] = $l;
            $k = implode('|', [$code, $pt, $pid, $cur]);
            $want[$k] ??= ['code' => $code, 'pt' => $pt, 'pid' => $pid, 'pname' => $pname, 'cur' => $cur, 'amt' => 0.0];
            $want[$k]['amt'] += $signed;
        }

        $have = [];
        $existing = 0;

        foreach ($this->entityManager->getRDBRepository('CJournal')->where(['postingKey' => $key])->find() as $row) {
            $existing++;
            $k = implode('|', [$row->get('accountCode'), $row->get('partyType'), $row->get('partyId'), $row->get('currency')]);
            $have[$k] ??= ['code' => $row->get('accountCode'), 'pt' => $row->get('partyType'), 'pid' => $row->get('partyId'), 'pname' => $row->get('partyName'), 'cur' => $row->get('currency'), 'amt' => 0.0];
            $have[$k]['amt'] += (float) $row->get('debit') - (float) $row->get('credit');
        }

        $keys = array_unique(array_merge(array_keys($want), array_keys($have)));
        $serial = null;

        foreach ($keys as $k) {
            $w = $want[$k]['amt'] ?? 0.0;
            $h = $have[$k]['amt'] ?? 0.0;
            $diff = round($w - round($h, 2), 2);

            if (abs($diff) < 0.005) {
                continue;
            }

            $src = $want[$k] ?? $have[$k];
            $serial = $this->nextSerial();
            $note = (string) ($meta['narration'] ?? '');

            if ($existing > 0) {
                $note .= ($note !== '' ? ' — ' : '') . 'revised';
            }

            $e = $this->entityManager->getNewEntity('CJournal');
            $e->set([
                'serial' => $serial,
                'name' => 'GL-' . str_pad((string) $serial, 7, '0', STR_PAD_LEFT),
                'entryDate' => ($existing === 0 ? ($meta['date'] ?? null) : null) ?: date('Y-m-d'),
                'accountCode' => $src['code'],
                'accountName' => $this->accountName((string) $src['code']),
                'partyType' => $src['pt'],
                'partyId' => $src['pid'],
                'partyName' => mb_substr((string) $src['pname'], 0, 150),
                'currency' => $src['cur'],
                'debit' => $diff > 0 ? $diff : 0,
                'credit' => $diff < 0 ? -$diff : 0,
                'narration' => mb_substr($note, 0, 400),
                'postingKey' => $key,
                'voucherId' => $meta['voucherId'] ?? null,
                'voucherName' => $meta['voucherName'] ?? null,
            ]);

            self::$allow = true;

            try {
                $this->entityManager->saveEntity($e);
            } finally {
                self::$allow = false;
            }

        }
    }

    private function nextSerial(): int
    {
        return \Espo\Custom\Classes\HotelKurki\Series::next($this->entityManager, 'gl');
    }

    /* ------------------------------------------------------------------ documents */

    /** Hotel stays and transport of an Approved voucher: sales, cost, the receivable and the agent's commission. */
    public function voucher(string $id, bool $removed = false): void
    {
        $v = $this->entityManager->getEntityById('CHotelVoucher', $id);

        if (!$v) {
            return;
        }

        $agent = $this->ledger->agentByName((string) $v->get('agentName'));
        $on = !$removed && $v->get('status') === 'Approved';
        $sell = (string) ($v->get('sellCurrency') ?: 'PKR');
        $buy = (string) ($v->get('buyCurrency') ?: 'SAR');
        $hs = $hc = $ts = $tc = 0.0;

        if ($on) {
            foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $id])->find() as $s) {
                $hs += (float) $s->get('amountSelling');
                $hc += (float) $s->get('amountBuying');
            }

            foreach ($this->entityManager->getRDBRepository('CTransport')->where(['voucherId' => $id, 'status!=' => 'Cancelled'])->find() as $t) {
                $ts += (float) $t->get('priceSelling');
                $tc += (float) $t->get('costBuying');
            }
        }

        $aid = $agent ? (string) $agent->getId() : '';
        $an = $agent ? (string) $agent->get('name') : '';
        $meta = [
            'date' => $v->get('voucherDate') ?: date('Y-m-d'),
            'voucherId' => $id, 'voucherName' => (string) $v->get('name'),
            'narration' => 'Voucher ' . $v->get('name') . ' — ' . trim((string) $v->get('familyHead')),
        ];

        $this->reconcile('V:' . $id, [
            self::line(self::AR, $sell, $hs + $ts, 'Agent', $aid, $an),
            self::line('4100', $sell, -$hs),
            self::line('4300', $sell, -$ts),
            self::line('5100', $buy, $hc),
            self::line(self::HOTEL_PAYABLE, $buy, -$hc, 'Hotel', '', 'Own hotels'),
            self::line('5300', $buy, $tc),
            self::line(self::AP, $buy, -$tc, 'Supplier', '', trim((string) $v->get('transporterName')) ?: 'Transporter'),
        ], $meta);

        /* commission accrued on the hotel selling, taken off what the agent owes */
        $rate = $agent ? (float) $agent->get('commissionRate') : 0.0;
        $com = $on ? round($hs * $rate / 100, 2) : 0.0;

        $this->reconcile('K:' . $id, [
            self::line(self::COMMISSION, $sell, $com, 'Agent', $aid, $an),
            self::line(self::AR, $sell, -$com, 'Agent', $aid, $an),
        ], ['narration' => 'Commission ' . $rate . '% on ' . $v->get('name')] + $meta);

        if ($agent) {
            $this->ledger->reconcile('COM:' . $id, $aid, $sell, -$com, ['kind' => 'commission', 'date' => $meta['date'], 'voucherId' => $id, 'narration' => 'Commission ' . $rate . '% on hotel selling of ' . $v->get('name')]);
        }
    }

    /**
     * An Umrah package booking. Ticket is PKR; visa, hotels and ziarat are SAR.
     * Confirmed = sale to the agent in both currencies with the matching cost payable; Cancelled / Expired takes it all back out.
     */
    public function packageBooking(string $id): void
    {
        $b = $this->entityManager->getEntityById('CPackageBooking', $id);

        if (!$b) {
            return;
        }

        $pkg = $b->get('packageId') ? $this->entityManager->getEntityById('CPackage', (string) $b->get('packageId')) : null;
        $on = $b->get('status') === 'Confirmed';
        $salePkr = $on ? (float) $b->get('totalPkr') : 0.0;
        $saleSar = $on ? (float) $b->get('totalSar') : 0.0;
        $costPkr = 0.0;
        $costSar = 0.0;

        if ($on && $pkg) {
            $pax = json_decode((string) $b->get('passengers'), true);

            foreach (is_array($pax) ? $pax : [] as $p) {
                $room = in_array($p['room'] ?? '', ['Sharing', 'Quad', 'Triple', 'Double'], true) ? $p['room'] : 'Sharing';
                $t = (string) ($p['type'] ?? 'Adult');
                $pre = $t === 'Child' ? 'child' : 'adult';

                if ($t === 'Infant') {
                    $costPkr += (float) $pkg->get('infantTicket');
                    $costSar += (float) $pkg->get('infantVisa');
                    continue;
                }

                $costPkr += (float) $pkg->get($pre . 'Ticket');

                foreach (['Visa', 'Mk' . $room, 'Md' . $room, 'MkZiarat', 'MdZiarat'] as $k) {
                    $costSar += (float) $pkg->get($pre . $k);
                }
            }
        }

        $agent = $this->ledger->agentByName((string) $b->get('agentName') ?: null);
        $aid = $agent ? (string) $agent->getId() : (string) $b->get('agentId');
        $an = $agent ? (string) $agent->get('name') : (string) $b->get('agentName');
        $date = $b->get('confirmedAt') ? substr((string) $b->get('confirmedAt'), 0, 10) : date('Y-m-d');
        /* HKBUY226 */
        $costPkr = $on ? round($salePkr * (1 - self::BUY_CUT), 2) : 0.0;
        $costSar = $on ? round($saleSar * (1 - self::BUY_CUT), 2) : 0.0;
        $narr = 'Umrah package booking ' . $b->get('name') . ' — ' . ($pkg ? $pkg->get('name') : '') . ' (' . (int) $b->get('seats') . ' pax)';

        /* bookings made before the PKR / SAR split were posted under the plain key: take that out */
        $this->ledger->reconcile('PKB:' . $id, $aid, 'PKR', 0.0, ['kind' => 'invoice', 'date' => $date, 'narration' => $narr . ' — re-posted in PKR + SAR']);
        $this->ledger->reconcile('PKB:' . $id . ':PKR', $aid, 'PKR', $salePkr, ['kind' => 'invoice', 'date' => $date, 'narration' => $narr . ' — ticket']);
        $this->ledger->reconcile('PKB:' . $id . ':SAR', $aid, 'SAR', $saleSar, ['kind' => 'invoice', 'date' => $date, 'narration' => $narr . ' — visa, hotels & ziarat']);

        $this->reconcile('PKB:' . $id, [
            self::line(self::AR, 'PKR', $salePkr, 'Agent', $aid, $an),
            self::line('4150', 'PKR', -$salePkr),
            self::line(self::AR, 'SAR', $saleSar, 'Agent', $aid, $an),
            self::line('4150', 'SAR', -$saleSar),
            self::line('5150', 'PKR', $costPkr),
            self::line(self::AP, 'PKR', -$costPkr, 'Supplier', '', 'Umrah package suppliers'),
            self::line('5150', 'SAR', $costSar),
            self::line(self::AP, 'SAR', -$costSar, 'Supplier', '', 'Umrah package suppliers'),
        ], ['date' => $date, 'narration' => $narr]);
    }

    /** A service charge (visa, insurance ...) against a voucher, billed to the agent and costed to the supplier. */
    public function charge(string $id, bool $removed = false): void
    {
        $c = $this->entityManager->getEntityById('CCharge', $id);

        if (!$c) {
            return;
        }

        $v = $c->get('voucherId') ? $this->entityManager->getEntityById('CHotelVoucher', (string) $c->get('voucherId')) : null;
        $on = !$removed && $v && $v->get('status') === 'Approved' && $c->get('status') === 'Active';
        $agent = $v ? $this->ledger->agentByName((string) $v->get('agentName')) : null;
        $type = (string) $c->get('chargeType');
        [$inc, $exp] = match ($type) {
            'Visa' => ['4200', '5200'],
            'Transport' => ['4300', '5300'],
            default => ['4400', '5400'],
        };

        $sc = (string) ($c->get('sellCurrency') ?: 'PKR');
        $cc = (string) ($c->get('costCurrency') ?: 'SAR');
        $ts = $on ? (float) $c->get('totalSell') : 0.0;
        $tc = $on ? (float) $c->get('totalCost') : 0.0;
        $aid = $agent ? (string) $agent->getId() : '';
        $an = $agent ? (string) $agent->get('name') : '';
        $vn = $v ? (string) $v->get('name') : '';
        $narr = $type . ' ×' . (int) $c->get('qty') . ($c->get('detail') ? ' ' . $c->get('detail') : '') . ' — ' . $vn;

        if ($agent) {
            $this->ledger->reconcile('CHG:' . $id, $aid, $sc, $ts, ['kind' => 'invoice', 'date' => $c->get('chargeDate') ?: date('Y-m-d'), 'voucherId' => $v ? $v->getId() : null, 'narration' => $narr . ' (' . $c->get('name') . ')']);
        }

        $this->reconcile('C:' . $id, [
            self::line(self::AR, $sc, $ts, 'Agent', $aid, $an),
            self::line($inc, $sc, -$ts),
            self::line($exp, $cc, $tc),
            self::line(self::AP, $cc, -$tc, 'Supplier', (string) $c->get('supplierId'), (string) ($c->get('supplierName') ?: 'Supplier not assigned')),
        ], ['date' => $c->get('chargeDate') ?: date('Y-m-d'), 'voucherId' => $v ? $v->getId() : null, 'voucherName' => $vn, 'narration' => $narr]);

        $this->supplierBalance((string) $c->get('supplierId'));
    }

    /** Receipt / refund of an agent through cash or bank. */
    public function payment(Entity $p, bool $removed = false): void
    {
        $on = !$removed && $p->get('status') === 'Posted';
        $amt = $on ? (float) $p->get('amount') : 0.0;
        $refund = $p->get('paymentType') === 'Refund';
        $cur = (string) ($p->get('currency') ?: 'PKR');
        $cash = $p->get('method') === 'Cash' ? self::CASH : self::BANK;
        $aid = (string) $p->get('agentId');
        $v = $p->get('voucherId') ? $this->entityManager->getEntityById('CHotelVoucher', (string) $p->get('voucherId')) : null;
        $sign = $refund ? -1 : 1; // receipt: Dr cash / Cr receivable

        $this->reconcile('P:' . $p->getId(), [
            self::line($cash, $cur, $sign * $amt),
            self::line(self::AR, $cur, -$sign * $amt, 'Agent', $aid, (string) $p->get('agentName')),
        ], [
            'date' => $p->get('paymentDate'), 'voucherId' => $v ? $v->getId() : null, 'voucherName' => $v ? (string) $v->get('name') : null,
            'narration' => ($refund ? 'Refund ' : 'Receipt ') . $p->get('name') . ' (' . $p->get('method') . ')',
        ]);
    }

    /** Payment made to a supplier. */
    public function supplierPayment(Entity $p, bool $removed = false): void
    {
        $on = !$removed && $p->get('status') === 'Posted';
        $amt = $on ? (float) $p->get('amount') : 0.0;
        $cur = (string) ($p->get('currency') ?: 'SAR');
        $cash = $p->get('method') === 'Cash' ? self::CASH : self::BANK;

        $this->reconcile('SP:' . $p->getId(), [
            self::line(self::AP, $cur, $amt, 'Supplier', (string) $p->get('supplierId'), (string) $p->get('supplierName')),
            self::line($cash, $cur, -$amt),
        ], ['date' => $p->get('paymentDate'), 'narration' => 'Payment ' . $p->get('name') . ' to ' . $p->get('supplierName') . ' (' . $p->get('method') . ')']);

        $this->supplierBalance((string) $p->get('supplierId'));
    }

    /** Balance brought forward. $weOwe > 0: we owe them. */
    public function openingSupplier(Entity $s): void
    {
        foreach (['PKR' => 'openingBalancePkr', 'SAR' => 'openingBalanceSar'] as $cur => $f) {
            $amt = (float) $s->get($f);
            $this->reconcile('SOPEN:' . $s->getId() . ':' . $cur, [
                self::line(self::AP, $cur, -$amt, 'Supplier', (string) $s->getId(), (string) $s->get('name')),
                self::line(self::OPENING_EQUITY, $cur, $amt),
            ], ['date' => $s->get('openingDate') ?: date('Y-m-d'), 'narration' => 'Balance brought forward — ' . $s->get('name')]);
        }

        $this->supplierBalance((string) $s->getId());
    }

    public function openingAgent(Entity $a): void
    {
        foreach (['PKR' => 'openingBalancePkr', 'SAR' => 'openingBalanceSar'] as $cur => $f) {
            $amt = (float) $a->get($f);
            $this->reconcile('AOPEN:' . $a->getId() . ':' . $cur, [
                self::line(self::AR, $cur, $amt, 'Agent', (string) $a->getId(), (string) $a->get('name')),
                self::line(self::OPENING_EQUITY, $cur, -$amt),
            ], ['date' => $a->get('openingDate') ?: date('Y-m-d'), 'narration' => 'Balance brought forward — ' . $a->get('name')]);
        }
    }

    /**
     * A flight group (ticket) booking. Confirmed = sale to the agent in PKR with the seat cost owed to the airline / group supplier;
     * Cancelled / Expired / On Hold takes it back out. The receipt (what the agent has paid) is posted as an ordinary receipt.
     */
    public function groupBooking(string $id): void
    {
        $b = $this->entityManager->getEntityById('CGroupBooking', $id);

        if (!$b) {
            return;
        }

        $grp = $b->get('groupId') ? $this->entityManager->getEntityById('CAirGroup', (string) $b->get('groupId')) : null;
        $on = $b->get('status') === 'Confirmed';
        $sale = $on ? (float) $b->get('totalAmount') : 0.0;
        $cost = $on && $grp ? round((float) $grp->get('purchasePrice') * (int) $b->get('seats'), 2) : 0.0;
        $agent = $this->ledger->agentByName((string) $b->get('agentName') ?: null);
        $aid = $agent ? (string) $agent->getId() : (string) $b->get('agentId');
        $an = $agent ? (string) $agent->get('name') : (string) $b->get('agentName');
        $date = $b->get('confirmedAt') ? substr((string) $b->get('confirmedAt'), 0, 10) : date('Y-m-d');
        $txt = static function ($rec, string $f): string {
            $n = $rec->get($f . 'Name');

            if (is_string($n) && $n !== '') {
                return $n;
            }

            $v = $rec->get($f);

            return is_scalar($v) ? (string) $v : '';
        };
        $narr = 'Flight group booking ' . $b->get('name') . ' — ' . ($grp ? trim($grp->get('name') . ' ' . $txt($grp, 'route')) : '') . ' (' . (int) $b->get('seats') . ' seat(s))';

        $this->ledger->reconcile('GBK:' . $id, $aid, 'PKR', $sale, ['kind' => 'invoice', 'date' => $date, 'narration' => $narr]);

        $this->reconcile('GBK:' . $id, [
            self::line(self::AR, 'PKR', $sale, 'Agent', $aid, $an),
            self::line('4500', 'PKR', -$sale),
            self::line('5450', 'PKR', $cost),
            self::line(self::AP, 'PKR', -$cost, 'Supplier', '', trim(($grp ? $txt($grp, 'airline') : '') ?: 'Airline') . ' (flight groups)'),
        ], ['date' => $date, 'narration' => $narr]);
    }

    /** An unexpected trip cost (fuel, tyre ...) added from the Transport Board: expense in SAR, paid from cash in hand. */
    public function tripExpense(string $id, bool $removed = false): void
    {
        $x = $this->entityManager->getEntityById('CTripExpense', $id);

        if (!$x) {
            if ($removed) {
                $this->reconcile('TE:' . $id, [self::line('5350', 'SAR', 0.0), self::line(self::CASH, 'SAR', 0.0)], ['date' => date('Y-m-d'), 'narration' => 'Trip expense removed']);
            }

            return;
        }

        $amt = $removed ? 0.0 : (float) $x->get('amount');
        $trip = $x->get('tripId') ? $this->entityManager->getEntityById('CTransportTrip', (string) $x->get('tripId')) : null;

        $this->reconcile('TE:' . $id, [
            self::line('5350', 'SAR', $amt),
            self::line(self::CASH, 'SAR', -$amt),
        ], [
            'date' => $x->get('expenseDate') ?: date('Y-m-d'),
            'narration' => 'Trip expense — ' . trim((string) $x->get('expenseType')) . ($trip ? ' (' . $trip->get('name') . ' ' . (is_scalar($trip->get('route')) ? $trip->get('route') : '') . ')' : '') . ($x->get('note') ? ' — ' . $x->get('note') : ''),
        ]);
    }

    /** What we owe a supplier (positive) in each currency, kept on the supplier. */
    public function supplierBalance(string $supplierId): void
    {
        $s = $supplierId ? $this->entityManager->getEntityById('CSupplier', $supplierId) : null;

        if (!$s) {
            return;
        }

        $b = ['PKR' => 0.0, 'SAR' => 0.0];

        foreach ($this->entityManager->getRDBRepository('CJournal')->where(['partyType' => 'Supplier', 'partyId' => $supplierId, 'accountCode' => self::AP])->find() as $r) {
            $b[(string) $r->get('currency')] = ($b[(string) $r->get('currency')] ?? 0.0) + (float) $r->get('credit') - (float) $r->get('debit');
        }

        if (round((float) $s->get('balancePkr'), 2) !== round($b['PKR'], 2) || round((float) $s->get('balanceSar'), 2) !== round($b['SAR'], 2)) {
            $s->set(['balancePkr' => round($b['PKR'], 2), 'balanceSar' => round($b['SAR'], 2)]);
            $this->entityManager->saveEntity($s, ['skipHooks' => true]);
        }
    }
}
