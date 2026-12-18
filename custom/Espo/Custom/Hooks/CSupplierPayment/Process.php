<?php

namespace Espo\Custom\Hooks\CSupplierPayment;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

class Process implements BeforeSave, AfterSave, BeforeRemove
{
    public static int $order = 9;

    public function __construct(private EntityManager $entityManager, private Gl $gl) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ((float) $entity->get('amount') <= 0) {
            throw new BadRequest('The amount must be more than zero.');
        }

        if (!$entity->get('paymentDate')) {
            $entity->set('paymentDate', date('Y-m-d'));
        }

        if ($entity->isNew() && !$entity->get('serial')) {
            $last = $this->entityManager->getRDBRepository('CSupplierPayment')->select(['id', 'serial'])->order('serial', 'DESC')->limit(0, 1)->findOne();
            $serial = ($last ? (int) $last->get('serial') : 0) + 1;
            $entity->set(['serial' => $serial, 'name' => 'SP-' . str_pad((string) $serial, 5, '0', STR_PAD_LEFT)]);
        }
    }

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $this->gl->supplierPayment($entity);
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        $this->gl->supplierPayment($entity, true);
    }
}
