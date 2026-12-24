<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * A portal booking for an agent who has a credit limit is paid straight from that credit.
 * It runs after the credit-limit check, so reaching it means the credit is enough. The normal save hooks then post the agent ledger and the general ledger.
 * Agents with no credit limit stay On Hold until the office confirms the payment.
 */
class AutoPay implements BeforeSave
{
    public static int $order = 13;

    public function __construct(private EntityManager $em, private User $user) {}

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        return; /* HKNOAP254: a reservation (UR) is always On Hold for every agent; the booking is charged to the account only at Confirm for Travelling */

        if (!$this->user->isPortal() || !$e->isNew() || $o->get('hkSystem') || $e->get('status') !== 'On Hold') {
            return;
        }

        $agent = $e->get('agentId') ? $this->em->getEntityById('CTravelAgent', $e->get('agentId')) : null;

        if (!$agent || (float) $agent->get('creditLimit') <= 0) {
            return;
        }

        $e->set(['status' => 'Confirmed', 'paymentMethod' => 'On Account', 'holdExpiry' => null, 'confirmedAt' => gmdate('Y-m-d H:i:s')]);
    }
}
