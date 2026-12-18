<?php
namespace Espo\Custom\Classes\Jobs;

use Espo\Core\Job\JobDataLess;
use Espo\Custom\Classes\HotelKurki\RoomOccupancy;

/** Keeps the stored room status (Available / Occupied / Reserved) the same as what the bookings say today. */
class SyncRoomStatus implements JobDataLess
{
    public function __construct(private RoomOccupancy $occupancy) {}

    public function run(): void
    {
        $this->occupancy->syncStored();
    }
}
