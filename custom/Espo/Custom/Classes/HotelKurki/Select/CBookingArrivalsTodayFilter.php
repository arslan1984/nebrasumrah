<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Bookings arriving today (check-in today, not cancelled). */
class CBookingArrivalsTodayFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

        $queryBuilder->where(['checkIn' => $today, 'bookingStatus' => ['Pending', 'Confirmed', 'Checked In']]);
    }
}
