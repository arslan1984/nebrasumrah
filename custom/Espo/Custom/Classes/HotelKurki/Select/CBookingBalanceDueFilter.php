<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Live bookings with an open balance. */
class CBookingBalanceDueFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['bookingStatus' => ['Pending', 'Confirmed', 'Checked In', 'Checked Out'], 'balance>' => 0]);
    }
}
