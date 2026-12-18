<?php

namespace Espo\Custom\Hooks\CPackage;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Package number (PKG-00001), departure date and route from the out-bound sectors. */
class Prepare implements BeforeSave
{
    public static int $order = 9;

    public function __construct(private EntityManager $entityManager) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->isNew() && trim((string) $entity->get('name')) === '') {
            $entity->set('name', 'PKG-' . str_pad((string) \Espo\Custom\Classes\HotelKurki\Series::next($this->entityManager, 'pkg'), 5, '0', STR_PAD_LEFT));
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

        foreach (['adult', 'child'] as $p) {
            foreach (['Sharing', 'Quad', 'Quint', 'Triple', 'Double'] as $t) {
                /* ticket is in PKR; visa, hotels and ziarat are in SAR and converted with the ROE */
                $sar = 0;
                foreach (['Visa', 'Mk' . $t, 'Md' . $t, 'MkZiarat', 'MdZiarat'] as $k) {
                    $sar += (float) $entity->get($p . $k);
                }

                if ($sar > 0 && (float) $entity->get('roe') <= 0) {
                    throw new BadRequest('Enter the ROE (PKR per 1 SAR): visa, hotel and ziarat costs are in SAR.');
                }

                $entity->set($p . 'Total' . $t, round((float) $entity->get($p . 'Ticket') + $sar * (float) $entity->get('roe'), 2));
            }
        }

        if (!$entity->get('status')) {
            $entity->set('status', 'Unopened');
        }
    }
}
