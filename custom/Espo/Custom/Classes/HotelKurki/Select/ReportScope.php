<?php

namespace Espo\Custom\Classes\HotelKurki\Select;

use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Reports (entry points) read the tables directly, so they need their own scope: a Sub Admin, an Agent and a Sub Agent
 * see their own work and everybody below them in My Team. The Super Admin and the other staff roles see everything,
 * exactly as before.
 */
class ReportScope
{
    /** SQL fragment for raw queries on c_mofa_entry (alias-free): '' = no restriction */
    public static function mofaSql(EntityManager $em, User $user): string
    {
        $cond = self::cond($em, $user, 'CMofaEntry');

        if (!$cond) {
            return '';
        }

        $ids = [];

        foreach ($em->getRDBRepository('CMofaEntry')->select(['id'])->where($cond)->find() as $e) {
            $ids[] = $e->getId();
        }

        return $ids ? ' AND id IN (' . implode(',', array_map(fn ($i) => $em->getPDO()->quote((string) $i), $ids)) . ')' : ' AND 1 = 0';
    }

    /** @return array<string, mixed> extra where-clause for $entity ([] = no restriction) */
    public static function cond(EntityManager $em, User $user, string $entity): array
    {
        try {
            if ($user->isAdmin() || $user->isSystem() || $user->isApi()) {
                return [];
            }

            $level = \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($user);

            if (!$user->isPortal() && $level !== 'Sub Admin' && $level !== 'Office Staff') {
                return [];
            }

            if ($level === 'Office Staff' && $user->get('reportsToId')) {
                /* office staff see what their Sub Admin's office sees */
                $root = $em->getEntityById('User', (string) $user->get('reportsToId'));

                if ($root) {
                    $user = $root;
                }
            }

            $accounts = [];
            $own = $user->getLinkMultipleIdList('accounts');

            if (!$own && $user->get('accountId')) {
                $own = [$user->get('accountId')];
            }

            foreach ($own as $id) {
                $accounts[$id] = $id;
            }

            $seen = [];
            $queue = [$user->getId()];

            while ($queue) {
                $next = [];

                foreach ($em->getRDBRepository('User')->where(['reportsToId' => $queue])->find() as $u) {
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

            $accounts = array_values($accounts);
            $names = [];

            if ($accounts) {
                foreach ($em->getRDBRepository('CTravelAgent')->where(['accountId' => $accounts])->find() as $a) {
                    $names[] = (string) $a->get('name');
                }
            }

            $me = ['createdById' => array_merge([$user->getId()], array_keys($seen))];
            $vOr = [$me];

            if ($accounts) {
                $vOr[] = ['accountId' => $accounts];
            }

            if ($names) {
                $vOr[] = ['agentName' => $names];
            }

            if ($entity === 'CHotelVoucher') {
                return ['OR' => $vOr];
            }

            $agentIds = [];

            if ($accounts) {
                foreach ($em->getRDBRepository('CTravelAgent')->select(['id'])->where(['accountId' => $accounts])->find() as $a) {
                    $agentIds[] = $a->getId();
                }
            }

            if ($entity === 'CTravelAgent') {
                return ['OR' => array_merge([$me], $accounts ? [['accountId' => $accounts]] : [])];
            }

            $voucherIds = [];

            foreach ($em->getRDBRepository('CHotelVoucher')->select(['id'])->where(['OR' => $vOr])->find() as $v) {
                $voucherIds[] = $v->getId();
            }

            $link = in_array($entity, ['CTransport', 'CAgentLedger', 'CPayment', 'CCharge'], true) ? 'voucherId' : 'hotelVoucherId';
            $or = [$me];

            if (in_array($entity, ['CAgentLedger', 'CPayment'], true)) {
                if ($agentIds) {
                    $or[] = ['agentId' => $agentIds];
                }

                if ($accounts) {
                    $or[] = ['accountId' => $accounts];
                }
            }

            if ($entity === 'CCharge' && $names) {
                $or[] = ['agentName' => $names];
            }

            if ($voucherIds) {
                $or[] = [$link => $voucherIds];
            }

            if ($names && in_array($entity, ['CGuest', 'CMofaEntry'], true)) {
                $or[] = ['agentName' => $names];
            }

            return ['OR' => $or];
        } catch (\Throwable $e) {
            /* fail closed: nothing is shown rather than everything */
            return ['id' => '-'];
        }
    }
}
