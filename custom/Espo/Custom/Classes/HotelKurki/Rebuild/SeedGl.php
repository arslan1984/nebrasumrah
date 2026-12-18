<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\Custom\Classes\HotelKurki\Accounting\Charges;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\EntityManager;

/** Creates the chart of accounts and brings every existing voucher, receipt and opening balance into the journal (safe to repeat). */
class SeedGl implements RebuildAction
{
    public function __construct(private EntityManager $entityManager, private Gl $gl, private Charges $charges) {}

    public function process(): void
    {
        try {
            $this->gl->ensureChart();

            foreach ($this->entityManager->getRDBRepository('CTravelAgent')->find() as $a) {
                if ((float) $a->get('openingBalancePkr') != 0.0 || (float) $a->get('openingBalanceSar') != 0.0) {
                    $this->gl->openingAgent($a);
                }
            }

            foreach ($this->entityManager->getRDBRepository('CSupplier')->find() as $s) {
                $this->gl->openingSupplier($s);
            }

            foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->select(['id'])->find() as $v) {
                $this->charges->sync((string) $v->getId());
                $this->gl->voucher((string) $v->getId());
            }

            foreach ($this->entityManager->getRDBRepository('CPayment')->find() as $p) {
                $this->gl->payment($p);
            }

            foreach ($this->entityManager->getRDBRepository('CSupplierPayment')->find() as $p) {
                $this->gl->supplierPayment($p);
            }
        } catch (\Throwable $e) {
            error_log('SeedGl: ' . $e->getMessage());
        }
    }
}
