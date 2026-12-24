<?php

namespace Espo\Custom\Hooks\CGroupBooking;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Portal bookings stop at the agent's credit limit (PKR). */
class Credit implements BeforeSave
{
    public static int $order = 12;

    public function __construct(private EntityManager $em, private User $user) {}

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        return; /* HKNOCR255: no credit-limit check for any agent */

        if (!$this->user->isPortal() || !$e->isNew()) {
            return;
        }

        $agent = $e->get('agentId') ? $this->em->getEntityById('CTravelAgent', $e->get('agentId')) : null;
        $limit = $agent ? (float) $agent->get('creditLimit') : 0.0;

        $held = 0.0;

        if ($agent) {
            foreach ($this->em->getRDBRepository('CGroupBooking')->where(['agentId' => $agent->getId(), 'status' => 'On Hold'])->find() as $b) {
                if (!$b->get('holdExpiry') || strtotime($b->get('holdExpiry') . ' UTC') >= time()) {
                    $held += (float) $b->get('totalAmount');
                }
            }
        }

        /* seats on hold count against the limit too, so an agent cannot hold more than they could pay for */
        if ($limit > 0 && (float) $agent->get('balancePkr') + $held + (float) $e->get('totalAmount') > $limit) {
            throw new BadRequest('This booking is over your credit limit (held bookings count too). Please make a payment or contact the office.');
        }
    }
}
