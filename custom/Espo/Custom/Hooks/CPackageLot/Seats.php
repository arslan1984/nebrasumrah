<?php

namespace Espo\Custom\Hooks\CPackageLot;

use Espo\Core\Hook\Hook\AfterRemove;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\SeatSync;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** Opening or closing seats changes what can be sold: refresh the Sold / Opened status and seats left. */
class Seats implements AfterSave, AfterRemove
{
    public static int $order = 30;

    public function __construct(private SeatSync $seats) {}

    public function afterSave(Entity $e, SaveOptions $o): void
    {
        $this->sync($e);
    }

    public function afterRemove(Entity $e, RemoveOptions $o): void
    {
        $this->sync($e);
    }

    private function sync(Entity $e): void
    {
        $id = (string) $e->get('packageId');

        if ($id !== '') {
            $this->seats->package($id);
        }
    }
}
