<?php

namespace Espo\Custom\Hooks\CTravelAgent;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Keeps the agent's portal login in step with the Portal Access switches: roles follow the switches, and the login is active only while the agent is Active. */
class PortalSync implements AfterSave
{
    public static int $order = 30;

    public function __construct(private EntityManager $em) {}

    public function afterSave(Entity $e, SaveOptions $o): void
    {
        $uid = $e->get('portalUserId');

        if (!$uid || ($o->get('skipPortalSync') ?? false)) {
            return;
        }

        $user = $this->em->getEntityById('User', $uid);

        if (!$user || $user->get('type') !== 'portal') {
            return;
        }

        $want = ['Agent Base'];

        if ($e->get('portalGroups')) {
            $want[] = 'Agent Groups';
        }

        if ($e->get('portalPackages')) {
            $want[] = 'Agent Packages';
        }

        if ($e->get('portalVouchers')) {
            $want[] = 'Agent Vouchers';
        }

        if ($e->get('portalBooking') && ($e->get('portalGroups') || $e->get('portalPackages'))) {
            $want[] = 'Agent Booking';
        }

        $roleRepo = $this->em->getRDBRepository('PortalRole');
        $rel = $this->em->getRDBRepository('User')->getRelation($user, 'portalRoles');
        $have = [];

        foreach ($rel->find() as $r) {
            $have[$r->getId()] = $r;
        }

        $wantIds = [];

        foreach ($roleRepo->where(['name' => $want])->find() as $r) {
            $wantIds[$r->getId()] = $r;
        }

        foreach ($have as $id => $r) {
            if (!isset($wantIds[$id])) {
                $rel->unrelate($r);
            }
        }

        foreach ($wantIds as $id => $r) {
            if (!isset($have[$id])) {
                $rel->relate($r);
            }
        }

        /* the portal login must be linked to the agent's company account, otherwise the 'account' access level finds nothing */
        $aid = $e->get('accountId');

        if ($aid && ($acc = $this->em->getEntityById('Account', $aid))) {
            $ar = $this->em->getRDBRepository('User')->getRelation($user, 'accounts');

            if (!$ar->isRelated($acc)) {
                $ar->relate($acc);
            }
        }

        $active = $e->get('agentStatus') === 'Active' || !$e->get('agentStatus');

        if ((bool) $user->get('isActive') !== $active) {
            $user->set('isActive', $active);
            $this->em->saveEntity($user, ['skipHooks' => true]);
        }
    }
}
