<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Rates valid today. */
class CRateCardActiveFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(['effectiveFrom<=' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'effectiveTo>=' => (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d')]);
    }
}
