<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Bookings leaving today (check-out today). */
class CBookingDeparturesTodayFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

        $queryBuilder->where(['checkOut' => $today, 'bookingStatus' => ['Confirmed', 'Checked In', 'Checked Out']]);
    }
}
