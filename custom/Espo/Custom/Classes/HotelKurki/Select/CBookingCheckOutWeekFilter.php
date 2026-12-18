<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Guests leaving in the next 7 days (from tomorrow). */
class CBookingCheckOutWeekFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['checkOut>=' => (new \DateTime('+1 day', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'checkOut<=' => (new \DateTime('+7 days', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'bookingStatus' => ['Confirmed', 'Checked In']]);
    }
}
