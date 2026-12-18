<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * "Amount Paid" typed on the voucher is turned into a real receipt (or refund), so the agent ledger always agrees
 * with the voucher. Runs before the voucher accounts are calculated.
 */
class PaidSync implements BeforeSave
{
    public static int $order = 5;

    public function __construct(private EntityManager $entityManager, private VoucherAccounts $accounts) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->isNew() || !$entity->isAttributeChanged('amountPaid') || VoucherAccounts::$suspend) {
            return;
        }

        $sell = (string) ($entity->get('sellCurrency') ?: 'PKR');
        [, $net] = $this->accounts->paymentsNet((string) $entity->getId(), $sell);
        $diff = round((float) $entity->get('amountPaid') - $net, 2);

        if (abs($diff) < 0.01) {
            return;
        }

        $this->createReceipt($entity, $diff, $sell);
    }

    public function createReceipt(Entity $voucher, float $diff, string $sell): void
    {
        VoucherAccounts::$suspend = true;

        try {
            $p = $this->entityManager->getNewEntity('CPayment');
            $p->set([
                'paymentType' => $diff > 0 ? 'Receipt' : 'Refund',
                'paymentDate' => date('Y-m-d'),
                'voucherId' => $voucher->getId(),
                'amount' => abs($diff),
                'currency' => $sell,
                'method' => 'Cash',
                'description' => 'Entered as "Amount Paid" on the voucher',
            ]);
            $this->entityManager->saveEntity($p);
        } finally {
            VoucherAccounts::$suspend = false;
        }
    }
}
