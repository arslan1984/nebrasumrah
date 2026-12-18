<?php

namespace Espo\Custom\Classes\HotelKurki\Approval;

use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Record\Hook\DeleteHook;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/** Deleting main records needs the Super Admin. */
class BeforeDelete implements DeleteHook
{
    public function __construct(private User $user, private EntityManager $em) {}

    public function process(Entity $entity, $params = null): void
    {
        $type = $entity->getEntityType();
        Rules::$stash['del' . spl_object_id($entity)] = ['name' => Rules::targetName($entity)];

        if (!Rules::restricted($this->user)) {
            return;
        }

        $reason = Rules::needsApproval($type, 'Delete', $entity, []);

        if ($reason !== null) {
            Rules::request($this->em, $this->user, $type, 'Delete', (string) $entity->getId(), Rules::targetName($entity), [], $reason);

            throw new Forbidden('This delete was sent to the Super Admin for approval and is NOT done yet. ' . $reason);
        }
    }
}
