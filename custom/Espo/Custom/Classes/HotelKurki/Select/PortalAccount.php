<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\AccessControl\Filter;
use Espo\Entities\User;
use Espo\ORM\Query\SelectBuilder as QueryBuilder;

/** Portal "account" access for the agent entities: a portal user sees only records stamped with their own company (Account). */
class PortalAccount implements Filter
{
    public function __construct(private User $user) {}

    public function apply(QueryBuilder $queryBuilder): void
    {
        $ids = $this->user->getLinkMultipleIdList('accounts');

        if (!$ids && $this->user->get('accountId')) {
            $ids = [$this->user->get('accountId')];
        }

        if (!$ids) {
            $queryBuilder->where(['id' => null]);

            return;
        }

        $queryBuilder->where(['accountId' => $ids]);
    }
}
