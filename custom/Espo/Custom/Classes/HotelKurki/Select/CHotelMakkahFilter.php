<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** List tab: only Makkah (CHotel). */
class CHotelMakkahFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        
        $or = [];

        foreach (['mak%', 'mec%'] as $p) {
            $or[] = ['city*' => $p];
        }

        $queryBuilder->where(['OR' => $or]);
    }
}
