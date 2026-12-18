<?php

namespace Espo\Custom\Hooks\CGuest;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Sequence;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\SaveOptions;

/** A new guest gets the next serial number (it continues across vouchers and never restarts from 1). */
class AutoSerial implements BeforeSave
{
    public static int $order = 9;

    public function __construct(private Sequence $sequence) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->isNew() && $entity->hasAttribute('serialNo') && !$entity->get('serialNo')) {
            $entity->set('serialNo', $this->sequence->nextGuestSerial());
        }
    }
}