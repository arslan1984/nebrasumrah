<?php

namespace Espo\Custom\Hooks\CBooking;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** When a booking becomes "Checked Out", its rooms automatically become "Needs Cleaning" (housekeeping is told by the room hook). */
class MarkCleaning implements AfterSave
{
    public static int $order = 30;

    public function __construct(private EntityManager $entityManager, private RoomService $rooms) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if ((string) $entity->get('bookingStatus') !== 'Checked Out' || !$entity->isAttributeChanged('bookingStatus')) {
            return;
        }

        foreach (array_unique($this->rooms->roomIdsOf($entity)) as $id) {
            $room = $this->entityManager->getEntityById('CRoom', $id);

            if ($room && in_array((string) $room->get('roomStatus'), ['', 'Available', 'Occupied', 'Reserved'], true)) {
                $room->set('roomStatus', 'Needs Cleaning');
                $this->entityManager->saveEntity($room);
            }
        }
    }
}
