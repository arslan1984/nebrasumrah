<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** List tab: only Madinah (CHotel). */
class CHotelMadinahFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        
        $or = [];

        foreach (['madin%', 'medin%'] as $p) {
            $or[] = ['city*' => $p];
        }

        $queryBuilder->where(['OR' => $or]);
    }
}
