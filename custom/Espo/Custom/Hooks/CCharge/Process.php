<?php

namespace Espo\Custom\Hooks\CCharge;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** Service charge: numbered, totals worked out, then posted (agent ledger + journal) by itself. */
class Process implements BeforeSave, AfterSave, BeforeRemove
{
    public static int $order = 9;

    public function __construct(private EntityManager $entityManager, private Gl $gl) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        $v = $entity->get('voucherId') ? $this->entityManager->getEntityById('CHotelVoucher', (string) $entity->get('voucherId')) : null;

        if (!$v) {
            throw new BadRequest('Choose the travel voucher this charge belongs to.');
        }

        $entity->set('agentName', (string) ($v->get('agentName') ?: 'Direct Customers'));
        $qty = max(1, (int) $entity->get('qty'));
        $entity->set(['qty' => $qty, 'totalSell' => round($qty * (float) $entity->get('sellRate'), 2), 'totalCost' => round($qty * (float) $entity->get('costRate'), 2)]);

        if (!$entity->get('chargeDate')) {
            $entity->set('chargeDate', date('Y-m-d'));
        }

        if ($entity->isNew() && !$entity->get('serial')) {
            $last = $this->entityManager->getRDBRepository('CCharge')->select(['id', 'serial'])->order('serial', 'DESC')->limit(0, 1)->findOne();
            $serial = ($last ? (int) $last->get('serial') : 0) + 1;
            $entity->set(['serial' => $serial, 'name' => 'CH-' . str_pad((string) $serial, 5, '0', STR_PAD_LEFT)]);
        }
    }

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $this->gl->charge((string) $entity->getId());

        $old = (string) ($entity->getFetched('supplierId') ?? '');

        if ($old !== '' && $old !== (string) $entity->get('supplierId')) {
            $this->gl->supplierBalance($old);
        }
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        $this->gl->charge((string) $entity->getId(), true);
    }
}
