<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\Custom\Hooks\CHotelVoucher\Posting;
use Espo\ORM\EntityManager;

/**
 * Brings vouchers that existed before the agent ledger into it (safe to run again and again):
 *  - every Approved voucher is posted as an invoice to its agent,
 *  - an "Amount Paid" that was typed on a voucher before receipts existed becomes a receipt.
 */
class SeedAccounting implements RebuildAction
{
    public function __construct(
        private EntityManager $entityManager,
        private Posting $posting,
        private VoucherAccounts $accounts,
        private AgentLedger $ledger
    ) {}

    public function process(): void
    {
        try {
            foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->find() as $v) {
                $sell = (string) ($v->get('sellCurrency') ?: 'PKR');
                [$count] = $this->accounts->paymentsNet((string) $v->getId(), $sell);

                if ($count === 0 && (float) $v->get('amountPaid') > 0) {
                    VoucherAccounts::$suspend = true;

                    try {
                        $p = $this->entityManager->getNewEntity('CPayment');
                        $p->set([
                            'paymentType' => 'Receipt',
                            'paymentDate' => $v->get('voucherDate') ?: date('Y-m-d'),
                            'voucherId' => $v->getId(),
                            'amount' => (float) $v->get('amountPaid'),
                            'currency' => $sell,
                            'method' => 'Cash',
                            'description' => 'Amount already marked as paid on the voucher before receipts were introduced',
                        ]);
                        $this->entityManager->saveEntity($p);
                    } finally {
                        VoucherAccounts::$suspend = false;
                    }
                }

                $this->posting->post((string) $v->getId());
            }

            foreach ($this->entityManager->getRDBRepository('CTravelAgent')->find() as $agent) {
                $this->ledger->recalculate((string) $agent->getId());
            }
        } catch (\Throwable $e) {
            error_log('SeedAccounting: ' . $e->getMessage());
        }
    }
}
