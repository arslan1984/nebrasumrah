<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Keeps everything in step with a package booking:
 *  - package status (all seats booked -> Sold; a seat released -> Opened / Unopened)
 *  - the agent receipt (CPayment) when the booking is paid, voided when it is cancelled
 *  - the agent ledger and the general ledger (sale, package cost, receivable)
 */
class Sync implements AfterSave
{
    public static int $order = 20;

    public function __construct(private EntityManager $em, private Gl $gl, private \Espo\Custom\Classes\HotelKurki\SeatSync $seats) {}

    public function afterSave(Entity $e, SaveOptions $o): void
    {
        $this->payment($e);
        $this->gl->packageBooking((string) $e->getId());
        if ($e->get('packageId')) {
            $this->seats->package((string) $e->get('packageId'));
        }
    }

    private function payment(Entity $e): void
    {
        $repo = $this->em->getRDBRepository('CPayment');
        $active = $e->get('status') === 'Confirmed';

        foreach (['PKR' => (float) $e->get('totalPkr'), 'SAR' => (float) $e->get('totalSar')] as $cur => $amount) {
            $ref = 'PKG-BK:' . $e->get('name') . ':' . $cur;
            $pay = $repo->where(['reference' => $ref])->findOne();

            if ($active && !$pay && $amount > 0 && (float) $e->get('paidAmount') > 0) {
                $p = $this->em->getNewEntity('CPayment');
                $p->set([
                    'paymentType' => 'Receipt',
                    'paymentDate' => date('Y-m-d'),
                    'agentId' => $e->get('agentId'),
                    'agentName' => $e->get('agentName'),
                    'amount' => $amount,
                    'currency' => $cur,
                    'method' => $e->get('paymentMethod') ?: 'Cash',
                    'reference' => $ref,
                    'status' => 'Posted',
                    'description' => 'Umrah package booking ' . $e->get('name') . ' — ' . $e->get('packageName') . ($cur === 'PKR' ? ' (ticket)' : ' (visa, hotels & ziarat)'),
                ]);
                $this->em->saveEntity($p);
            } elseif (!$active && $pay && $pay->get('status') !== 'Voided') {
                $pay->set('status', 'Voided');
                $this->em->saveEntity($pay);
            }
        }
    }
}
