<?php

namespace Espo\Custom\Classes\HotelKurki\Approval;

use Espo\Core\Record\Hook\SaveHook;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/** After a record was created or changed from the screens: write the change log and tell the Super Admin. */
class AfterSave implements SaveHook
{
    public function __construct(private User $user, private EntityManager $em) {}

    public function process(Entity $entity, $params = null): void
    {
        $key = spl_object_id($entity);
        $s = Rules::$stash[$key] ?? null;
        unset(Rules::$stash[$key]);

        if ($s === null || $this->user->isSystem()) {
            return;
        }

        try {
            Rules::log($this->em, $this->user, $s['new'] ? 'Created' : 'Updated', $entity->getEntityType(), (string) $entity->getId(), Rules::targetName($entity), $s['changes']);
        } catch (\Throwable $x) {
            // the log must never break saving
        }
    }
}
