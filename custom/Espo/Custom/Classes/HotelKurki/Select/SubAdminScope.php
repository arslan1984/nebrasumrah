<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Core\Select\AccessControl\Filter;
use Espo\Entities\User;
use Espo\ORM\EntityManager;
use Espo\ORM\Query\SelectBuilder as QueryBuilder;

/**
 * A Sub Admin sees only the agents below him in My Team (their company records) and what belongs to those agents:
 * vouchers, group / package bookings, payments, agent ledger. Records he created himself stay visible to him.
 * The Super Admin, portal users and every other regular user are not touched.
 */
class SubAdminScope implements Filter
{
    public function __construct(private User $user, private EntityManager $em) {}

    public function apply(QueryBuilder $queryBuilder): void
    {
        try {
            $root = $this->rootId();

            if ($root === null) {
                return;
            }

            $this->restrict($queryBuilder, $root);
        } catch (\Throwable $e) {
            /* never break a list because of the scope helper */
        }
    }

    /** null = no restriction for this user */
    private function rootId(): ?string
    {
        if ($this->user->isAdmin()) {
            $flag = @file_get_contents('data/hk-subadmin-test.flag');
            $flag = $flag === false ? '' : trim($flag);

            return preg_match('/^[a-z0-9]{10,24}$/i', $flag) ? $flag : null; // test switch: admin sees what that Sub Admin sees
        }

        if ($this->user->isPortal() || $this->user->isApi() || $this->user->isSystem()) {
            return null;
        }

        $level = \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($this->user);

        if ($level === 'Sub Admin') {
            return $this->user->getId();
        }

        if ($level === 'Office Staff') {
            /* office staff work inside their Sub Admin's office: they see what that office sees */
            $r = (string) $this->user->get('reportsToId');

            return $r !== '' ? $r : $this->user->getId();
        }

        return null;
    }

    private function restrict(QueryBuilder $qb, string $root): void
    {
        $type = $qb->build()->getFrom();
        $accounts = $this->teamAccounts($root);
        $agentIds = [];
        $agentNames = [];

        if ($accounts) {
            foreach ($this->em->getRDBRepository('CTravelAgent')->where(['accountId' => $accounts])->find() as $a) {
                $agentIds[] = $a->getId();
                $agentNames[] = (string) $a->get('name');
            }
        }

        $creators = $this->office($root);
        $or = [['createdById' => $creators]];

        if ($accounts) {
            $or[] = ['accountId' => $accounts];
        }

        if ($type !== 'CTravelAgent') {
            if ($agentIds && in_array($type, ['CGroupBooking', 'CPackageBooking', 'CPayment', 'CAgentLedger'], true)) {
                $or[] = ['agentId' => $agentIds];
            }

            if ($agentNames && in_array($type, ['CHotelVoucher'], true)) { /* HKSCP258: on a package booking agentName is read from the agent link (no join here), so it is matched by agentId above */
                $or[] = ['agentName' => $agentNames];
            }
        }

        /* bookings, guests, MOFA entries and transport follow the vouchers (and agents) of his team */
        if (in_array($type, ['CBooking', 'CGuest', 'CMofaEntry', 'CTransport', 'CCharge'], true)) {
            $vOr = [['createdById' => $creators]];

            if ($accounts) {
                $vOr[] = ['accountId' => $accounts];
            }

            if ($agentNames) {
                $vOr[] = ['agentName' => $agentNames];
            }

            $voucherIds = [];

            foreach ($this->em->getRDBRepository('CHotelVoucher')->select(['id'])->where(['OR' => $vOr])->find() as $v) {
                $voucherIds[] = $v->getId();
            }

            $link = in_array($type, ['CTransport', 'CCharge'], true) ? 'voucherId' : 'hotelVoucherId';
            $or = [['createdById' => $creators]];

            if ($voucherIds) {
                $or[] = [$link => $voucherIds];
            }

            if ($agentNames && in_array($type, ['CGuest', 'CMofaEntry', 'CCharge'], true)) {
                $or[] = ['agentName' => $agentNames];
            }
        }

        $qb->where(['OR' => $or]);
    }

    /** the office itself and everybody working below it (staff, agents, sub agents): records made by any of them belong to the office */
    private function office(string $root): array
    {
        $ids = [$root];
        $queue = [$root];

        while ($queue) {
            $next = [];

            foreach ($this->em->getRDBRepository('User')->select(['id'])->where(['reportsToId' => $queue])->find() as $u) {
                if (!in_array($u->getId(), $ids, true)) {
                    $ids[] = $u->getId();
                    $next[] = $u->getId();
                }
            }

            $queue = $next;
        }

        return $ids;
    }

    /** company (Account) ids of every Agent / Sub Agent below $root */
    private function teamAccounts(string $root): array
    {
        $seen = [];
        $queue = [$root];
        $accounts = [];

        while ($queue) {
            $next = [];

            foreach ($this->em->getRDBRepository('User')->where(['reportsToId' => $queue])->find() as $u) {
                if (isset($seen[$u->getId()])) {
                    continue;
                }

                $seen[$u->getId()] = true;
                $next[] = $u->getId();
                $ids = $u->getLinkMultipleIdList('accounts');

                if (!$ids && $u->get('accountId')) {
                    $ids = [$u->get('accountId')];
                }

                foreach ($ids as $id) {
                    $accounts[$id] = $id;
                }
            }

            $queue = $next;
        }

        return array_values($accounts);
    }
}
