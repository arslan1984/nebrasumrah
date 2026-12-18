<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\Primary\Filter;
use Espo\Custom\Classes\HotelKurki\NeedsAction;
use Espo\ORM\Query\SelectBuilder;

/** Possible no-shows (no check-in by 12:00 the day after) and forgotten check-outs. */
class CBookingNeedsActionFilter implements Filter
{
    public function apply(SelectBuilder $queryBuilder): void
    {
        $queryBuilder->where(NeedsAction::any());
    }
}
