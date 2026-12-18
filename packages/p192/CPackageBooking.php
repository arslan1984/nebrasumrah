<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Exceptions\NotFound;
use Espo\ORM\Entity;
use Espo\Custom\Classes\HotelKurki\Umrah\OwnQuote;

class CPackageBooking extends \Espo\Core\Templates\Controllers\Base
{
    /**
     * HKOWN145: GET CPackageBooking/action/ownQuote?id=<package id>
     * The SAR parts of the package price (hotels by night, visa + transport, ziarat, visa only) for every passenger type and room,
     * from the price lists, so the Book Seats screen shows the same own ticket / own visa figures the booking will charge.
     */
    public function getActionOwnQuote(Request $request, Response $response): array
    {
        $id = (string) $request->getQueryParam('id');
        $em = $this->entityManager;
        $pkg = $id !== '' ? $em->getEntityById('CPackage', $id) : null;

        if (!$pkg) {
            throw new BadRequest('Package not found.');
        }

        $out = ['rate' => OwnQuote::RATE, 'parts' => [], 'errors' => []];

        foreach (['Adult', 'Child'] as $t) {
            foreach (['Sharing', 'Double', 'Triple', 'Quad'] as $r) {
                try {
                    $out['parts'][$t][$r] = OwnQuote::parts($em, $pkg, $t, $r, 1);
                } catch (BadRequest $x) {
                    $out['errors'][$t . '|' . $r] = $x->getMessage();
                }
            }
        }

        try {
            $out['parts']['Infant']['Sharing'] = OwnQuote::parts($em, $pkg, 'Infant', 'Sharing', 1);
        } catch (BadRequest $x) {
            $out['errors']['Infant'] = $x->getMessage();
        }

        return $out;
    }

    /**
     * GET CPackageBooking/action/flightBooked?id=<package id>&except=<booking id>
     * Seats held or sold on the whole flight (every hotel option of it) by all agents, for the Book Seats and Confirm Reservation screens.
     * The answer comes in the same shape as a list of bookings so the screens add it up as before.
     */
    public function getActionFlightBooked(Request $request, Response $response): array
    {
        $id = (string) $request->getQueryParam('id');
        $pkg = $id !== '' ? $this->entityManager->getEntityById('CPackage', $id) : null;

        if (!$pkg) {
            throw new BadRequest('Package not found.');
        }

        $n = (new \Espo\Custom\Classes\HotelKurki\SeatSync($this->entityManager))->flightBooked($pkg, (string) $request->getQueryParam('except'));

        return ['booked' => $n, 'list' => [['seats' => $n, 'status' => 'Confirmed', 'holdExpiry' => null]]];
    }

    /** the login that made the reservation, anyone of the same agent company, or an admin may confirm it */
    private function mine(string $id): Entity
    {
        $e = $id !== '' ? $this->entityManager->getEntityById('CPackageBooking', $id) : null;

        if (!$e) {
            throw new NotFound('Reservation not found.');
        }

        $u = $this->user;

        // admin, or the very login that made the reservation
        if ($u->isAdmin() || ($u->getId() && $e->get('createdById') === $u->getId())) {
            return $e;
        }

        // any login of the same agent company: the company can be linked to the login in several ways
        $mine = [];

        if ($u->get('accountId')) {
            $mine[] = $u->get('accountId');
        }

        try {
            foreach ((array) $u->getLinkMultipleIdList('accounts') as $x) {
                $mine[] = $x;
            }
        } catch (\Throwable $x) {
        }

        if ($u->get('contactId')) {
            $c = $this->entityManager->getEntityById('Contact', $u->get('contactId'));

            if ($c && $c->get('accountId')) {
                $mine[] = $c->get('accountId');
            }
        }

        if ($mine) {
            $agent = $e->get('agentId') ? $this->entityManager->getEntityById('CTravelAgent', $e->get('agentId')) : null;
            $theirs = array_filter([$agent ? $agent->get('accountId') : null, $e->get('accountId')]);

            if (array_intersect($mine, $theirs)) {
                return $e;
            }
        }

        throw new Forbidden('Only the agent who made this reservation can confirm it.');
    }

    /** HKFLOW154: POST CPackageBooking/action/confirmReservation {id, passengers} : UR becomes UB (Pending Review) */
    public function postActionConfirmReservation(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $e->set('passengers', (string) ($d->passengers ?? '[]'));
        $this->entityManager->saveEntity($e, ['confirmReservation' => true]);
        $this->notify($this->staffUsers(), 'UB# ' . $e->get('name') . ' submitted by ' . $e->get('agentName') . '. Pending Review.', $e);

        return ['id' => $e->getId(), 'name' => $e->get('name'), 'stage' => $e->get('stage'), 'flowStatus' => $e->get('flowStatus'), 'totalAmount' => $e->get('totalAmount')];
    }

