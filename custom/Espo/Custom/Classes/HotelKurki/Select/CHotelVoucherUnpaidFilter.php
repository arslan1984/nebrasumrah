<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Vouchers that are not fully paid. */
class CHotelVoucherUnpaidFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['status!=' => 'Cancelled', 'paymentStatus' => ['Unpaid', 'Partially']]);
    }
}
