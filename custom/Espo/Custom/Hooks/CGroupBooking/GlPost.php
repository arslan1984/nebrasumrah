<?php

namespace Espo\Custom\Hooks\CGroupBooking;

use Espo\Core\Hook\Hook\AfterRemove;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** A flight group booking hits the accounts: sale, seat cost and what the agent has paid. */
class GlPost implements AfterSave, AfterRemove
{
    public static int $order = 30;

    public function __construct(private EntityManager $em, private Gl $gl) {}

    public function afterSave(Entity $e, SaveOptions $o): void
    {
        $this->receipt($e, false);
        $this->gl->groupBooking((string) $e->getId());
    }

    public function afterRemove(Entity $e, RemoveOptions $o): void
    {
        $this->receipt($e, true);
        $this->gl->groupBooking((string) $e->getId());
    }

    /** One receipt per booking, kept equal to what the agent has paid; voided when the booking is not Confirmed. */
    private function receipt(Entity $e, bool $removed): void
    {
        $ref = 'GRP-BK:' . $e->get('name') . ':PKR';
        $pay = $this->em->getRDBRepository('CPayment')->where(['reference' => $ref])->findOne();
        $paid = (float) $e->get('paidAmount');
        $active = !$removed && $e->get('status') === 'Confirmed' && $paid > 0;

        if ($active && !$pay) {
            $p = $this->em->getNewEntity('CPayment');
            $p->set([
                'paymentType' => 'Receipt', 'paymentDate' => date('Y-m-d'),
                'agentId' => $e->get('agentId'), 'agentName' => $e->get('agentName'),
                'amount' => $paid, 'currency' => 'PKR', 'method' => 'Cash', 'reference' => $ref, 'status' => 'Posted',
                'description' => 'Flight group booking ' . $e->get('name') . ' — ' . $e->get('groupName'),
            ]);
            $this->em->saveEntity($p);
        } elseif ($pay && $active && ($pay->get('status') === 'Voided' || abs((float) $pay->get('amount') - $paid) > 0.004)) {
            $pay->set(['amount' => $paid, 'status' => 'Posted']);
            $this->em->saveEntity($pay);
        } elseif ($pay && !$active && $pay->get('status') !== 'Voided') {
            $pay->set('status', 'Voided');
            $this->em->saveEntity($pay);
        }
    }
}
