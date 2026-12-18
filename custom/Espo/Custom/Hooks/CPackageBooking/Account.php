<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Stamps the agent's company (Account) on the record, so a portal agent can only reach their own records. */
class Account implements BeforeSave
{
    public static int $order = 5;

    public function __construct(private EntityManager $em) {}

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        $agent = $e->get("agentId") ? $this->em->getEntityById("CTravelAgent", (string) $e->get("agentId")) : null;

        if ($agent) {
            $e->set("accountId", $agent->get("accountId") ?: null);
        }
    }
}
