<?php

namespace Espo\Custom\Hooks\CAirGroup;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Group number (GRP-00001), departure date and route from the out-bound sectors. */
class Prepare implements BeforeSave
{
    public static int $order = 9;

    public function __construct(private EntityManager $entityManager) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->isNew() && trim((string) $entity->get('name')) === '') {
            $entity->set('name', 'GRP-' . str_pad((string) \Espo\Custom\Classes\HotelKurki\Series::next($this->entityManager, 'grp'), 5, '0', STR_PAD_LEFT));
        }

        $rows = json_decode((string) $entity->get('outbound'), true);
        $rows = is_array($rows) ? array_values(array_filter($rows, fn($r) => is_array($r) && (($r['depId'] ?? '') !== '' || ($r['destId'] ?? '') !== ''))) : [];

        if ($entity->isNew() && !$rows) {
            throw new BadRequest('Add at least one Out-Bound sector.');
        }

        if ($entity->isNew() || $entity->isAttributeChanged('outbound')) {
            $dates = array_filter(array_map(fn($r) => (string) ($r['depDate'] ?? ''), $rows));
            $entity->set('departureDate', $dates ? min($dates) : null);
            $entity->set('sectorCount', count($rows));
            $entity->set('route', implode(' | ', array_map(fn($r) => ($r['depCode'] ?? '') . '-' . ($r['destCode'] ?? ''), $rows)));
        }

        if ($entity->get('groupType') === 'Return/Two way') {
            $in = json_decode((string) $entity->get('inbound'), true);
            $in = is_array($in) ? array_filter($in, fn($r) => is_array($r) && (($r['depId'] ?? '') !== '' || ($r['destId'] ?? '') !== '')) : [];

            if (!$in) {
                throw new BadRequest('Add at least one In-Bound sector.');
            }
        } elseif ($entity->get('inbound')) {
            $entity->set('inbound', null);
        }

        if ((int) $entity->get('maxChildSeat') > (int) $entity->get('totalSeats')) {
            throw new BadRequest('Max Child Seat cannot be more than Total Seats.');
        }
    }
}
