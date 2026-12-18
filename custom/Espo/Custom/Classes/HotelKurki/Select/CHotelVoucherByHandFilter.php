<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Vouchers whose hotel has to be booked by hand. */
class CHotelVoucherByHandFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['status!=' => 'Cancelled', 'hkMessage*' => '%BOOK THE HOTEL BY HAND%']);
    }
}
