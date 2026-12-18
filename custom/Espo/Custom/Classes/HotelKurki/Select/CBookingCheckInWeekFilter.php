<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Bookings arriving in the next 7 days (from tomorrow). */
class CBookingCheckInWeekFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['checkIn>=' => (new \DateTime('+1 day', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'checkIn<=' => (new \DateTime('+7 days', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'bookingStatus' => ['Pending', 'Confirmed']]);
    }
}
