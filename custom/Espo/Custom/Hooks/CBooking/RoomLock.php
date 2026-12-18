<?php

namespace Espo\Custom\Hooks\CBooking;

use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\KsaAccess;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Rooms of an existing booking are changed by the KSA team only (the KSA Kurki Board, or Move Room).
 * Giving a room to a booking that has none yet (the automatic allocation when a voucher is approved) stays open to everybody.
 */
class RoomLock implements BeforeSave
{
    public static int $order = 5;
    public static bool $allow = false;

    public function __construct(private EntityManager $em, private User $user) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if (self::$allow || $entity->isNew() || !$entity->isAttributeChanged('roomId')) {
            return;
        }

        if ((string) $entity->getFetched('roomId') === '') {
            return;
        }

        if (!KsaAccess::may($this->em, $this->user)) {
            throw new Forbidden('Rooms are changed by the KSA team only. Ask the KSA team to move the guests.');
        }
    }
}
