<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** A portal agent can only book for their own company; the credit limit is enforced on their bookings. */
class Portal implements BeforeSave
{
    public static int $order = 1;

    public function __construct(private EntityManager $em, private User $user) {}

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        if (!$this->user->isPortal() || $o->get('hkSystem')) {
            return;
        }

        if (!$e->isNew()) {
            /* HKFLOW156: the agent fills in the passenger details of his own reservation (UR becomes UB).
               These two options are set only by the server's own confirm / save-details actions, which have already checked the owner. */
            if (($o->get('confirmReservation') || $o->get('saveDraft') || $o->get('resubmit'))
                && ($e->get('createdById') === $this->user->getId() || ($this->agent() && $this->agent()->getId() === $e->get('agentId')))) {
                return;
            }

            throw new Forbidden('Bookings cannot be changed from the portal.');
        }

        $agent = $this->agent();

        if (!$agent || !$agent->get('portalBooking')) {
            throw new Forbidden('Booking is not enabled for your account. Please contact the office.');
        }

        $e->set(['agentId' => $agent->getId(), 'agentName' => $agent->get('name'), 'accountId' => $agent->get('accountId')]);

        /* the seats are held for a limited time; the office confirms once the payment is received */
        $e->set(['status' => 'On Hold', 'paidAmount' => 0]);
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
