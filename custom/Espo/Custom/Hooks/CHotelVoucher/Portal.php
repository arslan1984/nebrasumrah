<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** A portal agent's vouchers always belong to their company; the agent may approve their own voucher, after which it is locked for the agent. */
class Portal implements BeforeSave
{
    public static int $order = 1;

    public function __construct(private EntityManager $em, private User $user) {}

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        if (!$this->user->isPortal()) {
            return;
        }

        $agent = $this->agent();

        if (!$agent || !$agent->get('portalVouchers')) {
            throw new Forbidden('Travel vouchers are not enabled for your account. Please contact the office.');
        }

        if (!$e->isNew() && !in_array((string) $e->getFetched('status'), ['Draft', 'Pending', ''], true)) {
            throw new Forbidden('This voucher is ' . $e->getFetched('status') . ' and can no longer be changed by the agent.');
        }

        $e->set('agentName', $agent->get('name'));

        if ($agent->get('iata')) {
            $e->set('iata', $agent->get('iata'));
        }

        /* HKP26: an agent's voucher is a Draft; Pending only if the office switched it on for this agent; Approved never */
        $okSt = $agent->get('portalVoucherPending') ? ['Draft', 'Pending'] : ['Draft'];

        if (!in_array((string) $e->get('status'), $okSt, true)) {
            $e->set('status', 'Draft');
        }
    }

    private function agent(): ?Entity
    {
        $aid = $this->user->get('accountId');

        if (!$aid) {
            $ids = $this->user->getLinkMultipleIdList('accounts');
            $aid = $ids[0] ?? null;
        }

        if (!$aid && $this->user->get('contactId')) {
            $c = $this->em->getEntityById('Contact', (string) $this->user->get('contactId'));
            $aid = $c ? $c->get('accountId') : null;
        }

        return $aid ? $this->em->getRDBRepository('CTravelAgent')->where(['accountId' => $aid])->findOne() : null;
    }
}
