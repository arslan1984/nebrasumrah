<?php

namespace Espo\Custom\Api;

use Espo\Core\Api\Action;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Api\ResponseComposer;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Exceptions\NotFound;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * POST /HkSeen/:id          : the office opened this package booking, so it is no longer NEW.
 * POST /HkSeen/Lead/:id     : the same for a website order (kept as a Lead).
 * Written without running the record's hooks, so nothing is re-posted.
 */
class HkSeen implements Action
{
    public function __construct(private EntityManager $em, private User $user) {}

    public function process(Request $request): Response
    {
        if ($this->user->isPortal()) {
            throw new Forbidden();
        }

        $scope = (string) ($request->getRouteParam('entity') ?: 'CPackageBooking');

        if (!in_array($scope, ['CPackageBooking', 'Lead'], true)) {
            throw new Forbidden();
        }

        $b = $this->em->getEntityById($scope, (string) $request->getRouteParam('id'));

        if (!$b) {
            throw new NotFound();
        }

        if (!$b->get('seenAt')) {
            $b->set('seenAt', date('Y-m-d H:i:s'));
            $this->em->saveEntity($b, ['skipHooks' => true, 'silent' => true]);
        }

        return ResponseComposer::json(['ok' => true]);
    }
}
