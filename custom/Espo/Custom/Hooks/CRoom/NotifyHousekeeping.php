<?php

namespace Espo\Custom\Hooks\CRoom;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\HkSms;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Tells every active user with the "Housekeeping" role (in the CRM and by text) when a room needs cleaning or is blocked. */
class NotifyHousekeeping implements AfterSave
{
    public static int $order = 30;

    private const TELL = ['Needs Cleaning' => 'needs CLEANING', 'Maintenance' => 'is under MAINTENANCE', 'Out of Order' => 'is OUT OF ORDER'];

    public function __construct(private EntityManager $entityManager, private HkSms $sms) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $status = (string) $entity->get('roomStatus');

        if (!isset(self::TELL[$status]) || !$entity->isAttributeChanged('roomStatus')) {
            return;
        }

        $hotel = $entity->get('hotelId') ? $this->entityManager->getEntityById('CHotel', (string) $entity->get('hotelId')) : null;
        $text = 'Room ' . $entity->get('roomNumber') . ($hotel ? ' (' . $hotel->get('name') . ')' : '') . ($entity->get('floor') ? ', floor ' . $entity->get('floor') : '') . ' ' . self::TELL[$status] . '. Open Housekeeping in the CRM and press Cleaned when done.';

        $users = $this->entityManager->getRDBRepository('User')->join('roles')->where(['roles.name' => 'Housekeeping', 'isActive' => true])->find();

        foreach ($users as $u) {
            try {
                $n = $this->entityManager->getNewEntity('Notification');
                $n->set(['type' => 'Message', 'userId' => $u->getId(), 'message' => $text]);
                $this->entityManager->saveEntity($n);

                if ($u->get('phoneNumber')) {
                    $this->sms->send((string) $u->get('phoneNumber'), $text);
                }
            } catch (\Throwable $e) {
                // a failed notice must never stop the room from being saved
            }
        }
    }
}
