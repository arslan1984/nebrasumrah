<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\Custom\Classes\HotelKurki\RoomOccupancy;
use Espo\ORM\Query\SelectBuilder;

/** Rooms that are "available" today (worked out from the bookings, same numbers as the dashboard). */
class CRoomAvailableFilter implements Filter
{
    public function __construct(private RoomOccupancy $occupancy) {}

    public function apply(SelectBuilder $queryBuilder): void
    {
        $ids = $this->occupancy->states()['state']['available'];

        $queryBuilder->where(['id' => $ids ?: ['none']]);
    }
}
