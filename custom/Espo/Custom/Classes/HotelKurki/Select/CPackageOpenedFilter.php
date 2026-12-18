<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Manage Packages tab: Opened. */
class CPackageOpenedFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['status' => 'Opened', 'departureDate>=' => date('Y-m-d')]);
    }
}
