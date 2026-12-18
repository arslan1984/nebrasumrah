<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * The travel date of a voucher is the first day of the trip: the departure flight, else the first hotel check-in.
 * It feeds "Departing in the next 7 days", "Vouchers travelling in 7 days" and the Travel column.
 */
class TravelDate implements BeforeSave
{
    public static int $order = 8;

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        $dates = [];
        $dep = substr((string) $entity->get('depDepartureAt'), 0, 10);

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $dep)) {
            $dates[] = $dep;
        }

        $rows = json_decode((string) $entity->get('accommodation'), true);

        foreach (is_array($rows) ? $rows : [] as $r) {
            $d = substr((string) ($r['checkIn'] ?? ''), 0, 10);

            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) {
                $dates[] = $d;
            }
        }

        if (!$dates) {
            return;
        }

        /* departure flight wins; otherwise the earliest hotel check-in */
        $date = $dep !== '' && in_array($dep, $dates, true) ? $dep : min($dates);

        if ((string) $entity->get('travelDate') !== $date) {
            $entity->set('travelDate', $date);
        }
    }
}
