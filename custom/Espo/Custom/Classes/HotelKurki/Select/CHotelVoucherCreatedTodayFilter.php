<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\ORM\Query\SelectBuilder;

/** Vouchers created today. */
class CHotelVoucherCreatedTodayFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

        $queryBuilder->where(['createdAt>=' => (new \DateTime($today . ' 00:00:00', new \DateTimeZone('Asia/Karachi')))->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d H:i:s'), 'createdAt<' => (new \DateTime($today . ' 00:00:00', new \DateTimeZone('Asia/Karachi')))->modify('+1 day')->setTimezone(new \DateTimeZone('UTC'))->format('Y-m-d H:i:s')]);
    }
}
