<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Posts the voucher to its agent's ledger: an Approved voucher is an invoice for its total selling amount.
 * Draft / Pending post nothing, a Cancelled voucher (or a deleted one) is taken out with a credit note,
 * and any later change of the amount posts only the difference.
 */
class Posting implements AfterSave, BeforeRemove
{
    public static int $order = 20;

    public function __construct(
        private EntityManager $entityManager,
        private AgentLedger $ledger,
        private VoucherAccounts $accounts,
        private PaidSync $paidSync
    ) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        /* the money typed while creating the voucher */
        if ($entity->isNew() && (float) $entity->get('amountPaid') > 0 && !VoucherAccounts::$suspend) {
            [$count] = $this->accounts->paymentsNet((string) $entity->getId(), (string) ($entity->get('sellCurrency') ?: 'PKR'));

            if ($count === 0) {
                $this->paidSync->createReceipt($entity, (float) $entity->get('amountPaid'), (string) ($entity->get('sellCurrency') ?: 'PKR'));
                $this->accounts->refresh((string) $entity->getId());
            }
        }

        $this->post((string) $entity->getId());
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        $agent = $this->ledger->agentByName((string) $entity->get('agentName'));

        if ($agent) {
            $this->ledger->reconcile('INV:' . $entity->getId(), $agent->getId(), (string) ($entity->get('sellCurrency') ?: 'PKR'), 0.0, ['kind' => 'invoice', 'voucherId' => $entity->getId(), 'narration' => 'Voucher ' . $entity->get('name') . ' deleted']);
        }

        /* receipts of a deleted voucher stay on the agent's account as money on account */
        foreach ($this->entityManager->getRDBRepository('CPayment')->where(['voucherId' => $entity->getId()])->find() as $p) {
            $p->set('voucherId', null);
            $this->entityManager->saveEntity($p, ['skipHooks' => true]);
        }
    }

    /** Public so the rebuild action can post the vouchers that existed before the ledger. */
    public function post(string $voucherId): void
    {
        $v = $this->entityManager->getEntityById('CHotelVoucher', $voucherId); // always the stored figures

        if (!$v) {
            return;
        }

        $agent = $this->ledger->agentByName((string) $v->get('agentName'));

        if (!$agent) {
            return;
        }

        $sell = (string) ($v->get('sellCurrency') ?: 'PKR');
        $amount = $v->get('status') === 'Approved' ? (float) $v->get('totalSelling') : 0.0;

        $this->ledger->reconcile('INV:' . $voucherId, $agent->getId(), $sell, $amount, [
            'kind' => 'invoice',
            'date' => $v->get('voucherDate') ?: date('Y-m-d'),
            'voucherId' => $voucherId,
            'narration' => 'Travel Voucher ' . $v->get('name') . ' — ' . trim((string) $v->get('familyHead')) . ($v->get('totalNights') ? ', ' . (int) $v->get('totalNights') . ' nights' : ''),
        ]);
    }
}
