<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Upcoming transport that is not confirmed yet. */
class CTransportUnconfirmedFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['status!=' => ['Cancelled', 'Completed'], 'confirmed!=' => 'Yes', 'travelDate>=' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d')]);
    }
}
