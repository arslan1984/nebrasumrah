<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Bookings that should have arrived but are not checked in. */
class CBookingCheckInOverdueFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['checkIn<' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'bookingStatus' => ['Pending', 'Confirmed']]);
    }
}
