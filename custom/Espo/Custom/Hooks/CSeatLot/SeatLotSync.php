<?php

namespace Espo\Custom\Hooks\CSeatLot;

use Espo\Custom\Classes\HotelKurki\SeatSync;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/** Opening, changing or deleting an opened-seats entry re-counts the group, so its Opened / Unopened status and seats left are always right. */
class SeatLotSync
{
    public static int $order = 20;

    public function __construct(private EntityManager $em) {}

    public function afterSave(Entity $entity, array $options = []): void
    {
        $this->sync($entity);
    }

    public function afterRemove(Entity $entity, array $options = []): void
    {
        $this->sync($entity);
    }

    private function sync(Entity $e): void
    {
        $id = (string) $e->get('groupId');

        if ($id !== '') {
            (new SeatSync($this->em))->group($id);
        }
    }
}
