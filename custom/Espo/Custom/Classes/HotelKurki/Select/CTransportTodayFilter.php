<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Transport services of today. */
class CTransportTodayFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['status!=' => 'Cancelled', 'travelDate' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d')]);
    }
}
