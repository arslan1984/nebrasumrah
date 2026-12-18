<?php

namespace Espo\Custom\Hooks\CGroupPackage;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Group Package Booking: booking number (GP-00001, never reused) and the totals of the Price tab.
 */
class Compute implements BeforeSave
{
    public static int $order = 9;

    public function __construct(private EntityManager $em) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->isNew() && !$entity->get('name')) {
            $entity->set('name', 'GP-' . str_pad((string) \Espo\Custom\Classes\HotelKurki\Series::next($this->em, 'gp'), 5, '0', STR_PAD_LEFT));
        }

        $lines = json_decode((string) $entity->get('priceLines'), true);
        $cost = 0.0;
        $sell = 0.0;

        if (is_array($lines)) {
            foreach ($lines as $l) {
                $q = (float) ($l['qty'] ?? 0);
                $cost += $q * (float) ($l['cost'] ?? 0);
                $sell += $q * (float) ($l['sell'] ?? 0);
            }
        }

        $pax = max(1, (int) $entity->get('pax'));
        /* Group Packages are priced in PKR only */
        $entity->set('currency', 'PKR');
        $entity->set('exchangeRate', 1);
        $rate = 1.0;
        $pkr = $sell * $rate;

        $entity->set('totalCost', round($cost, 2));
        $entity->set('totalSell', round($sell, 2));
        $entity->set('profit', round($sell - $cost, 2));
        $entity->set('pricePerPax', round($sell / $pax, 2));
        $entity->set('totalPkr', round($pkr, 2));
        $entity->set('balance', round($pkr - (float) $entity->get('paidAmount'), 2));
    }
}