    /** HKFLOW154: POST CPackageBooking/action/saveDetails {id, passengers} : keeps the details typed so far, the reservation stays a UR */
    public function postActionSaveDetails(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $e->set('passengers', (string) ($d->passengers ?? '[]'));
        $this->entityManager->saveEntity($e, ['saveDraft' => true]);

        return ['id' => $e->getId(), 'flowStatus' => $e->get('flowStatus')];
    }

    /** HKCORR183: POST CPackageBooking/action/resubmit {id, passengers} : the agent's corrected details go back to Pending Review */
    public function postActionResubmit(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $e->set('passengers', (string) ($d->passengers ?? '[]'));
        $l = json_decode((string) $e->get('reviewLog'), true);
        $l = is_array($l) ? $l : [];
        $l[] = ['at' => gmdate('Y-m-d H:i:s'), 'by' => (string) $this->user->get('name'), 'act' => 'resubmit', 'note' => 'Corrected details sent back by the agent'];
        $e->set('reviewLog', json_encode($l));
        $this->entityManager->saveEntity($e, ['resubmit' => true]);
        $this->notify($this->staffUsers(), 'UB# ' . $e->get('name') . ': the agent sent the corrected details. Pending Review.', $e);

        return ['id' => $e->getId(), 'name' => $e->get('name'), 'stage' => $e->get('stage'), 'flowStatus' => $e->get('flowStatus')];
    }

    /* HKREV182: staff review of a UB (booking): Pending / Final Draft / Request Correction, seven department lines, Confirm for Travelling */
    private const DEPTS = ['Financial verification and payment clearance', 'Visa documentation and processing', 'Passport and passenger verification', 'Hotel accommodation confirmation', 'Flight arrangements and seat availability', 'Transport arrangements', 'Final operational verification'];

    private const KEYS = ['fin', 'visa', 'docs', 'hotel', 'flight', 'transport', 'ops'];

    /** HKDEP184: the department lines this login may change: an admin all of them, a staff user the ones the admin gave him */
    private function myLines(): array
    {
        if ($this->user->isPortal()) {
            return [];
        }

        if ($this->user->isAdmin()) {
            return range(0, count(self::DEPTS) - 1);
        }

        $d = $this->user->get('cDepartments');
        $out = [];

        foreach ((is_array($d) ? $d : []) as $k) {
            $i = array_search($k, self::KEYS, true);

            if ($i !== false) {
                $out[] = $i;
            }
        }

        return $out;
    }

    private function notify(array $ids, string $text, Entity $e): void
    {
        foreach (array_unique(array_filter($ids)) as $id) {
            if ($id === $this->user->getId()) {
                continue;
            }

            try {
                $this->entityManager->createEntity('Notification', ['type' => 'Message', 'userId' => $id, 'message' => $text, 'relatedType' => 'CPackageBooking', 'relatedId' => $e->getId()]);
            } catch (\Throwable $x) {
                try {
                    $this->entityManager->createEntity('Notification', ['type' => 'Message', 'userId' => $id, 'message' => $text]);
                } catch (\Throwable $y) {
                }
            }
        }
    }

    /** the agent's own logins: whoever made the booking and every portal login of the same agent company */
    private function agentUsers(Entity $e): array
    {
        $ids = [];

        if ($e->get('createdById')) {
            $ids[] = $e->get('createdById');
        }

        /* the portal logins of the agent company: through the company's own portal-user link, and through its contacts */
        try {
            $acc = $e->get('accountId') ? $this->entityManager->getEntityById('Account', (string) $e->get('accountId')) : null;

            if ($acc) {
                foreach ($this->entityManager->getRDBRepository('Account')->getRelation($acc, 'portalUsers')->find() as $u) {
                    if ($u->get('isActive')) {
                        $ids[] = $u->getId();
                    }
                }
            }
        } catch (\Throwable $x) {
        }

        try {
            if ($e->get('accountId')) {
                $cids = [];

                foreach ($this->entityManager->getRDBRepository('Contact')->where(['accountId' => $e->get('accountId')])->find() as $ct) {
                    $cids[] = $ct->getId();
                }

                if ($cids) {
                    foreach ($this->entityManager->getRDBRepository('User')->where(['type' => 'portal', 'contactId' => $cids, 'isActive' => true])->find() as $u) {
                        $ids[] = $u->getId();
                    }
                }
            }
        } catch (\Throwable $x) {
        }

        return $ids;
    }

    /** the Nebras team: admins and every staff user who has a department or the confirm right */
    private function staffUsers(): array
    {
        $ids = [];

        try {
            foreach ($this->entityManager->getRDBRepository('User')->where(['type' => ['admin', 'regular'], 'isActive' => true])->find() as $u) {
                $d = $u->get('cDepartments');

                if ($u->isAdmin() || (is_array($d) && $d) || $u->get('cCanConfirmTravel')) {
                    $ids[] = $u->getId();
                }
            }
        } catch (\Throwable $x) {
        }

        return $ids;
    }

