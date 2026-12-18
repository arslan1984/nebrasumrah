<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Utils\Config;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Accounts of a Travel Voucher (CHotelVoucher), always calculated from its hotel lines (CVoucherStay).
 * Two currencies are supported (PKR and SAR):
 *
 *   sell currency  = what the agent is billed in      (default PKR)
 *   buy currency   = what the hotels are paid in      (default SAR)
 *
 *   total selling  = sum of selling rate x rooms x nights   (in the sell currency)
 *   total buying   = sum of buying rate  x rooms x nights   (in the buy currency)
 *   profit         = total selling - total buying converted to the sell currency
 *   paid / balance = in the sell currency
 *
 * Profit and balance are also shown in PKR and in SAR. The exchange rates are the ones entered in
 * Administration > Currency (Currency Rates), so one rate table serves the whole CRM.
 * A Cancelled voucher charges nothing (totals 0, balance = - amount paid).
 */
class VoucherAccounts
{
    /** true while stays are being removed or synced in bulk (the voucher is refreshed once afterwards) */
    public static bool $suspend = false;

    public function __construct(private EntityManager $entityManager, private Config $config) {}

    /** Converts an amount between currencies using the CRM currency rates (base currency has rate 1). */
    /** HKR50: the document date the conversion is for (null = today) */
    public ?string $asOf = null;

    public function convert(float $amount, string $from, string $to): float
    {
        if ($from === $to || $amount == 0.0) {
            return $amount;
        }

        /* HKR50: SAR <-> PKR use the dated exchange rate (Price Rates > SAR Exchange Rate) */
        $dated = \Espo\Custom\Classes\HotelKurki\Accounting\ExchangeRates::pair($this->config, $from, $to, $this->asOf);

        if ($dated !== null) {
            return $amount * $dated;
        }

        $base = (string) ($this->config->get('baseCurrency') ?: 'USD');
        $rates = (array) ($this->config->get('currencyRates') ?: []);

        $rate = function (string $code) use ($base, $rates): float {
            return $code === $base ? 1.0 : (float) ($rates[$code] ?? 0);
        };

        $rf = $rate($from);
        $rt = $rate($to);

        if ($rf <= 0 || $rt <= 0) {
            return 0.0; // no exchange rate entered yet
        }

        return $amount * $rf / $rt;
    }

    /** Recalculates the voucher entity in memory (does not save). An existing voucher uses the rate of the day it was created. */
    public function compute(Entity $voucher): void
    {
        $prev = $this->asOf;
        $this->asOf = (!$voucher->isNew() && $voucher->get('createdAt')) ? substr((string) $voucher->get('createdAt'), 0, 10) : null;

        try {
            $this->computeInner($voucher);
        } finally {
            $this->asOf = $prev;
        }
    }

    private function computeInner(Entity $voucher): void
    {
        $sell = (string) ($voucher->get('sellCurrency') ?: 'PKR');
        $buy = (string) ($voucher->get('buyCurrency') ?: 'SAR');

        $selling = 0.0;
        $buying = 0.0;
        $nights = 0;
        $seenStays = [];
        $cities = [];
        $lines = [];

        if (!$voucher->isNew()) {
            foreach ($this->stays((string) $voucher->getId()) as $stay) {
                $selling += (float) $stay->get('amountSelling');
                $buying += (float) $stay->get('amountBuying');
                /* the same hotel and dates split into several lines (family / male / female sharing rooms) is ONE stay: nights are counted once */
                $stayKey = mb_strtolower((string) ($stay->get('hotelId') ?: $stay->get('name'))) . '|' . $stay->get('checkIn') . '|' . $stay->get('checkOut');

                if (!isset($seenStays[$stayKey])) {
                    $seenStays[$stayKey] = true;
                    $nights += (int) $stay->get('nights');

                    if ($stay->get('city') && $stay->get('city') !== 'Self') {
                        $cities[] = $stay->get('city') . ' ' . (int) $stay->get('nights') . 'N';
                    }
                }

                $lines[] = trim(($stay->get('city') ? $stay->get('city') . ' — ' : '') . $stay->get('name')
                    . ' (' . ($stay->get('checkIn') ? date('d-m-y', strtotime((string) $stay->get('checkIn'))) : '') . ' → '
                    . ($stay->get('checkOut') ? date('d-m-y', strtotime((string) $stay->get('checkOut'))) : '') . ', ' . (int) $stay->get('nights') . ' nights)');
            }

            /* transport services (a cancelled service is not charged) */
            foreach ($this->entityManager->getRDBRepository('CTransport')->where(['voucherId' => $voucher->getId(), 'status!=' => 'Cancelled'])->find() as $t) {
                $selling += (float) $t->get('priceSelling');
                $buying += (float) $t->get('costBuying');
            }

            if (!$voucher->isAttributeChanged('transportRows')) {
                $voucher->set('transportRows', $this->transportJson((string) $voucher->getId()));
            }

            if (!$voucher->isAttributeChanged('accommodation')) {
                $voucher->set('accommodation', $this->stayJson((string) $voucher->getId()));
            }
        }

        $paid = (float) $voucher->get('amountPaid');

        /* receipts / refunds are the source of the paid amount (the old typed amount is kept only while no receipt exists) */
        if (!$voucher->isNew()) {
            [$count, $net] = $this->paymentsNet((string) $voucher->getId(), $sell);

            if ($count > 0) {
                $paid = $net;
            }
        }
        $cancelled = $voucher->get('status') === 'Cancelled';

        if ($cancelled) {
            $selling = 0.0;
            $buying = 0.0;
        }

        $buyInSell = $this->convert($buying, $buy, $sell);
        $profit = $selling - $buyInSell;
        $balance = $selling - $paid;

        $voucher->set([
            'sellCurrency' => $sell, 'buyCurrency' => $buy,
            'totalSelling' => $selling, 'totalSellingCurrency' => $sell,
            'totalBuying' => $buying, 'totalBuyingCurrency' => $buy,
            'profit' => $profit, 'profitCurrency' => $sell,
            'amountPaid' => $paid, 'amountPaidCurrency' => $sell,
            'balance' => $balance, 'balanceCurrency' => $sell,
            'profitPkr' => $this->convert($profit, $sell, 'PKR'), 'profitPkrCurrency' => 'PKR',
            'profitSar' => $this->convert($profit, $sell, 'SAR'), 'profitSarCurrency' => 'SAR',
            'balancePkr' => $this->convert($balance, $sell, 'PKR'), 'balancePkrCurrency' => 'PKR',
            'balanceSar' => $this->convert($balance, $sell, 'SAR'), 'balanceSarCurrency' => 'SAR',
            'totalNights' => $nights,
            'sector' => implode(' → ', $cities),
            'hotelsSummary' => implode("\n", $lines),
        ]);

        if ($cancelled) {
            $status = $paid > 0 ? 'Refund Due' : 'Unpaid';
        } elseif ($selling <= 0 || $paid <= 0) {
            $status = 'Unpaid';
        } elseif ($paid >= $selling) {
            $status = 'Paid';
        } else {
            $status = 'Partially';
        }

        $voucher->set('paymentStatus', $status);

        /* only an Approved voucher is posted to the accounts: Draft and Pending are not, a Cancelled one is reversed */
        $voucher->set('posted', $voucher->get('status') === 'Approved');
    }

