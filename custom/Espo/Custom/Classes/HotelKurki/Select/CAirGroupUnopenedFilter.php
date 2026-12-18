<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Manage Groups tab: Unopened. */
class CAirGroupUnopenedFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['status' => 'Unopened', 'departureDate>=' => date('Y-m-d')]);
    }
}
