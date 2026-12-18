<?php

namespace Espo\Custom\Hooks\CTransportRate;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\SaveOptions;

class Name implements BeforeSave
{
    public static int $order = 9;

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        $entity->set('name', trim((string) $entity->get('routeName') . ' — ' . $entity->get('vehicleTypeName') . ($entity->get('customer') ? ' (' . $entity->get('customer') . ')' : ''), ' —'));
    }
}
