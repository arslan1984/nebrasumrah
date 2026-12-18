<?php

namespace Espo\Custom\Hooks\CPayment;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\AfterRemove;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** Receipt / refund: numbered, assigned to an agent, posted to the agent ledger, and the voucher's paid amount follows it. */
class Post implements BeforeSave, AfterSave, BeforeRemove, AfterRemove
{
    public static int $order = 9;

    public function __construct(
        private EntityManager $entityManager,
        private AgentLedger $ledger,
        private VoucherAccounts $accounts
    ) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        $amount = round((float) $entity->get('amount'), 2);

        if ($amount <= 0) {
            throw new BadRequest('The amount must be more than zero.');
        }

        $entity->set('amount', $amount);

        if (!$entity->get('paymentDate')) {
            $entity->set('paymentDate', date('Y-m-d'));
        }

        if (!$entity->get('paymentType')) {
            $entity->set('paymentType', 'Receipt');
        }

        $voucher = $entity->get('voucherId') ? $this->entityManager->getEntityById('CHotelVoucher', (string) $entity->get('voucherId')) : null;

        if ($voucher) {
            if (!$entity->get('currency')) {
                $entity->set('currency', (string) ($voucher->get('sellCurrency') ?: 'PKR'));
            }

            $voucherAgent = $this->ledger->agentByName((string) $voucher->get('agentName'));

            /* the money belongs to the voucher's agent */
            if ($voucherAgent && (!$entity->get('agentId') || $entity->isAttributeChanged('voucherId'))) {
                $entity->set(['agentId' => $voucherAgent->getId(), 'agentName' => $voucherAgent->get('name')]);
            }
        }

        if (!$entity->get('agentId')) {
            $agent = $this->ledger->agentByName(null);
            $entity->set(['agentId' => $agent->getId(), 'agentName' => $agent->get('name')]);
        }

        if (!$entity->get('currency')) {
            $entity->set('currency', 'PKR');
        }

        if ($entity->isNew()) {
            if (!$entity->get('serial')) {
                $entity->set('serial', $this->nextSerial());
            }

            $entity->set('name', ($entity->get('paymentType') === 'Refund' ? 'RF-' : 'RC-') . str_pad((string) $entity->get('serial'), 5, '0', STR_PAD_LEFT));
        }
    }

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $this->postToLedger($entity, $entity->get('status') === 'Voided' ? 0.0 : (float) $entity->get('amount'));

        $this->refreshVouchers($entity);
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        $this->postToLedger($entity, 0.0);
    }

    public function afterRemove(Entity $entity, RemoveOptions $options): void
    {
        /* the deleted receipt no longer counts, the voucher is recalculated */
        $this->refreshVouchers($entity, true);
    }

    private function postToLedger(Entity $p, float $amount): void
    {
        $refund = $p->get('paymentType') === 'Refund';
        $voucherName = '';

        if ($p->get('voucherId')) {
            $v = $this->entityManager->getEntityById('CHotelVoucher', (string) $p->get('voucherId'));
            $voucherName = $v ? (string) $v->get('name') : '';
        }

        $this->ledger->reconcile(
            'PAY:' . $p->getId(),
            (string) $p->get('agentId'),
            (string) ($p->get('currency') ?: 'PKR'),
            $refund ? $amount : -$amount,
            [
                'kind' => $refund ? 'refund' : 'receipt',
                'date' => $p->get('paymentDate'),
                'paymentId' => $p->getId(),
                'voucherId' => $p->get('voucherId'),
                'narration' => ($refund ? 'Refund ' : 'Receipt ') . $p->get('name') . ' (' . $p->get('method') . ($p->get('reference') ? ', ' . $p->get('reference') : '') . ')' . ($voucherName !== '' ? ' against ' . $voucherName : ' on account'),
            ]
        );
    }

    private function refreshVouchers(Entity $p, bool $removed = false): void
    {
        $ids = array_filter(array_unique([(string) $p->get('voucherId'), (string) ($p->getFetched('voucherId') ?? '')]));

        foreach ($ids as $id) {
            $this->accounts->refresh($id);
        }
    }

    private function nextSerial(): int
    {
        $max = 0;
        $rows = $this->entityManager->getRDBRepository('CPayment')->select(['id', 'serial']);

        try {
            $rows = $rows->withDeleted();
        } catch (\Throwable $e) {
        }

        foreach ($rows->where(['serial!=' => null])->find() as $r) {
            $max = max($max, (int) $r->get('serial'));
        }

        return $max + 1;
    }
}
