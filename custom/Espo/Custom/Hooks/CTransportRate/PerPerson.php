<?php

namespace Espo\Custom\Hooks\CTransportRate;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Rate is per complete vehicle; per person = rate / seats of the vehicle type. */
class PerPerson implements BeforeSave
{
    public static int $order = 8;

    public function __construct(private EntityManager $em) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        $seats = 0;
        $tid = $entity->get('vehicleTypeId');

        if ($tid && ($t = $this->em->getEntityById('CTransportType', $tid))) {
            $seats = (int) $t->get('seats');
        }

        $entity->set('seats', $seats ?: null);
        $entity->set('sellPerPerson', $seats ? round((float) $entity->get('sellRate') / $seats, 2) : null);
        $entity->set('costPerPerson', $seats ? round((float) $entity->get('costRate') / $seats, 2) : null);
    }
}
