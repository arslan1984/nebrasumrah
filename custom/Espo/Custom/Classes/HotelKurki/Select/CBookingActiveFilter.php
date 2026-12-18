<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Active bookings (Confirmed or Checked In). */
class CBookingActiveFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

        $queryBuilder->where(['bookingStatus' => ['Confirmed', 'Checked In']]);
    }
}
