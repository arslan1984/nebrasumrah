<?php

namespace Espo\Custom\Classes\HotelKurki\Select\MofaFilters;

use Espo\Core\Select\Primary\Filter;
use Espo\Custom\Classes\HotelKurki\Mofa\Live;
use Espo\ORM\EntityManager;
use Espo\ORM\Query\SelectBuilder;

class LeavingSoon implements Filter
{
    public function __construct(private EntityManager $entityManager) {}

    public function apply(SelectBuilder $queryBuilder): void
    {
        $ids = $this->entityManager->getPDO()->query('SELECT id FROM c_mofa_entry WHERE deleted = 0 AND ' . Live::leaving())->fetchAll(\PDO::FETCH_COLUMN);

        $queryBuilder->where(['id' => $ids ?: ['-']]);
    }
}
