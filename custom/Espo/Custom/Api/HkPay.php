<?php

namespace Espo\Custom\Api;

use Espo\Core\Api\Action;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Api\ResponseComposer;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Exceptions\NotFound;
use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * GET  /HkPay/<CPackageBooking|CGroupBooking>/<id>  : the agent's credit position for that booking.
 * POST /HkPay/<CPackageBooking|CGroupBooking>/<id>  : pays an on-hold booking from the agent's credit (status Confirmed, ledgers post through the normal save hooks).
 */
class HkPay implements Action
{
    private const TOTAL = ['CPackageBooking' => 'totalPkr', 'CGroupBooking' => 'totalAmount'];

    public function __construct(private EntityManager $em, private User $user) {}

    public function process(Request $request): Response
    {
        $scope = (string) $request->getRouteParam('entity');
        $id = (string) $request->getRouteParam('id');

        if (!isset(self::TOTAL[$scope])) {
            throw new BadRequest('Unknown booking type.');
        }

        $b = $this->em->getEntityById($scope, $id);

        if (!$b) {
            throw new NotFound();
        }

        $post = strtolower($request->getMethod()) === 'post';

        if (!$this->user->isPortal()) {
            if ($post) {
                throw new Forbidden('Only the agent can pay from credit.');
            }

            return ResponseComposer::json(['portal' => false, 'status' => $b->get('status'), 'info' => $this->info($scope, $b)]);
        }

        $agent = $this->agent();

        if (!$agent || (string) $agent->getId() !== (string) $b->get('agentId')) {
            throw new Forbidden();
        }

        $total = (float) $b->get(self::TOTAL[$scope]);
        $limit = (float) $agent->get('creditLimit');
        $bal = (float) $agent->get('balancePkr');
        $held = 0.0;

        foreach (array_keys(self::TOTAL) as $sc) {
            foreach ($this->em->getRDBRepository($sc)->where(['agentId' => $agent->getId(), 'status' => 'On Hold'])->find() as $h) {
                if ($sc === $scope && $h->getId() === $b->getId()) {
                    continue;
                }

                if (!$h->get('holdExpiry') || strtotime($h->get('holdExpiry') . ' UTC') >= time()) {
                    $held += (float) $h->get(self::TOTAL[$sc]);
                }
            }
        }

        $available = $limit - $bal - $held;
        $enough = $limit > 0 && $total <= $available + 0.005;

        if (!$post) {
            return ResponseComposer::json([
                'portal' => true, 'status' => $b->get('status'), 'limit' => $limit, 'balance' => $bal,
                'held' => $held, 'available' => $available, 'total' => $total, 'enough' => $enough, 'info' => $this->info($scope, $b),
            ]);
        }

        if ($b->get('status') !== 'On Hold') {
            throw new BadRequest('This booking is not on hold.');
        }

        if ($b->get('holdExpiry') && strtotime($b->get('holdExpiry') . ' UTC') < time()) {
            throw new BadRequest('The hold time for this booking has ended.');
        }

        if (!$enough) {
            throw new BadRequest('Your available credit is not enough for this booking. Please make a payment or contact the office.');
        }

        $b->set(['status' => 'Confirmed', 'paymentMethod' => 'On Account', 'holdExpiry' => null, 'confirmedAt' => gmdate('Y-m-d H:i:s')]);
        $this->em->saveEntity($b, ['hkSystem' => true]);

        return ResponseComposer::json(['status' => 'Confirmed']);
    }

    /** the few receipt details a portal role may not be allowed to read directly: package name, PNR and the agent's phone */
    private function info(string $scope, Entity $b): array
    {
        $src = $scope === 'CPackageBooking' ? ['CPackage', 'packageId'] : ['CAirGroup', 'groupId'];
        $g = $b->get($src[1]) ? $this->em->getEntityById($src[0], (string) $b->get($src[1])) : null;
        $a = $b->get('agentId') ? $this->em->getEntityById('CTravelAgent', (string) $b->get('agentId')) : null;

        return [
            'name' => $g ? (string) $g->get('name') : '',
            'pnr' => $g ? (string) $g->get('pnr') : '',
            'route' => $g ? (string) $g->get('route') : '',
            'phone' => $a ? (string) ($a->get('phoneNumber') ?: $a->get('mobile')) : '',
        ];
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
