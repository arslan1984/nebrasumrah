<?php

namespace Espo\Custom\Classes\HotelKurki\Approval;

use Espo\Core\Record\Hook\DeleteHook;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

class AfterDelete implements DeleteHook
{
    public function __construct(private User $user, private EntityManager $em) {}

    public function process(Entity $entity, $params = null): void
    {
        $s = Rules::$stash['del' . spl_object_id($entity)] ?? null;
        unset(Rules::$stash['del' . spl_object_id($entity)]);

        if ($s === null || $this->user->isSystem()) {
            return;
        }

        try {
            Rules::log($this->em, $this->user, 'Deleted', $entity->getEntityType(), (string) $entity->getId(), $s['name'], []);
        } catch (\Throwable $x) {
        }
    }
}
