<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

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
        $name = trim((string) $e->get("agentName"));

        if ($name === "") {
            $e->set("accountId", null);

            return;
        }

        $repo = $this->em->getRDBRepository("CTravelAgent");
        $agent = $repo->where(["name" => $name])->findOne() ?: $repo->where(["companyName" => $name])->findOne();
        $e->set("accountId", $agent ? ($agent->get("accountId") ?: null) : null);
    }
}
