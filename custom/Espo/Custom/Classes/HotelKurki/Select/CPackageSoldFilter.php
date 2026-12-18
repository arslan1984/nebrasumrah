<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Manage Packages tab: Sold. */
class CPackageSoldFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['OR' => [['status' => 'Sold'], ['departureDate<' => date('Y-m-d')]]]);
    }
}
