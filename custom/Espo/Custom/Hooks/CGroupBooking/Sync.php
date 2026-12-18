<?php

namespace Espo\Custom\Hooks\CGroupBooking;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\SeatSync;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\SaveOptions;

/** Keeps the seat and money figures on the group, so portal agents (who cannot see other agents' bookings) still see the true seats left. */
class Sync implements AfterSave
{
    public static int $order = 20;

    public function __construct(private SeatSync $seats) {}

    public function afterSave(Entity $e, SaveOptions $o): void
    {
        $gid = (string) ($e->get('groupId') ?: $e->get('packageId'));

        if ($gid !== '') {
            $this->seats->group($gid);
        }
    }
}