    private function staffUb(string $id): Entity
    {
        if ($this->user->isPortal()) {
            throw new Forbidden('Only the Nebras team can review a booking.');
        }

        $e = $id !== '' ? $this->entityManager->getEntityById('CPackageBooking', $id) : null;

        if (!$e) {
            throw new NotFound('Booking not found.');
        }

        if ($e->get('stage') !== 'UB' || in_array($e->get('status'), ['Cancelled', 'Expired', 'Confirmed'], true)) {
            throw new BadRequest('Only a booking (UB) waiting for the office can be reviewed.');
        }

        return $e;
    }

    private function depts(Entity $e): array
    {
        $d = json_decode((string) $e->get('departments'), true);
        $d = is_array($d) ? $d : [];
        $out = [];

        foreach (self::DEPTS as $i => $n) {
            $x = $d[$i] ?? [];
            $out[] = ['s' => (int) ($x['s'] ?? 0), 'by' => (string) ($x['by'] ?? ''), 'at' => (string) ($x['at'] ?? '')];
        }

        return $out;
    }

    private function addLog(Entity $e, string $act, string $note): void
    {
        $l = json_decode((string) $e->get('reviewLog'), true);
        $l = is_array($l) ? $l : [];
        $l[] = ['at' => gmdate('Y-m-d H:i:s'), 'by' => (string) $this->user->get('name'), 'act' => $act, 'note' => $note];
        $e->set('reviewLog', json_encode($l));
    }

    private function canConfirmTravel(): bool
    {
        return !$this->user->isPortal() && ($this->user->isAdmin() || (bool) $this->user->get('cCanConfirmTravel'));
    }

    /** GET CPackageBooking/action/reviewState?id= : the lines, the history and whether this user may Confirm for Travelling */
    public function getActionReviewState(Request $request, Response $response): array
    {
        $e = $this->staffUb((string) $request->getQueryParam('id'));
        $l = json_decode((string) $e->get('reviewLog'), true);

        return ['depts' => $this->depts($e), 'names' => self::DEPTS, 'log' => is_array($l) ? $l : [], 'note' => (string) $e->get('reviewNote'), 'flowStatus' => $e->get('flowStatus'), 'canConfirm' => $this->canConfirmTravel(), 'mine' => $this->myLines(), 'isAdmin' => $this->user->isAdmin(), 'hold' => $this->holdLines($e)];
    }

    /** HKHOLD190: the space held in the Kurki for this UB, line by line */
    private function holdLines(Entity $e): array
    {
        $h = json_decode((string) $e->get('spaceHold'), true);

        return is_array($h) && is_array($h['lines'] ?? null) ? $h['lines'] : [];
    }

    /** POST CPackageBooking/action/hold {id}: check the space again (after a hotel or room change, or when a hotel had no space) */
    public function postActionHold(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->staffUb((string) ($d->id ?? ''));

        if (!in_array(3, $this->myLines(), true)) {
            throw new Forbidden('This line belongs to another department.');
        }

        $this->entityManager->saveEntity($e, ['hkReview' => true, 'hkHoldRecheck' => true]);
        $e = $this->entityManager->getEntityById('CPackageBooking', $e->getId());

        return ['hold' => $this->holdLines($e), 'depts' => $this->depts($e)];
    }

    /** POST CPackageBooking/action/review {id, act: pending|draft|correction, note} */
    public function postActionReview(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->staffUb((string) ($d->id ?? ''));
        $act = (string) ($d->act ?? '');
        $note = trim((string) ($d->note ?? ''));

        if (!in_array($act, ['pending', 'draft', 'correction'], true)) {
            throw new BadRequest('Choose Pending, Final Draft or Request Correction.');
        }

        if ($act !== 'draft' && $note === '') {
            throw new BadRequest($act === 'pending' ? 'Write what we are waiting for.' : 'Write what the agent must correct.');
        }

        if ($act === 'draft') {
            $e->set('flowStatus', 'Final Draft');
        } elseif ($act === 'correction') {
            $e->set('flowStatus', 'Awaiting Corrections');
            $e->set('reviewNote', strtoupper($note));
        }

        $this->addLog($e, $act, strtoupper($note));
        $this->entityManager->saveEntity($e, ['hkReview' => true]);

        if ($act === 'correction') {
            $this->notify($this->agentUsers($e), 'UB# ' . $e->get('name') . ' needs a correction: ' . strtoupper($note), $e);
        }

        return ['flowStatus' => $e->get('flowStatus')];
    }

