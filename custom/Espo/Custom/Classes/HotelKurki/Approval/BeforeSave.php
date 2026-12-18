<?php

namespace Espo\Custom\Classes\HotelKurki\Approval;

use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Record\Hook\SaveHook;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/** Before a record is created or changed from the screens: remember what changes, and hold main changes for the Super Admin. */
class BeforeSave implements SaveHook
{
    public function __construct(private User $user, private EntityManager $em) {}

    public function process(Entity $entity, $params = null): void
    {
        $new = $entity->isNew();
        $changes = Rules::diff($entity, $new);
        $type = $entity->getEntityType();

        if (!$new && !$changes) {
            return;
        }

        if (Rules::restricted($this->user)) {
            $action = $new ? 'Create' : 'Update';
            $reason = Rules::needsApproval($type, $action, $entity, $changes);

            if ($reason !== null) {
                if ($action === 'Create') {
                    foreach ($changes as $a => $c) {
                        $changes[$a] = ['old' => null, 'new' => $c['new']];
                    }
                }

                Rules::request($this->em, $this->user, $type, $action, $new ? '' : (string) $entity->getId(), Rules::targetName($entity), $changes, $reason);

                throw new Forbidden('This change was sent to the Super Admin for approval and is NOT saved yet. ' . $reason);
            }
        }

        Rules::$stash[spl_object_id($entity)] = ['new' => $new, 'changes' => $changes];
    }
}
