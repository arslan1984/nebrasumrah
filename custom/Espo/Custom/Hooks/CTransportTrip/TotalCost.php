<?php

namespace Espo\Custom\Hooks\CTransportTrip;

use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Total cost of a trip = the trip cost (vendor / driver / fuel) + the extra expenses added on the road.
 * Once an expense is added the trip is locked for the staff: only an administrator can still change it.
 */
class TotalCost implements BeforeSave
{
    public static int $order = 20;

    private const GUARDED = ['tripDate', 'tripTime', 'route', 'vehicleId', 'driverId', 'vendorId', 'status', 'salePrice', 'cost', 'notes', 'passengers'];

    public function __construct(private EntityManager $em, private \Espo\Entities\User $user) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if (!$entity->isNew() && !$this->user->isAdmin() && !$this->user->isSystem()) {
            $changed = false;

            foreach (self::GUARDED as $f) {
                if ($entity->isAttributeChanged($f)) {
                    $changed = true;
                    break;
                }
            }

            if ($changed) {
                try {
                    $n = $this->em->getRDBRepository('CTripExpense')->where(['tripId' => $entity->getId()])->count();
                } catch (\Throwable $e) {
                    $n = 0;
                }

                if ($n > 0) {
                    throw new Forbidden('This trip is locked because an expense was added. Only an administrator can change it.');
                }
            }
        }

        $entity->set('totalCost', (float) $entity->get('cost') + (float) $entity->get('extraCost'));
    }
}
