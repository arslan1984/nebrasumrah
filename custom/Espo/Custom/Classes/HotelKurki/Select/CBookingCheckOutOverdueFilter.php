<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Guests still in house after their check-out date. */
class CBookingCheckOutOverdueFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['checkOut<' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'bookingStatus' => 'Checked In']);
    }
}
