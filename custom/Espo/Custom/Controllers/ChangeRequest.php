<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Approval\Rules;
use Espo\Custom\Classes\HotelKurki\Umrah\Pricer;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * POST /ChangeRequest/Decide  {id, decision: "approve"|"reject", note}
 * Only the Super Admin decides. Approving applies the held change exactly as the requester made it.
 */
class ChangeRequest
{
    public function __construct(private User $user, private EntityManager $em) {}

    public function postActionDecide(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden('Only the Super Admin can approve or reject changes.');
        }

        $b = json_decode(json_encode((array) $request->getParsedBody()), true) ?: [];
        $req = $this->em->getEntityById('CChangeRequest', (string) ($b['id'] ?? ''));

        if (!$req) {
            throw new BadRequest('Request not found.');
        }

        if ($req->get('status') !== 'Pending') {
            throw new BadRequest('This request was already ' . strtolower((string) $req->get('status')) . '.');
        }

        $approve = ($b['decision'] ?? '') === 'approve';
        $note = trim((string) ($b['note'] ?? ''));
        $payload = json_decode((string) $req->get('payload'), true) ?: [];
        $type = (string) $req->get('targetType');
        $action = (string) $req->get('action');
        $result = 'Rejected';

        if (!$approve && $type === 'WalkInPrice') {
            $wv = $this->em->getEntityById('CHotelVoucher', (string) $req->get('targetId'));

            if ($wv) {
                if (isset($payload['cardRate']) && (float) $payload['cardRate'] > 0) {
                    foreach ($this->em->getRDBRepository('CVoucherStay')->where(['voucherId' => $wv->getId()])->find() as $stay) {
                        $stay->set('rateSelling', (float) $payload['cardRate']);
                        $this->em->saveEntity($stay);
                    }

                    $wv = $this->em->getEntityById('CHotelVoucher', $wv->getId());
                }

                $wv->set('walkInPriceStatus', 'Rejected');
                $this->em->saveEntity($wv);
                \Espo\Custom\Hooks\CHotelVoucher\WalkInMoney::sync($this->em, (string) $wv->getId());
            }
        }

        if ($approve) {
            $this->apply($type, $action, (string) $req->get('targetId'), $payload);
            $result = 'Approved';
        }

        $req->set(['status' => $result, 'decidedBy' => (string) ($this->user->get('name') ?: $this->user->get('userName')), 'decidedAt' => date('Y-m-d H:i:s'), 'note' => $note]);
        $this->em->saveEntity($req);

        $this->em->createEntity('Notification', [
            'type' => 'Message', 'userId' => $req->get('requesterId'), 'relatedType' => 'CChangeRequest', 'relatedId' => $req->getId(),
            'message' => 'Your request "' . $req->get('name') . '" was ' . strtolower($result) . ' by the Super Admin.' . ($note !== '' ? ' Note: ' . $note : ''),
        ]);

        return ['status' => $result];
    }

    private function apply(string $type, string $action, string $id, array $payload): void
    {
        if ($type === 'WalkInPrice') {
            $v = $this->em->getEntityById('CHotelVoucher', (string) ($payload['voucherId'] ?? $id));

            if (!$v) {
                throw new BadRequest('The walk-in voucher no longer exists.');
            }

            foreach ($this->em->getRDBRepository('CVoucherStay')->where(['voucherId' => $v->getId()])->find() as $stay) {
                $stay->set('rateSelling', (float) ($payload['rate'] ?? 0));
                $this->em->saveEntity($stay);
            }

            $v = $this->em->getEntityById('CHotelVoucher', $v->getId());
            $v->set('walkInPriceStatus', 'Approved');
            $this->em->saveEntity($v);
            \Espo\Custom\Hooks\CHotelVoucher\WalkInMoney::sync($this->em, (string) $v->getId());

            return;
        }

        if ($type === 'UmrahPlan') {
            $plan = $payload['plan'] ?? null;

            if (!is_array($plan)) {
                throw new BadRequest('The held Umrah sheet is empty.');
            }

            Pricer::store($this->em, $plan);
            Pricer::recalc($this->em, $plan);

            return;
        }

        if ($action === 'Delete') {
            $e = $this->em->getEntityById($type, $id);

            if ($e) {
                $this->em->removeEntity($e);
            }

            return;
        }

        $values = [];

        foreach ($payload as $a => $c) {
            $values[$a] = is_array($c) && array_key_exists('new', $c) ? $c['new'] : $c;
        }

        if ($action === 'Create') {
            $e = $this->em->getNewEntity($type);
        } else {
            $e = $this->em->getEntityById($type, $id);

            if (!$e) {
                throw new BadRequest('The record no longer exists.');
            }
        }

        $e->set($values);
        $this->em->saveEntity($e);

        Rules::log($this->em, $this->user, $action === 'Create' ? 'Created' : 'Updated', $type, (string) $e->getId(), Rules::targetName($e), $payload);
    }
}