    /**
     * Receipts less refunds of a voucher, in the voucher's sell currency.
     *
     * @return array{0: int, 1: float} number of posted receipts / refunds and the net amount
     */
    public function paymentsNet(string $voucherId, string $sell): array
    {
        $count = 0;
        $net = 0.0;

        foreach ($this->entityManager->getRDBRepository('CPayment')->where(['voucherId' => $voucherId, 'status' => 'Posted'])->find() as $p) {
            $count++;
            $amount = $this->convert((float) $p->get('amount'), (string) ($p->get('currency') ?: $sell), $sell);
            $net += $p->get('paymentType') === 'Refund' ? -$amount : $amount;
        }

        return [$count, round($net, 2)];
    }

    /** @return iterable<Entity> */
    private function stays(string $voucherId): iterable
    {
        return $this->entityManager->getRDBRepository('CVoucherStay')
            ->where(['voucherId' => $voucherId])->order('checkIn')->find();
    }

    /** The hotel lines as JSON rows for the Accommodation table of the voucher form. */
    private function stayJson(string $voucherId): string
    {
        $rows = [];

        foreach ($this->stays($voucherId) as $s) {
            $rows[] = [
                'id' => $s->getId(), 'hotelId' => (string) $s->get('hotelId'), 'hotelName' => (string) $s->get('name'),
                'city' => (string) $s->get('city'), 'hotelNote' => (string) $s->get('description'), 'brn' => (string) $s->get('brn'), 'view' => (string) $s->get('view'), 'meal' => (string) $s->get('meal'),
                'confirmationNo' => (string) $s->get('confirmationNo'), 'roomNumbers' => (string) $s->get('roomNumbers'), 'inHouse' => (bool) $s->get('inHouse'), 'roomType' => (string) $s->get('roomType'),
                'rooms' => (int) $s->get('rooms'), 'sharing' => (string) $s->get('sharing'), 'beds' => (int) $s->get('beds') ?: '', 'checkIn' => (string) $s->get('checkIn'), 'checkOut' => (string) $s->get('checkOut'),
                'rateSelling' => (float) $s->get('rateSelling') ?: '', 'rateBuying' => (float) $s->get('rateBuying') ?: '',
            ];
        }

        return $rows ? json_encode($rows, JSON_UNESCAPED_UNICODE) : '';
    }

    /** The transport services as JSON rows for the Transport table of the voucher form. */
    public function transportJson(string $voucherId): string
    {
        return VoucherTransports::rowsOf($this->entityManager, $voucherId);
    }

    /** Recalculates and saves the voucher with the given id (called when a hotel line changes). */
    public function refresh(?string $voucherId): void
    {
        if (!$voucherId || self::$suspend) {
            return;
        }

        $voucher = $this->entityManager->getEntityById('CHotelVoucher', $voucherId);

        if ($voucher) {
            $this->compute($voucher);
            $this->entityManager->saveEntity($voucher);
        }
    }
}
