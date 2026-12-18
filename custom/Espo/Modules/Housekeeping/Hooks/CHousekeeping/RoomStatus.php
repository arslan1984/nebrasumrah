<?php

namespace Espo\Modules\Housekeeping\Hooks\CHousekeeping;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

class RoomStatus
{
    public function __construct(
        private EntityManager $entityManager
    ) {}

    public function afterSave(Entity $entity, array $options): void
    {
        $housekeepingStatus = $entity->get('housekeepingStatus');
        $roomId = $entity->get('roomId');

        if (!$roomId) {
            return;
        }

        $room = $this->entityManager->getEntityById('CRoom', $roomId);

        if (!$room) {
            return;
        }

        if ($housekeepingStatus === 'Cleaning') {
            $room->set('roomStatus', 'Cleaning');
        }

        if ($housekeepingStatus === 'Clean') {
            $room->set('roomStatus', 'Available');
        }
if ($housekeepingStatus === 'Inspected') {
    $room->set('roomStatus', 'Available');
}
if ($housekeepingStatus === 'Maintenance') {
    $room->set('roomStatus', 'Maintenance');
}
if ($housekeepingStatus === 'Out of Order') {
    $room->set('roomStatus', 'Out of Order');
}

        $this->entityManager->saveEntity($room);
    }
}