<?php

namespace Espo\Modules\Booking\Hooks\CBooking;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

class RoomStatus
{
    public function __construct(
        private EntityManager $entityManager
    ) {}

    public function afterSave(Entity $entity, array $options): void
    {
        $bookingStatus = $entity->get('bookingStatus');
        $roomId = $entity->get('roomId');

        if (!$roomId) {
            return;
        }

        $room = $this->entityManager->getEntityById('CRoom', $roomId);

        if (!$room) {
            return;
        }

        if ($bookingStatus === 'Pending') {
            $room->set('roomStatus', 'Available');
        }

        if ($bookingStatus === 'Confirmed') {
            $room->set('roomStatus', 'Reserved');
        }

        if ($bookingStatus === 'Checked In') {
            $room->set('roomStatus', 'Occupied');
        }

        if ($bookingStatus === 'Checked Out') {
            $room->set('roomStatus', 'Available');
        }

        $this->entityManager->saveEntity($room);
    }
}