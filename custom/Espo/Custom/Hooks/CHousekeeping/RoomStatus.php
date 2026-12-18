<?php

namespace Espo\Custom\Hooks\CHousekeeping;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\Custom\Classes\HotelKurki\RoomService;

class RoomStatus
{
    public function __construct(
        private EntityManager $entityManager,
        private RoomService $rooms
    ) {}

    public function afterSave(Entity $entity, array $options): void
    {
        $housekeepingStatus = (string) $entity->get('housekeepingStatus');
        $roomId = (string) $entity->get('roomId');

        if ($roomId === '') {
            return;
        }

        $room = $this->entityManager->getEntityById('CRoom', $roomId);

        if (!$room) {
            return;
        }

        $currentStatus = (string) $room->get('roomStatus');

        // Dirty means the room needs cleaning.
        if ($housekeepingStatus === 'Dirty') {
            if (in_array(
                $currentStatus,
                ['Occupied', 'Maintenance', 'Out of Order'],
                true
            )) {
                return;
            }

            $room->set('roomStatus', 'Needs Cleaning');
            $this->entityManager->saveEntity($room);
            return;
        }

        // Keep the room unavailable while cleaning is in progress.
        if ($housekeepingStatus === 'Cleaning') {
            if (in_array(
                $currentStatus,
                ['Occupied', 'Maintenance', 'Out of Order'],
                true
            )) {
                return;
            }

            $room->set('roomStatus', 'Cleaning');
            $this->entityManager->saveEntity($room);
            return;
        }

        // Once clean or inspected, recalculate status from bookings.
        if (
            $housekeepingStatus === 'Clean' ||
            $housekeepingStatus === 'Inspected'
        ) {
            $this->rooms->refresh([$roomId], true);
            return;
        }

        // Preserve maintenance status.
        if ($housekeepingStatus === 'Maintenance') {
            $room->set('roomStatus', 'Maintenance');
            $this->entityManager->saveEntity($room);
            return;
        }

        // Preserve out-of-order status.
        if ($housekeepingStatus === 'Out of Order') {
            $room->set('roomStatus', 'Out of Order');
            $this->entityManager->saveEntity($room);
        }
    }
}