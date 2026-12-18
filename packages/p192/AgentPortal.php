<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\ORM\EntityManager;

/**
 * The agent portal's own endpoints. An agent is the travel agent whose company (Account) the logged-in portal user belongs to.
 * Everything here answers only for that one agent.
 */
class AgentPortal
{
    public function __construct(private EntityManager $em, private \Espo\Entities\User $user) {}

    /** The travel agent of the logged-in portal user (null for staff). */
    private function agent(): ?\Espo\ORM\Entity
    {
        if (!$this->user->isPortal()) {
            return null;
        }

        $aid = $this->user->get('accountId');

        if (!$aid) {
            $ids = $this->user->getLinkMultipleIdList('accounts');
            $aid = $ids[0] ?? null;
        }

        if (!$aid) {
            $c = $this->user->get('contactId') ? $this->em->getEntityById('Contact', (string) $this->user->get('contactId')) : null;
            $aid = $c ? $c->get('accountId') : null;
        }

        return $aid ? $this->em->getRDBRepository('CTravelAgent')->where(['accountId' => $aid])->findOne() : null;
    }

    /** Home of the portal: who the agent is, what they may use, their balances and counters. */
    public function getActionHome(Request $request, Response $response): array
    {
        $a = $this->agent();

        if (!$a) {
            throw new Forbidden();
        }

        $id = (string) $a->getId();
        $acc = (string) $a->get('accountId');

        /* free any seats whose payment hold has run out before the agent looks */
        $this->release();
        $v = $this->em->getRDBRepository('CHotelVoucher')->where(['accountId' => $acc]);
        $count = fn(array $w) => (int) $this->em->getRDBRepository('CHotelVoucher')->where(['accountId' => $acc] + $w)->count();

        return [
            'agent' => [
                'name' => (string) $a->get('name'),
                'code' => (string) $a->get('agentCode'),
                'contact' => (string) $a->get('contactPerson'),
                'balancePkr' => (float) $a->get('balancePkr'),
                'balanceSar' => (float) $a->get('balanceSar'),
                'creditLimit' => (float) $a->get('creditLimit'),
            ],
            'can' => [
                'groups' => (bool) $a->get('portalGroups'),
                'packages' => (bool) $a->get('portalPackages'),
                'vouchers' => (bool) $a->get('portalVouchers'),
                'booking' => (bool) $a->get('portalBooking'),
            ],
            'vouchers' => [
                'draft' => $count(['status' => 'Draft']),
                'pending' => $count(['status' => 'Pending']),
                'approved' => $count(['status' => 'Approved']),
                'cancelled' => $count(['status' => 'Cancelled']),
            ],
            'groupBookings' => (int) $this->em->getRDBRepository('CGroupBooking')->where(['accountId' => $acc, 'status' => ['On Hold', 'Confirmed']])->count(),
            'packageBookings' => (int) $this->em->getRDBRepository('CPackageBooking')->where(['accountId' => $acc, 'status' => ['On Hold', 'Confirmed']])->count(),
            'onHold' => (int) $this->em->getRDBRepository('CGroupBooking')->where(['accountId' => $acc, 'status' => 'On Hold'])->count()
                + (int) $this->em->getRDBRepository('CPackageBooking')->where(['accountId' => $acc, 'status' => 'On Hold'])->count(),
        ];
    }

    private function release(): void
    {
        try {
            (new \Espo\Custom\Classes\Jobs\ReleaseHolds($this->em, new \Espo\Custom\Classes\HotelKurki\SeatSync($this->em)))->run();
        } catch (\Throwable $x) {
        }
    }

    /** An agent may cancel a booking of theirs while its seats are only on hold (payment not yet received). */
    public function postActionCancelBooking(Request $request, Response $response): array
    {
        $a = $this->agent();
        $body = $request->getParsedBody();
        $scope = (string) ($body->scope ?? '');
        $id = (string) ($body->id ?? '');

        if (!$a || $id === '' || !in_array($scope, ['CPackageBooking', 'CGroupBooking'], true)) {
            throw new Forbidden();
        }

        $b = $this->em->getEntityById($scope, $id);

        if (!$b || (string) $b->get('accountId') !== (string) $a->get('accountId')) {
            throw new Forbidden();
        }

        if ($b->get('status') !== 'On Hold') {
            throw new BadRequest('This booking is ' . $b->get('status') . ' and can no longer be cancelled by the agent. Please contact the office.');
        }

        $b->set('status', 'Cancelled');

        if ($scope === 'CPackageBooking') {
            $b->set('flowStatus', 'Cancelled');
        }

        $this->em->saveEntity($b, ['hkSystem' => true]);

        return ['ok' => true, 'status' => 'Cancelled'];
    }

    /** An agent may cancel a voucher of theirs until it is approved. */
    public function postActionCancelVoucher(Request $request, Response $response): array
    {
        $a = $this->agent();
        $id = (string) ($request->getParsedBody()->id ?? '');

        if (!$a || $id === '') {
            throw new Forbidden();
        }

        $v = $this->em->getEntityById('CHotelVoucher', $id);

        if (!$v || (string) $v->get('accountId') !== (string) $a->get('accountId')) {
            throw new Forbidden();
        }

        if (!in_array($v->get('status'), ['Draft', 'Pending'], true)) {
            throw new BadRequest('This voucher is ' . $v->get('status') . ' and can no longer be cancelled by the agent. Please contact the office.');
        }

        $v->set('status', 'Cancelled');
        $this->em->saveEntity($v);

        return ['ok' => true, 'status' => 'Cancelled'];
    }

    /** Office tool: stamps the agent's company on everything that belongs to the agent already. */
    public function postActionBackfill(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $agentId = (string) ($request->getParsedBody()->agentId ?? '');
        $a = $agentId !== '' ? $this->em->getEntityById('CTravelAgent', $agentId) : null;

        if (!$a || !$a->get('accountId')) {
            throw new BadRequest('The agent has no company yet.');
        }

        $acc = (string) $a->get('accountId');
        $n = [];

        foreach (['CGroupBooking', 'CPackageBooking', 'CPayment', 'CAgentLedger'] as $scope) {
            $n[$scope] = 0;

            foreach ($this->em->getRDBRepository($scope)->where(['agentId' => $agentId])->find() as $r) {
                if ((string) $r->get('accountId') !== $acc) {
                    $r->set('accountId', $acc);
                    $this->em->saveEntity($r, ['skipHooks' => true, 'silent' => true]);
                    $n[$scope]++;
                }
            }
        }

        $n['CHotelVoucher'] = 0;

        foreach ([(string) $a->get('name'), (string) $a->get('companyName')] as $name) {
            if ($name === '') {
                continue;
            }

            foreach ($this->em->getRDBRepository('CHotelVoucher')->where(['agentName' => $name])->find() as $r) {
                if ((string) $r->get('accountId') !== $acc) {
                    $r->set('accountId', $acc);
                    $this->em->saveEntity($r, ['skipHooks' => true, 'silent' => true]);
                    $n['CHotelVoucher']++;
                }
            }
        }

        return $n;
    }
}
