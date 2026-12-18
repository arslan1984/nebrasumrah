<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Manage Groups tab: Sold. */
class CAirGroupSoldFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['OR' => [['status' => 'Sold'], ['departureDate<' => date('Y-m-d')]]]);
    }
}
