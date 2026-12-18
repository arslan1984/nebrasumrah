<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Vouchers travelling in the next 7 days. */
class CHotelVoucherTravelSoonFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['status!=' => 'Cancelled', 'travelDate>=' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'travelDate<=' => (new \DateTime('+7 days', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d')]);
    }
}