    /** POST CPackageBooking/action/department {id, line 0-6, state 0|1|2} */
    public function postActionDepartment(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->staffUb((string) ($d->id ?? ''));
        $i = (int) ($d->line ?? -1);
        $s = (int) ($d->state ?? -1);

        if ($i < 0 || $i >= count(self::DEPTS) || $s < 0 || $s > 2) {
            throw new BadRequest('Unknown department line.');
        }

        if (!in_array($i, $this->myLines(), true)) {
            throw new Forbidden('This line belongs to another department.');
        }

        $dep = $this->depts($e);
        $dep[$i] = ['s' => $s, 'by' => $s ? (string) $this->user->get('name') : '', 'at' => $s ? gmdate('Y-m-d H:i:s') : ''];
        $e->set('departments', json_encode($dep));
        $any = count(array_filter($dep, fn($x) => $x['s'] > 0)) > 0;

        if ($any && $e->get('flowStatus') !== 'Awaiting Corrections') {
            $e->set('flowStatus', $dep[0]['s'] !== 2 ? 'Pending Financial Clearance' : ($dep[1]['s'] !== 2 ? 'Visa Processing' : 'Final Draft'));
        }

        $this->addLog($e, 'line', self::DEPTS[$i] . ': ' . ['Pending', 'In progress', 'Done'][$s]);
        $this->entityManager->saveEntity($e, ['hkReview' => true]);
        $this->notify(array_merge($this->agentUsers($e), $this->staffUsers()), 'UB# ' . $e->get('name') . ': ' . self::DEPTS[$i] . ' is now ' . ['Pending', 'In progress', 'Done'][$s] . '. Status: ' . $e->get('flowStatus') . '.', $e);

        return ['depts' => $dep, 'flowStatus' => $e->get('flowStatus')];
    }

    /** POST CPackageBooking/action/confirmTravel {id} : only with the right, and only when every line is Done: UB becomes UV */
    public function postActionConfirmTravel(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->staffUb((string) ($d->id ?? ''));

        if (!$this->canConfirmTravel()) {
            throw new Forbidden('You do not have the right to Confirm for Travelling.');
        }

        foreach ($this->depts($e) as $x) {
            if ($x['s'] !== 2) {
                throw new BadRequest('Every department line must be Done first.');
            }
        }

        $e->set(['status' => 'Confirmed', 'holdExpiry' => null]);

        if (!$e->get('paymentMethod')) {
            $e->set('paymentMethod', 'On Account');
        }

        $this->addLog($e, 'confirm', 'Confirmed for Travelling');
        $this->entityManager->saveEntity($e, ['hkReview' => true]);
        $this->notify($this->agentUsers($e), 'Booking ' . $e->get('name') . ' is confirmed for travel. It is now a UV#, and your travel voucher (TV) will follow.', $e);

        return ['id' => $e->getId(), 'stage' => $e->get('stage'), 'flowStatus' => $e->get('flowStatus')];
    }

    /** HKDEP184: GET CPackageBooking/action/staffRights : who may confirm for travelling and which department lines each staff user has (admin only) */
    public function getActionStaffRights(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden('Only the admin can give these rights.');
        }

        $out = [];

        foreach ($this->entityManager->getRDBRepository('User')->where(['type' => ['admin', 'regular'], 'isActive' => true])->order('name')->find() as $u) {
            $d = $u->get('cDepartments');
            $out[] = ['id' => $u->getId(), 'name' => (string) $u->get('name'), 'userName' => (string) $u->get('userName'), 'admin' => (bool) $u->isAdmin(), 'confirm' => (bool) $u->get('cCanConfirmTravel'), 'depts' => is_array($d) ? array_values($d) : []];
        }

        return ['users' => $out, 'keys' => self::KEYS, 'names' => self::DEPTS];
    }

    /** HKDEP184: POST CPackageBooking/action/setRight {userId, what: confirm|dept, key, on} (admin only) */
    public function postActionSetRight(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden('Only the admin can give these rights.');
        }

        $d = $request->getParsedBody();
        $u = $this->entityManager->getEntityById('User', (string) ($d->userId ?? ''));

        if (!$u || !in_array($u->get('type'), ['admin', 'regular'], true)) {
            throw new NotFound('User not found.');
        }

        $on = !empty($d->on);

        if (($d->what ?? '') === 'confirm') {
            $u->set('cCanConfirmTravel', $on);
        } elseif (($d->what ?? '') === 'dept' && in_array($d->key ?? '', self::KEYS, true)) {
            $cur = $u->get('cDepartments');
            $cur = is_array($cur) ? $cur : [];
            $cur = $on ? array_values(array_unique(array_merge($cur, [$d->key]))) : array_values(array_diff($cur, [$d->key]));
            $u->set('cDepartments', $cur);
        } else {
            throw new BadRequest('Unknown right.');
        }

        $this->entityManager->saveEntity($u, ['silent' => true]);

        return ['ok' => true];
    }
}
