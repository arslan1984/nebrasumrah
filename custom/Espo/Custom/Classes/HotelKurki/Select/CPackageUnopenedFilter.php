<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Manage Packages tab: Unopened. */
class CPackageUnopenedFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['status' => 'Unopened', 'departureDate>=' => date('Y-m-d')]);
    }
}
