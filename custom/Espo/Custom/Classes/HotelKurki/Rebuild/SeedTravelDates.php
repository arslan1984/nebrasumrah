<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/** Fills the travel date of vouchers that have none (departure flight, else first hotel check-in). Safe to repeat. */
class SeedTravelDates implements RebuildAction
{
    public function __construct(private EntityManager $entityManager) {}

    public function process(): void
    {
        try {
            foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->where(['travelDate' => null])->find() as $v) {
                $dates = [];
                $dep = substr((string) $v->get('depDepartureAt'), 0, 10);

                if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $dep)) {
                    $dates[] = $dep;
                }

                foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $v->getId()])->find() as $s) {
                    $d = substr((string) $s->get('checkIn'), 0, 10);

                    if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $d)) {
                        $dates[] = $d;
                    }
                }

                if (!$dates) {
                    continue;
                }

                $date = in_array($dep, $dates, true) && $dep !== '' ? $dep : min($dates);
                $q = $this->entityManager->getQueryBuilder()->update()->in('CHotelVoucher')->set(['travelDate' => $date])->where(['id' => $v->getId()])->build();
                $this->entityManager->getQueryExecutor()->execute($q);
            }
        } catch (\Throwable $e) {
            // dates can also be filled by saving the voucher
        }
    }
}
