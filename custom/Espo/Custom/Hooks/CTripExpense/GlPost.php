<?php

namespace Espo\Custom\Hooks\CTripExpense;

use Espo\Core\Hook\Hook\AfterRemove;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** A trip expense hits the accounts: transport trip expenses, paid from cash. */
class GlPost implements AfterSave, AfterRemove
{
    public static int $order = 30;

    public function __construct(private Gl $gl) {}

    public function afterSave(Entity $e, SaveOptions $o): void
    {
        $this->gl->tripExpense((string) $e->getId());
    }

    public function afterRemove(Entity $e, RemoveOptions $o): void
    {
        $this->gl->tripExpense((string) $e->getId(), true);
    }
}
