<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

class CPaymentTodayFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['paymentDate' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d')]);
    }
}
