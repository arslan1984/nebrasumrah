<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** List tab: only Madinah (CRoom). */
class CRoomMadinahFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->leftJoin('hotel', 'hotelCityFilter');
        $or = [];

        foreach (['madin%', 'medin%'] as $p) {
            $or[] = ['hotelCityFilter.city*' => $p];
        }

        $queryBuilder->where(['OR' => $or]);
    }
}
