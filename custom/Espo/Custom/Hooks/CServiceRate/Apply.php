<?php

namespace Espo\Custom\Hooks\CServiceRate;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\Accounting\Charges;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** A new price-list line is applied at once to the Approved vouchers it covers (vouchers dated from its start date). */
class Apply implements AfterSave
{
    public static int $order = 30;

    public function __construct(private EntityManager $entityManager, private Charges $charges) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if (!$entity->isNew() || !$entity->get('active') || !$entity->get('autoApply')) {
            return;
        }

        $where = ['status' => 'Approved'];

        if ($entity->get('effectiveFrom')) {
            $where['voucherDate>='] = $entity->get('effectiveFrom');
        }

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->select(['id'])->where($where)->find() as $v) {
            $this->charges->sync((string) $v->getId());
        }
    }
}
