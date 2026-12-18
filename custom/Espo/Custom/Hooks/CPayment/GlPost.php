<?php

namespace Espo\Custom\Hooks\CPayment;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** Receipts and refunds go to cash / bank and the receivable in the journal. */
class GlPost implements AfterSave, BeforeRemove
{
    public static int $order = 30;

    public function __construct(private Gl $gl) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $this->gl->payment($entity);
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        $this->gl->payment($entity, true);
    }
}
