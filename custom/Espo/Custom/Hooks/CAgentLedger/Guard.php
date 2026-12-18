<?php

namespace Espo\Custom\Hooks\CAgentLedger;

use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** The ledger is written only by the accounting code, never by hand: corrections are new lines. */
class Guard implements BeforeSave, BeforeRemove
{
    public static int $order = 1;

    public function __construct(private \Espo\Entities\User $user) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if (!AgentLedger::$allow && !$this->user->isAdmin()) {
            throw new Forbidden('The agent ledger is posted automatically from vouchers and receipts. To correct it, change the voucher or add a receipt / refund.');
        }
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        if (!AgentLedger::$allow && !$this->user->isAdmin()) {
            throw new Forbidden('Ledger lines cannot be deleted. Post a correction instead.');
        }
    }
}
