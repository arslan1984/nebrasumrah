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
        $this->notify($this->staffUsers($e), 'UB# ' . $e->get('name') . ' submitted by ' . $e->get('agentName') . '. Pending Review.', $e);

        return ['id' => $e->getId(), 'name' => $e->get('name'), 'stage' => $e->get('stage'), 'flowStatus' => $e->get('flowStatus'), 'totalAmount' => $e->get('totalAmount')];
    }

    /** HKTBA292: POST CPackageBooking/action/tbaAddBeds {id, passengers} : more beds on the same UR, at the held rates */
    public function postActionTbaAddBeds(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $add = json_decode((string) ($d->passengers ?? '[]'), true);
        $old = json_decode((string) $e->get('passengers'), true);
        $old = is_array($old) ? array_values($old) : [];
        $e->set('passengers', json_encode(array_merge($old, is_array($add) ? array_values($add) : [])));
        $this->entityManager->saveEntity($e, ['tbaAdd' => true]);

        return ['id' => $e->getId(), 'name' => $e->get('name'), 'seats' => $e->get('seats'), 'totalPkr' => $e->get('totalPkr'), 'totalSar' => $e->get('totalSar')];
    }

    /* HKPI461: passport photos kept for the office to verify: data/hk-passports/<booking id>/<passport no>.img */
    private function pimgDir(string $id): string
    {
        return dirname(__DIR__, 4) . '/data/hk-passports/' . preg_replace('/[^A-Za-z0-9]/', '', $id);
    }

    private function pimgKey(string $p): string
    {
        $k = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', $p));

        if ($k === '' || strlen($k) > 20) {
            throw new BadRequest('Passport number missing.');
        }

        return $k;
    }

    /** the agent side (own booking) or the Nebras team of the booking's office may look at the photos */
    private function pimgRead(string $id): Entity
    {
        if ($this->user->isPortal()) {
            return $this->mine($id);
        }

        $e = null;

        if ($id !== '') {
            if ($this->user->isAdmin()) {
                $e = $this->entityManager->getEntityById('CPackageBooking', $id);
            } else {
                $q = $this->scopedUbs()->where(['id' => $id])->build();
                $e = $this->entityManager->getRDBRepository('CPackageBooking')->clone($q)->findOne();
            }
        }

        if (!$e) {
            throw new NotFound('Booking not found.');
        }

        return $e;
    }

    /** POST CPackageBooking/action/savePassportImage {id, passport, data}: data is a jpeg / png data URL */
    public function postActionSavePassportImage(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->mine((string) ($d->id ?? ''));
        $k = $this->pimgKey((string) ($d->passport ?? ''));
        $m = [];

        /* HKPH462: the agent can change a photo until the booking is final */
        if ($this->user->isPortal() && ($e->get('stage') === 'TV' || $e->get('flowStatus') === 'Confirmed for Travel' || $e->get('status') === 'Cancelled')) {
            throw new BadRequest('This booking is final. Ask Nebras to change the photo.');
        }

        if (!preg_match('#^data:image/(jpeg|png);base64,(.+)$#s', (string) ($d->data ?? ''), $m)) {
            throw new BadRequest('This is not a picture.');
        }

        $bin = base64_decode($m[2], true);

        if ($bin === false || strlen($bin) < 200 || strlen($bin) > 3000000 || @getimagesizefromstring($bin) === false) {
            throw new BadRequest('The picture is damaged or too large.');
        }

        $dir = $this->pimgDir((string) $e->getId());

        if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
            throw new BadRequest('The picture could not be saved.');
        }

        if (@file_put_contents($dir . '/' . $k . '.img', $bin) === false) {
            throw new BadRequest('The picture could not be saved.');
        }

        return ['ok' => true];
    }

    /** HKPH462: GET CPackageBooking/action/passportList?id= : the passengers of the booking and whether a photo is kept for each */
    public function getActionPassportList(Request $request, Response $response): array
    {
        $e = $this->mine((string) $request->getQueryParam('id'));
        $ps = json_decode((string) $e->get('passengers'), true);
        $out = [];

        foreach (is_array($ps) ? $ps : [] as $p) {
            $no = strtoupper((string) preg_replace('/[^A-Za-z0-9]/', '', (string) ($p['passport'] ?? '')));

            if ($no === '' || strlen($no) > 20) {
                continue;
            }

            $nm = trim((string) ($p['givenName'] ?? '') . ' ' . (string) ($p['surname'] ?? ''));
            $out[] = ['passport' => $no, 'name' => $nm !== '' ? strtoupper($nm) : strtoupper((string) ($p['name'] ?? '')), 'has' => is_file($this->pimgDir((string) $e->getId()) . '/' . $no . '.img')];
        }

        return ['list' => $out, 'final' => ($e->get('stage') === 'TV' || $e->get('flowStatus') === 'Confirmed for Travel')];
    }

    /** HKUD476: GET CPackageBooking/action/uvHelp : the instructions and help line printed at the bottom of an approved UV (data/hotel-kurki-voucher.json, same as the Travel Voucher) */
    public function getActionUvHelp(Request $request, Response $response): array
    {
        $d = ['supportPhone' => '', 'supportMakkah' => '', 'supportMadinah' => '', 'supportTransport' => '', 'email' => '', 'website' => '', 'checkInTime' => '3:00 PM', 'checkOutTime' => '12:00 PM'];
        $f = dirname(__DIR__, 4) . '/data/hotel-kurki-voucher.json';
        $j = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;
        $c = is_array($j) ? array_merge($d, $j) : $d;

        $notes = [
            'Please carry this voucher with you during your travel.',
            'Check-in time is ' . $c['checkInTime'] . ' and check-out time is ' . $c['checkOutTime'] . ', Saudi Arabia time (unless otherwise advised).',
            'Guest must present valid passport at check-in.',
            'Any changes are subject to hotel policy and availability.',
        ];

        if (!empty($c['notes']) && is_array($c['notes'])) {
            $notes = [];

            foreach ($c['notes'] as $n) {
                if (stripos((string) $n, 'contact our support team') === false) {
                    $notes[] = rtrim((string) $n, '.') . '.';
                }
            }
        }

        $help = [];

        foreach ([['Makkah', 'supportMakkah'], ['Madinah', 'supportMadinah'], ['Transport', 'supportTransport'], ['Support', 'supportPhone']] as [$l, $k]) {
            if (trim((string) $c[$k]) !== '') {
                $help[] = [$l, trim((string) $c[$k])];
            }
        }

        return ['notes' => $notes, 'help' => $help, 'email' => trim((string) $c['email']), 'website' => trim((string) $c['website'])];
    }

    /** HKUV474: GET CPackageBooking/action/uvLink?id= : the no-login read-only link of an approved booking, for the QR of its voucher */
    public function getActionUvLink(Request $request, Response $response): array
    {
        $e = $this->pimgRead((string) $request->getQueryParam('id'));

        if ($e->get('stage') !== 'TV') {
            return ['url' => ''];
        }

        return ['url' => \Espo\Custom\Classes\HotelKurki\UvLink::url($this->config, (string) $request->getHeader('Host'), (string) $e->getId())];
    }

    /** GET CPackageBooking/action/passportImage?id=&passport= : {data: data URL} or {data: ''} when none was kept */
    public function getActionPassportImage(Request $request, Response $response): array
    {
        $e = $this->pimgRead((string) $request->getQueryParam('id'));
        $k = $this->pimgKey((string) $request->getQueryParam('passport'));
        $f = $this->pimgDir((string) $e->getId()) . '/' . $k . '.img';

        if (!is_file($f)) {
            return ['data' => ''];
        }

        $bin = (string) file_get_contents($f);
        $i = @getimagesizefromstring($bin);

        return ['data' => 'data:' . (($i && !empty($i['mime'])) ? $i['mime'] : 'image/jpeg') . ';base64,' . base64_encode($bin)];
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
        $this->notify($this->staffUsers($e), 'UB# ' . $e->get('name') . ': the agent sent the corrected details. Pending Review.', $e);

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
    private function staffUsers(?Entity $e = null): array
    {
        $ids = [];
        $root = $e ? $this->ubOfficeRoot($e) : null; /* HKOFFICE219: only the office that owns the UB (and the admin) hear about it */

        try {
            foreach ($this->entityManager->getRDBRepository('User')->where(['type' => ['admin', 'regular'], 'isActive' => true])->find() as $u) {
                $d = $u->get('cDepartments');

                if ($u->isAdmin()) {
                    $ids[] = $u->getId();
                } elseif (((is_array($d) && $d) || $u->get('cCanConfirmTravel')) && (!$e || $this->officeRootOf($u) === $root)) {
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

        $e = null;

        if ($id !== '') {
            $q = $this->scopedUbs()->where(['id' => $id])->build(); /* HKOFFICE219: only inside the login's own office */
            $e = $this->entityManager->getRDBRepository('CPackageBooking')->clone($q)->findOne();
        }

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

        return ['depts' => $this->depts($e), 'names' => self::DEPTS, 'log' => is_array($l) ? $l : [], 'note' => (string) $e->get('reviewNote'), 'flowStatus' => $e->get('flowStatus'), 'canConfirm' => $this->canConfirmTravel(), 'mine' => $this->myLines(), 'isAdmin' => $this->user->isAdmin(), 'hold' => $this->holdLines($e), 'manual' => ($this->deptData($e)['hotel']['manual'] ?? [])]; /* HKMAN263 */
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

        if ($s === 2) {
            $miss = $this->deptGate($e, $i);

            if ($miss) {
                throw new BadRequest('Cannot mark Done yet: ' . implode('; ', $miss) . '.');
            }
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
        $this->notify(array_merge($this->agentUsers($e), $this->staffUsers($e)), 'UB# ' . $e->get('name') . ': ' . self::DEPTS[$i] . ' is now ' . ['Pending', 'In progress', 'Done'][$s] . '. Status: ' . $e->get('flowStatus') . '.', $e);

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

        /* HKONACC218: an unpaid booking confirmed for travelling is charged to the agent account, not left as Cash */
        if (!$e->get('paymentMethod') || (float) $e->get('paidAmount') < (float) $e->get('totalAmount')) {
            $e->set('paymentMethod', 'On Account');
        }

        $this->addLog($e, 'confirm', 'Confirmed for Travelling');
        $this->entityManager->saveEntity($e, ['hkReview' => true]);
        $this->notify($this->agentUsers($e), 'Booking ' . $e->get('name') . ' is confirmed for travel. It is now a UV#, and your travel voucher (TV) will follow.', $e);

        return ['id' => $e->getId(), 'stage' => $e->get('stage'), 'flowStatus' => $e->get('flowStatus')];
    }

    /** HKOFFICE219: the office (sub admin) a login works in: null = Nebras head office / admin */
    private function officeRootOf(\Espo\Entities\User $u): ?string
    {
        if ($u->isAdmin() || $u->isPortal()) {
            return null;
        }

        $lv = \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($u);

        if ($lv === 'Sub Admin') {
            return $u->getId();
        }

        if ($lv === 'Office Staff') {
            $r = (string) $u->get('reportsToId');

            return $r !== '' ? $r : $u->getId();
        }

        return null;
    }

    /** the sub admin office a UB belongs to (null = head office), found through whoever made it and the agent's own logins */
    private function ubOfficeRoot(Entity $e): ?string
    {
        $ids = array_merge($e->get('createdById') ? [(string) $e->get('createdById')] : [], $this->agentUsers($e));

        foreach (array_unique($ids) as $id) {
            $u = $this->entityManager->getEntityById('User', $id);

            for ($n = 0; $u && $n < 6; $n++) {
                if (\Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($u) === 'Sub Admin') {
                    return $u->getId();
                }

                $r = (string) $u->get('reportsToId');
                $u = $r !== '' ? $this->entityManager->getEntityById('User', $r) : null;
            }
        }

        return null;
    }

    /** CPackageBooking select limited to this login's office (the same scope as the booking list) */
    private function scopedUbs(): \Espo\ORM\Query\SelectBuilder
    {
        $qb = $this->entityManager->getQueryBuilder()->select()->from('CPackageBooking');
        (new \Espo\Custom\Classes\HotelKurki\Select\SubAdminScope($this->user, $this->entityManager))->apply($qb);

        return $qb;
    }

    private function rightsLevel(): string
    {
        return $this->user->isAdmin() ? 'admin' : (\Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($this->user) === 'Sub Admin' ? 'sub' : '');
    }

    private function rightLog(\Espo\Entities\User $target, string $text): void
    {
        $who = (string) ($this->user->get('name') ?: $this->user->get('userName'));
        $tn = (string) ($target->get('name') ?: $target->get('userName'));

        try {
            $this->entityManager->createEntity('CChangeLog', [
                'name' => 'Staff rights ' . $tn . ' - ' . $text, 'actor' => $who, 'actorId' => $this->user->getId(), 'level' => \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($this->user),
                'action' => 'Updated', 'targetType' => 'Staff rights', 'targetId' => $target->getId(), 'targetName' => $tn, 'details' => $text, 'changes' => '[]',
            ]);
        } catch (\Throwable $x) {
        }

        if (!$this->user->isAdmin()) {
            foreach ($this->entityManager->getRDBRepository('User')->where(['type' => 'admin', 'isActive' => true])->find() as $a) {
                try {
                    $this->entityManager->createEntity('Notification', ['type' => 'Message', 'userId' => $a->getId(), 'message' => $who . ' changed staff rights of ' . $tn . ': ' . $text]);
                } catch (\Throwable $x) {
                }
            }
        }
    }

    /** a sub admin's ceiling: the lines (and confirm) the admin gave him */
    private function ceilingOf(\Espo\Entities\User $u): array
    {
        $d = $u->get('cDepartments');

        return ['depts' => is_array($d) ? array_values($d) : [], 'confirm' => (bool) $u->get('cCanConfirmTravel')];
    }

    /** HKTRACK221: GET CPackageBooking/action/track?id= : the agent's own view of where a booking stands (status words only, no staff names, notes or costs) */
    public function getActionTrack(Request $request, Response $response): array
    {
        $id = (string) $request->getQueryParam('id');

        if ($this->user->isPortal()) {
            $e = $this->mine($id);
        } else {
            $e = null;

            if ($id !== '') {
                $q = $this->scopedUbs()->where(['id' => $id])->build();
                $e = $this->entityManager->getRDBRepository('CPackageBooking')->clone($q)->findOne();
            }

            if (!$e) {
                throw new NotFound('Booking not found.');
            }
        }

        if (!in_array((string) $e->get('stage'), ['UB', 'TV'], true)) {
            throw new BadRequest('Tracking starts when the passenger details are sent (UB).');
        }

        $dep = $this->depts($e);
        $dd = $this->deptData($e);
        $pax = $this->paxOf($e);
        $n = count($pax);
        $tv = $e->get('stage') === 'TV';
        $corr = $e->get('flowStatus') === 'Awaiting Corrections';
        $cnt = function (array $a, callable $f): int {
            return count(array_filter($a, $f));
        };
        $sv = fn(int $i): string => $tv || $dep[$i]['s'] === 2 ? 'done' : ($dep[$i]['s'] === 1 ? 'prog' : 'wait');
        $steps = [];

        $fin = $sv(0);
        $steps[] = ['key' => 'fin', 'name' => 'Payment and credit', 'st' => $fin, 'text' => $fin === 'done' ? (isset($dd['fin']['invoice']['total']) ? 'Invoice confirmed: PKR ' . number_format((float) $dd['fin']['invoice']['total']) : 'Confirmed') : ($fin === 'prog' ? 'Being checked' : 'Waiting for the office')];

        $dc = $sv(2);
        $ok = $cnt((array) ($dd['docs']['pax'] ?? []), fn($x) => !empty($x['ok']));
        $steps[] = ['key' => 'docs', 'name' => 'Passports', 'st' => $corr ? 'act' : $dc, 'text' => $corr ? ((string) $e->get('reviewNote') ?: 'Please send the corrected details.') : ($dc === 'done' ? $n . ' of ' . $n . ' verified' : ($dc === 'prog' ? $ok . ' of ' . $n . ' verified' : 'Waiting for the office'))];

        $vs = $sv(1);
        $iss = $cnt((array) ($dd['visa']['pax'] ?? []), fn($x) => ($x['status'] ?? '') === 'Issued');
        $steps[] = ['key' => 'visa', 'name' => 'Visa', 'st' => $vs, 'text' => $vs === 'done' ? $iss . ' of ' . $n . ' issued' : ($vs === 'prog' ? $iss . ' of ' . $n . ' issued so far' : 'Starts after passports')];

        $h = $sv(3);
        $steps[] = ['key' => 'hotel', 'name' => 'Hotel', 'st' => $h, 'text' => $h === 'done' ? 'Hotels confirmed' : ($h === 'prog' ? 'Being arranged' : 'Waiting for the office')];

        $f = $sv(4);
        $steps[] = ['key' => 'flight', 'name' => 'Flight', 'st' => $f, 'text' => $f === 'done' ? 'Ticket confirmed' : ($f === 'prog' ? 'Being issued' : 'Waiting for the office')];

        $t = $sv(5);
        $tl = $this->transportLegs($e);
        $ta = count(array_filter([$tl['arr'], $tl['dep']], fn($x) => $x['sent'] && in_array($x['status'], ['ASSIGNED', 'DONE'], true)));
        $tsent = $tl['arr']['sent'] || $tl['dep']['sent'];
        $steps[] = ['key' => 'transport', 'name' => 'Transport', 'st' => $t === 'wait' && $tsent ? 'prog' : $t, 'text' => $t === 'done' ? 'Transport assigned' : ($tsent ? $ta . ' of 2 transfers assigned' : ($t === 'prog' ? 'Being assigned' : 'Assigned before departure'))];

        $steps[] = ['key' => 'ready', 'name' => 'Ready to travel', 'st' => $tv ? 'done' : 'wait', 'text' => $tv ? 'Your travel voucher is ready' : 'Your travel voucher appears here'];

        $done = count(array_filter($steps, fn($s) => $s['st'] === 'done'));
        $g = $e->get('packageId') ? $this->entityManager->getEntityById('CPackage', $e->get('packageId')) : null;

        return ['id' => $e->getId(), 'name' => (string) $e->get('name'), 'package' => (string) ($e->get('packageName') ?: ($g ? $g->get('name') : '')), 'depart' => $this->departOf($g), 'route' => $g ? (string) $g->get('route') : '',
            'pax' => $n, 'steps' => $steps, 'done' => $done, 'total' => count($steps), 'action' => $corr, 'voucherNo' => (string) $e->get('voucherNo'), 'cancelled' => in_array($e->get('status'), ['Cancelled', 'Expired'], true)];
    }

    /** HKDEP184 + HKOFFICE219: GET CPackageBooking/action/staffRights : the admin sees every office; a sub admin only his own staff and his own ceiling */
    public function getActionStaffRights(Request $request, Response $response): array
    {
        $lv = $this->rightsLevel();

        if ($lv === '') {
            throw new Forbidden('Only the admin or a sub admin can open staff rights.');
        }

        $where = $lv === 'admin' ? ['type' => ['admin', 'regular'], 'isActive' => true] : ['type' => 'regular', 'isActive' => true, 'reportsToId' => $this->user->getId()];
        $out = [];

        foreach ($this->entityManager->getRDBRepository('User')->where($where)->order('name')->find() as $u) {
            $c = $this->ceilingOf($u);
            $out[] = ['id' => $u->getId(), 'name' => (string) $u->get('name'), 'userName' => (string) $u->get('userName'), 'admin' => (bool) $u->isAdmin(), 'confirm' => $c['confirm'], 'depts' => $c['depts'],
                'level' => \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($u), 'boss' => (string) ($u->get('reportsToId') ?: '')];
        }

        $me = $lv === 'admin' ? ['depts' => self::KEYS, 'confirm' => true] : $this->ceilingOf($this->user);

        return ['users' => $out, 'keys' => self::KEYS, 'names' => self::DEPTS, 'isAdmin' => $lv === 'admin', 'ceiling' => $me, 'office' => $lv === 'sub' ? (string) ($this->user->get('name') ?: $this->user->get('userName')) : ''];
    }

    /** HKDEP184 + HKOFFICE219: POST CPackageBooking/action/setRight {userId, what: confirm|dept, key, on}: admin for anybody; a sub admin only for his own office staff and only what he holds himself */
    public function postActionSetRight(Request $request, Response $response): array
    {
        $lv = $this->rightsLevel();

        if ($lv === '') {
            throw new Forbidden('Only the admin or a sub admin can give these rights.');
        }

        $d = $request->getParsedBody();
        $u = $this->entityManager->getEntityById('User', (string) ($d->userId ?? ''));

        if (!$u || !in_array($u->get('type'), ['admin', 'regular'], true)) {
            throw new NotFound('User not found.');
        }

        if ($lv === 'sub' && (string) $u->get('reportsToId') !== $this->user->getId()) {
            throw new Forbidden('You can change rights only for your own staff.');
        }

        $on = !empty($d->on);
        $boss = ((string) $u->get('reportsToId') !== '' && \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($u) === 'Office Staff') ? $this->entityManager->getEntityById('User', (string) $u->get('reportsToId')) : null;
        $cap = $boss ? $this->ceilingOf($boss) : null;
        $what = (string) ($d->what ?? '');
        $key = (string) ($d->key ?? '');
        $text = '';

        if ($what === 'confirm') {
            if ($on && $cap && !$cap['confirm']) {
                throw new Forbidden('Not given to the office by the admin.');
            }

            $u->set('cCanConfirmTravel', $on);
            $text = ($on ? 'Gave' : 'Removed') . ' Confirm for Travelling';
        } elseif ($what === 'dept' && in_array($key, self::KEYS, true)) {
            if ($on && $cap && !in_array($key, $cap['depts'], true)) {
                throw new Forbidden('Not given to the office by the admin.');
            }

            $cur = $u->get('cDepartments');
            $cur = is_array($cur) ? $cur : [];
            $cur = $on ? array_values(array_unique(array_merge($cur, [$key]))) : array_values(array_diff($cur, [$key]));
            $u->set('cDepartments', $cur);
            $text = ($on ? 'Gave ' : 'Removed ') . self::DEPTS[array_search($key, self::KEYS, true)];
        } else {
            throw new BadRequest('Unknown right.');
        }

        $this->entityManager->saveEntity($u, ['silent' => true]);
        $this->rightLog($u, $text);

        /* taking a line away from a sub admin takes it away from his staff too */
        if (!$on && \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($u) === 'Sub Admin') {
            foreach ($this->entityManager->getRDBRepository('User')->where(['reportsToId' => $u->getId(), 'type' => 'regular'])->find() as $s) {
                if ($what === 'confirm' && $s->get('cCanConfirmTravel')) {
                    $s->set('cCanConfirmTravel', false);
                    $this->entityManager->saveEntity($s, ['silent' => true]);
                    $this->rightLog($s, 'Removed Confirm for Travelling (taken from the office)');
                } elseif ($what === 'dept') {
                    $sd = $s->get('cDepartments');

                    if (is_array($sd) && in_array($key, $sd, true)) {
                        $s->set('cDepartments', array_values(array_diff($sd, [$key])));
                        $this->entityManager->saveEntity($s, ['silent' => true]);
                        $this->rightLog($s, 'Removed ' . self::DEPTS[array_search($key, self::KEYS, true)] . ' (taken from the office)');
                    }
                }
            }
        }

        return ['ok' => true];
    }

    /** GET CPackageBooking/action/rightsLog : the admin sees all changes; a sub admin only those he made or that touched his own staff */
    public function getActionRightsLog(Request $request, Response $response): array
    {
        $lv = $this->rightsLevel();

        if ($lv === '') {
            throw new Forbidden('Only the admin or a sub admin can open the rights log.');
        }

        $w = ['targetType' => 'Staff rights'];

        if ($lv === 'sub') {
            $ids = [$this->user->getId()];

            foreach ($this->entityManager->getRDBRepository('User')->select(['id'])->where(['reportsToId' => $this->user->getId()])->find() as $s) {
                $ids[] = $s->getId();
            }

            $w['OR'] = [['actorId' => $this->user->getId()], ['targetId' => $ids]];
        }

        $out = [];

        foreach ($this->entityManager->getRDBRepository('CChangeLog')->where($w)->order('createdAt', 'DESC')->limit(0, 100)->find() as $l) {
            $out[] = ['at' => (string) $l->get('createdAt'), 'actor' => (string) $l->get('actor'), 'level' => (string) $l->get('level'), 'target' => (string) $l->get('targetName'), 'text' => (string) $l->get('details')];
        }

        return ['log' => $out];
    }

    /* HKDEPT213: department queue, per-department workspaces and gates for the UB lines */
    /** HKTR421: GET CPackageBooking/action/transportView?id=  the transport legs the Transport team assigned, for the UR / UB document */
    public function getActionTransportView(Request $request, Response $response): array
    {
        $id = (string) $request->getQueryParam('id');
        $e = $id !== '' ? $this->entityManager->getEntityById('CPackageBooking', $id) : null;

        if (!$e) {
            throw new NotFound('Reservation not found.');
        }

        $u = $this->user;

        if (!$u->isAdmin() && !($u->getId() && $e->get('createdById') === $u->getId()) && !$this->acl->checkEntityRead($e)) {
            throw new Forbidden();
        }

        $dd = $this->deptData($e);
        $out = [];

        foreach (array_keys(self::TLEG) as $k) {
            $rid = (string) ($dd['transport']['legs'][$k]['reqId'] ?? '');
            $q = $rid !== '' ? $this->entityManager->getEntityById('CTransportRequest', $rid) : null;

            if (!$q || $q->get('status') === 'CANCELLED') {
                continue;
            }

            $st = (string) $q->get('status');
            $tid = (string) $q->get('tripId');
            $trip = $tid !== '' ? $this->entityManager->getEntityById('CTransportTrip', $tid) : null;
            $asg = in_array($st, ['ASSIGNED', 'DONE'], true);
            $out[] = [
                'key' => $k, 'route' => str_replace(' - ', ' → ', (string) $q->get('route')), 'date' => (string) $q->get('travelDate'),
                'assigned' => $asg, 'transporter' => $asg && $trip ? strtoupper(trim((string) ($trip->get('vendorName') ?: ''))) : '',
            ];
        }

        $rows = [];

        try {
            $rows = \Espo\Custom\Classes\HotelKurki\UrTransport::rows($this->entityManager, $e); /* HKTS428 */
        } catch (\Throwable $x) {
            $rows = [];
        }

        $vend = ['arr' => '', 'dep' => ''];

        foreach ($out as $l) {
            if (isset($vend[$l['key']]) && $l['assigned']) {
                $vend[$l['key']] = (string) $l['transporter'];
            }
        }

        foreach ($rows as $i => $r) {
            if ($r['transporter'] === '') {
                if (preg_match('/^JEDDAH AIRPORT\s*-/i', $r['route'])) {
                    $rows[$i]['transporter'] = $vend['arr'];
                } elseif (preg_match('/-\s*JEDDAH AIRPORT$/i', $r['route'])) {
                    $rows[$i]['transporter'] = $vend['dep'];
                }
            }
        }

        $hot = [];

        try {
            $hot = \Espo\Custom\Classes\HotelKurki\UrTransport::hotels($this->entityManager, $e); /* HKHS429 */
        } catch (\Throwable $x) {
            $hot = [];
        }

        return ['legs' => $out, 'rows' => $rows, 'hotels' => $hot];
    }

    private function deptData(Entity $e): array
    {
        $d = json_decode((string) $e->get('deptData'), true);

        return is_array($d) ? $d : [];
    }

    private function paxOf(Entity $e): array
    {
        $p = json_decode((string) $e->get('passengers'), true);

        return is_array($p) ? array_values($p) : [];
    }

    private function departOf(?Entity $g): string
    {
        if (!$g) {
            return '';
        }

        $d = (string) $g->get('departureDate');

        if ($d === '') {
            $o = json_decode((string) $g->get('outbound'), true);
            $d = is_array($o) && isset($o[0]['depDate']) ? (string) $o[0]['depDate'] : '';
        }

        return substr($d, 0, 10);
    }

    private function agentOf(Entity $e): ?Entity
    {
        return $e->get('agentId') ? $this->entityManager->getEntityById('CTravelAgent', (string) $e->get('agentId')) : null;
    }

    /** credit and payment position of this UB: covered by payment, by the agent's credit, or not covered */
    private function creditInfo(Entity $e): array
    {
        $a = $this->agentOf($e);
        $limit = $a ? (float) $a->get('creditLimit') : 0.0;
        $bal = $a ? (float) $a->get('balancePkr') : 0.0;
        $tot = (float) ($e->get('totalPkr') ?: $e->get('totalAmount'));
        $paid = (float) $e->get('paidAmount');
        $avail = $limit - $bal;

        return ['limit' => $limit, 'used' => $bal, 'available' => $avail, 'total' => $tot, 'paid' => $paid, 'byPayment' => $tot > 0 && $paid >= $tot, 'byCredit' => $limit > 0 && $tot <= $avail];
    }

    /** what is still missing before this line may be marked Done (empty = ready) */
    private function deptGate(Entity $e, int $i): array
    {
        $dd = $this->deptData($e);
        $pax = $this->paxOf($e);
        $m = [];

        if ($i === 0) {
            if (empty($dd['fin']['credit'])) {
                $m[] = 'Pass the credit and payment check';
            }

            if (empty($dd['fin']['invoice'])) {
                $m[] = 'Confirm the invoice';
            }
        } elseif ($i === 1) {
            if ($this->depts($e)[2]['s'] !== 2) {
                $m[] = 'Passports must be Done first';
            }

            $n = 0;

            foreach ($pax as $k => $p) {
                $v = $dd['visa']['pax'][$k] ?? [];

                if (!((($v['status'] ?? '') === 'Issued' && trim((string) ($v['number'] ?? '')) !== '') || trim((string) ($v['reason'] ?? '')) !== '')) {
                    $n++;
                }
            }

            if ($n) {
                $m[] = $n . ' passenger(s) without an issued visa number or a reason';
            }
        } elseif ($i === 2) {
            $n = 0;

            foreach ($pax as $k => $p) {
                if (empty($dd['docs']['pax'][$k]['ok'])) {
                    $n++;
                }
            }

            if ($n) {
                $m[] = $n . ' passenger(s) not verified';
            }

            if ($e->get('flowStatus') === 'Awaiting Corrections') {
                $m[] = 'A correction is open with the agent';
            }
        } elseif ($i === 3) {
            $h = $this->holdLines($e);
            $man = $dd['hotel']['manual'] ?? []; /* HKHOTELMAN217 */
            $bad = array_filter($h, fn($l, $k) => !(($l['state'] ?? '') === 'Held' || (($l['state'] ?? '') === 'Book by hand' && !empty($man[$k]))), ARRAY_FILTER_USE_BOTH);

            if (!$h || $bad) {
                $m[] = 'Every hotel must be held in the Kurki, or marked as booked by hand';
            }
        } elseif ($i === 4) {
            if (trim((string) ($dd['flight']['pnr'] ?? '')) === '') {
                $m[] = 'Waiting for the PNR';
            }
        } elseif ($i === 5) {
            $legs = $this->transportLegs($e); /* HKTRANS224 */

            foreach (['arr' => 'Arrival transport', 'dep' => 'Departure transport'] as $k => $t) {
                if (!$this->transportOk($legs[$k], $dd, $k)) {
                    $m[] = $t . ($legs[$k]['sent'] ? ' is waiting for a vehicle on the Transport Board' : ' is not sent to the Transport Board');
                }
            }

            if ($legs['ex']['sent'] && !$this->transportOk($legs['ex'], $dd, 'ex')) {
                $m[] = 'Extra transport is waiting for a vehicle on the Transport Board';
            }
        } elseif ($i === 6) {
            $dep = $this->depts($e);

            for ($k = 0; $k < 6; $k++) {
                if ($dep[$k]['s'] !== 2) {
                    $m[] = self::DEPTS[$k] . ' is not Done';
                }
            }
        }

        return $m;
    }

    private function openUbs(): array
    {
        $out = [];
        $q = $this->scopedUbs()->where(['stage' => 'UB', 'status!=' => ['Cancelled', 'Expired', 'Confirmed']])->order('createdAt', 'DESC')->limit(0, 300)->build();
        $list = $this->entityManager->getRDBRepository('CPackageBooking')->clone($q)->find();

        foreach ($list as $e) {
            if ($this->acl->checkEntityRead($e)) {
                $out[] = $e;
            }
        }

        return $out;
    }

    /** GET CPackageBooking/action/queue : every open UB with its seven lines, and the lines this login works on */
    public function getActionQueue(Request $request, Response $response): array
    {
        if ($this->user->isPortal()) {
            throw new Forbidden('Only the Nebras team can open the department queue.');
        }

        $mine = $this->myLines();
        $pk = [];
        $items = [];

        foreach ($this->openUbs() as $e) {
            $pid = (string) $e->get('packageId');

            if (!array_key_exists($pid, $pk)) {
                $pk[$pid] = $pid !== '' ? $this->entityManager->getEntityById('CPackage', $pid) : null;
            }

            $dep = $this->depts($e);
            $wait = [];

            foreach ($mine as $i) {
                if ($dep[$i]['s'] !== 2) {
                    $g = $this->deptGate($e, $i);
                    $wait[$i] = $g ? $g[0] : 'Ready to mark Done';
                }
            }

            $items[] = [
                'id' => $e->getId(), 'name' => (string) $e->get('name'), 'agent' => (string) $e->get('agentName'), 'pax' => (int) $e->get('seats'),
                'depart' => $this->departOf($pk[$pid]), 'since' => (string) ($e->get('submittedAt') ?: $e->get('createdAt')), 'flow' => (string) $e->get('flowStatus'),
                'lines' => array_map(fn($x) => $x['s'], $dep), 'blockedDocs' => $e->get('flowStatus') === 'Awaiting Corrections', 'wait' => $wait,
            ];
        }

        usort($items, fn($a, $b) => strcmp($a['depart'] ?: '9999', $b['depart'] ?: '9999'));

        return ['items' => $items, 'mine' => $mine, 'names' => self::DEPTS, 'keys' => self::KEYS, 'isAdmin' => $this->user->isAdmin(), 'canDelegate' => $this->rightsLevel() !== '', 'amend' => $this->pendingAmend()];
    }

    /** GET CPackageBooking/action/deptState?id=&line= : one UB for one department: passengers, saved entries, what is missing */
    public function getActionDeptState(Request $request, Response $response): array
    {
        $e = $this->staffUb((string) $request->getQueryParam('id'));
        $i = (int) $request->getQueryParam('line');

        if ($i < 0 || $i >= count(self::DEPTS)) {
            throw new BadRequest('Unknown department line.');
        }

        $pid = (string) $e->get('packageId');
        $g = $pid !== '' ? $this->entityManager->getEntityById('CPackage', $pid) : null;
        $pax = array_map(fn($p) => ['name' => trim((string) ($p['givenName'] ?? $p['name'] ?? '') . ' ' . (string) ($p['surname'] ?? '')), 'passport' => (string) ($p['passport'] ?? ''), 'expiry' => (string) ($p['passportExpiry'] ?? ''), 'type' => (string) ($p['type'] ?? '')], $this->paxOf($e));

        return [
            'id' => $e->getId(), 'name' => (string) $e->get('name'), 'agent' => (string) $e->get('agentName'), 'route' => $g ? (string) $g->get('route') : '', 'depart' => $this->departOf($g),
            'flow' => (string) $e->get('flowStatus'), 'pax' => $pax, 'data' => $this->deptData($e), 'depts' => $this->depts($e), 'names' => self::DEPTS, 'mine' => $this->myLines(), 'tlegs' => $i === 5 ? $this->transportLegs($e) : null, 'amend' => array_slice(array_reverse((array) ($this->deptData($e)['fin']['amend'] ?? [])), 0, 20), 'canDecide' => $this->amendDecider($e), 'profit' => $this->profitOf($e), 'mofa' => $i === 1 ? $this->mofaMatches($e) : null, 'canAmend' => $this->amendAsker($e), 'total' => (float) $e->get('totalAmount'),
            'missing' => $this->deptGate($e, $i), 'credit' => $this->creditInfo($e), 'hold' => $this->holdLines($e), 'log' => json_decode((string) $e->get('reviewLog'), true) ?: [],
        ];
    }

    /** HKAMEND225: amendments (discount, extra charge, price correction) on an open UB. The sub admin of the office decides for his office, the admin for everything. */
    private const ATYPE = ['discount' => 'Discount', 'extra' => 'Extra charge', 'price' => 'Price correction'];

    private function amendDecider(Entity $e): bool
    {
        if ($this->user->isPortal()) {
            return false;
        }

        return $this->user->isAdmin() || ($this->rightsLevel() === 'sub' && $this->ubOfficeRoot($e) === $this->user->getId());
    }

    private function amendAsker(Entity $e): bool
    {
        return $this->amendDecider($e) || (!$this->user->isPortal() && in_array(0, $this->myLines(), true));
    }

    private function adminIds(): array
    {
        $out = [];

        foreach ($this->entityManager->getRDBRepository('User')->where(['type' => 'admin', 'isActive' => true])->find() as $a) {
            $out[] = $a->getId();
        }

        return $out;
    }

    /** puts the money change on the UB; the credit check and the invoice must be done again */
    private function amendApply(Entity $e, array &$dd, float $delta): void
    {
        $tot = round((float) $e->get('totalAmount') + $delta, 2);
        $pkr = round((float) $e->get('totalPkr') + $delta, 2);

        if ($tot <= 0) {
            throw new BadRequest('The booking total cannot go to zero or below.');
        }

        if ($pkr < 0) {
            throw new BadRequest('This takes more off than the PKR part of the price (' . number_format((float) $e->get('totalPkr')) . ').');
        }

        $e->set('totalAmount', $tot);
        $e->set('totalPkr', $pkr);
        unset($dd['fin']['credit'], $dd['fin']['invoice']);
        $dd['fin']['adjust'] = round((float) ($dd['fin']['adjust'] ?? 0) + $delta, 2);
        $dep = $this->depts($e);

        if ($dep[0]['s'] === 2) {
            $dep[0] = ['s' => 1, 'by' => '', 'at' => ''];
            $e->set('departments', json_encode($dep));
        }
    }

    private function amendLog(Entity $e, string $text): void
    {
        $who = (string) ($this->user->get('name') ?: $this->user->get('userName'));

        try {
            $this->entityManager->createEntity('CChangeLog', ['name' => 'UB# ' . $e->get('name') . ' - ' . $text, 'actor' => $who, 'actorId' => $this->user->getId(), 'level' => \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($this->user),
                'action' => 'Updated', 'targetType' => 'UB amendment', 'targetId' => $e->getId(), 'targetName' => (string) $e->get('name'), 'details' => $text, 'changes' => '[]']);
        } catch (\Throwable $x) {
        }
    }

    /** POST CPackageBooking/action/amend {id, type: discount|extra|price, amount, reason} */
    public function postActionAmend(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->staffUb((string) ($d->id ?? ''));

        if (!$this->amendAsker($e)) {
            throw new Forbidden('Only the Finance line, the sub admin of the office or the admin can ask for an amendment.');
        }

        $type = (string) ($d->type ?? '');

        if (!isset(self::ATYPE[$type])) {
            throw new BadRequest('Choose the type of amendment.');
        }

        $amt = round((float) ($d->amount ?? 0), 2);
        $reason = trim((string) ($d->reason ?? ''));

        if ($amt == 0.0 || abs($amt) > 50000000) {
            throw new BadRequest('Type the amount in PKR.');
        }

        if (mb_strlen($reason) < 3) {
            throw new BadRequest('Write the reason.');
        }

        $delta = $type === 'discount' ? -abs($amt) : ($type === 'extra' ? abs($amt) : $amt);

        if ((float) $e->get('totalAmount') + $delta <= 0) {
            throw new BadRequest('The booking total cannot go to zero or below.');
        }

        $dd = $this->deptData($e);
        $a = ['id' => 'a' . substr(md5(uniqid('', true)), 0, 8), 'type' => $type, 'delta' => $delta, 'reason' => strtoupper($reason), 'by' => (string) $this->user->get('name'), 'byId' => $this->user->getId(), 'at' => gmdate('Y-m-d H:i:s'), 'status' => 'pending'];
        $auto = $this->amendDecider($e);
        $label = self::ATYPE[$type] . ' PKR ' . number_format(abs($delta)) . ($delta < 0 ? ' off' : ' added');

        if ($auto) {
            $this->amendApply($e, $dd, $delta);
            $a['status'] = 'approved';
            $a['decidedBy'] = (string) $this->user->get('name');
            $a['decidedAt'] = gmdate('Y-m-d H:i:s');
        }

        $dd['fin']['amend'][] = $a;
        $e->set('deptData', json_encode($dd));
        $this->addLog($e, 'amend', ($auto ? 'Approved: ' : 'Requested: ') . $label . ' (' . $a['reason'] . ')');
        $this->entityManager->saveEntity($e, ['hkReview' => true]);
        $this->amendLog($e, ($auto ? 'approved ' : 'requested ') . $label);

        if ($auto) {
            $this->notify($this->agentUsers($e), 'UB# ' . $e->get('name') . ': ' . $label . '. New total PKR ' . number_format((float) $e->get('totalAmount')) . '.', $e);
            $this->notify(array_diff($this->adminIds(), [$this->user->getId()]), 'UB# ' . $e->get('name') . ': ' . $this->user->get('name') . ' approved ' . $label . '.', $e);
        } else {
            $root = $this->ubOfficeRoot($e);
            $this->notify(array_merge($root ? [$root] : [], $this->adminIds()), 'UB# ' . $e->get('name') . ': ' . $this->user->get('name') . ' asks for ' . $label . ' (' . $a['reason'] . '). Waiting for approval.', $e);
        }

        return ['ok' => true, 'status' => $a['status'], 'total' => (float) $e->get('totalAmount')];
    }

    /** POST CPackageBooking/action/amendDecide {id, aid, decision: approve|reject} */
    public function postActionAmendDecide(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->staffUb((string) ($d->id ?? ''));

        if (!$this->amendDecider($e)) {
            throw new Forbidden('Only the sub admin of this office or the admin can decide.');
        }

        $dd = $this->deptData($e);
        $list = (array) ($dd['fin']['amend'] ?? []);
        $k = null;

        foreach ($list as $i => $a) {
            if (($a['id'] ?? '') === (string) ($d->aid ?? '') && ($a['status'] ?? '') === 'pending') {
                $k = $i;
            }
        }

        if ($k === null) {
            throw new BadRequest('This request is already decided.');
        }

        $ok = (string) ($d->decision ?? '') === 'approve';
        $a = $list[$k];
        $label = self::ATYPE[$a['type']] . ' PKR ' . number_format(abs((float) $a['delta'])) . ((float) $a['delta'] < 0 ? ' off' : ' added');

        if ($ok) {
            $this->amendApply($e, $dd, (float) $a['delta']);
        }

        $a['status'] = $ok ? 'approved' : 'rejected';
        $a['decidedBy'] = (string) $this->user->get('name');
        $a['decidedAt'] = gmdate('Y-m-d H:i:s');
        $dd['fin']['amend'][$k] = $a;
        $e->set('deptData', json_encode($dd));
        $this->addLog($e, 'amend', ($ok ? 'Approved: ' : 'Rejected: ') . $label);
        $this->entityManager->saveEntity($e, ['hkReview' => true]);
        $this->amendLog($e, ($ok ? 'approved ' : 'rejected ') . $label);
        $text = 'UB# ' . $e->get('name') . ': ' . $label . ' ' . ($ok ? 'approved' : 'rejected') . ' by ' . $this->user->get('name') . '.';
        $this->notify(array_merge([(string) ($a['byId'] ?? '')], $this->adminIds()), $text, $e);

        if ($ok) {
            $this->notify($this->agentUsers($e), 'UB# ' . $e->get('name') . ': ' . $label . '. New total PKR ' . number_format((float) $e->get('totalAmount')) . '.', $e);
        }

        return ['ok' => true, 'total' => (float) $e->get('totalAmount')];
    }

    /** HKMOFA228: visa numbers the MOFA register holds for the passports of this UB (matched on passport number only) */
    private function mofaMatches(Entity $e): array
    {
        $out = [];
        $dd = $this->deptData($e);

        foreach ($this->paxOf($e) as $k => $p) {
            $pp = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) ($p['passport'] ?? '')));

            if (strlen($pp) < 5) {
                continue;
            }

            $m = $this->entityManager->getRDBRepository('CMofaEntry')->where(['passportNumber' => $pp, 'visaNumber!=' => '' /* HKMOFA229 */])->order('importedAt', 'DESC')->findOne();

            if (!$m) {
                continue;
            }

            $num = strtoupper(trim((string) $m->get('visaNumber')));
            $cur = $dd['visa']['pax'][$k] ?? [];
            $out[$k] = ['number' => $num, 'date' => (string) $m->get('visaIssueDate'), 'applied' => (($cur['status'] ?? '') === 'Issued' && ($cur['number'] ?? '') === $num)];
        }

        return $out;
    }

    /** HKBUY226: selling total, buying cost (selling less BUY_CUT) and profit, PKR and SAR kept apart */
    private function profitOf(Entity $e): array
    {
        $cut = \Espo\Custom\Classes\HotelKurki\Accounting\Gl::BUY_CUT;
        $pkr = (float) $e->get('totalPkr');
        $sar = (float) $e->get('totalSar');

        return ['cut' => $cut, 'sellPkr' => $pkr, 'sellSar' => $sar, 'buyPkr' => round($pkr * (1 - $cut), 2), 'buySar' => round($sar * (1 - $cut), 2), 'profPkr' => round($pkr * $cut, 2), 'profSar' => round($sar * $cut, 2)];
    }

    /** the amendments this login may decide, over the open UBs of its office */
    private function pendingAmend(): array
    {
        $out = [];

        if ($this->user->isPortal()) {
            return $out;
        }

        foreach ($this->openUbs() as $e) {
            $dd = $this->deptData($e);

            foreach ((array) ($dd['fin']['amend'] ?? []) as $a) {
                if (($a['status'] ?? '') === 'pending' && $this->amendDecider($e)) {
                    $out[] = ['id' => $e->getId(), 'ub' => (string) $e->get('name'), 'agent' => (string) $e->get('agentName'), 'aid' => $a['id'], 'type' => self::ATYPE[$a['type']] ?? $a['type'], 'delta' => (float) $a['delta'], 'reason' => (string) $a['reason'], 'by' => (string) $a['by'], 'at' => (string) $a['at']];
                }
            }
        }

        return $out;
    }

    /** HKTRANS224: the transport legs of a UB and where each stands on the Transport Board */
    private const TLEG = ['arr' => 'Arrival', 'dep' => 'Departure', 'ex' => 'Extra'];

    private const TROUTES = [
        'arr' => ['JEDDAH AIRPORT - MAKKAH', 'JEDDAH AIRPORT - MADINAH', 'MADINAH AIRPORT - MADINAH'],
        'dep' => ['MAKKAH - JEDDAH AIRPORT', 'MADINAH - JEDDAH AIRPORT', 'MADINAH - MADINAH AIRPORT'],
        'ex' => ['MAKKAH - MADINAH', 'MADINAH - MAKKAH', 'ZIYARAT MAKKAH', 'ZIYARAT MADINAH', 'OTHER'],
    ];

    private function transportLegs(Entity $e): array
    {
        $dd = $this->deptData($e);
        $out = [];

        foreach (array_keys(self::TLEG) as $k) {
            $leg = ['key' => $k, 'label' => self::TLEG[$k], 'routes' => self::TROUTES[$k], 'sent' => false, 'status' => '', 'route' => '', 'date' => '', 'time' => '', 'flight' => '', 'vehicle' => '', 'driver' => '', 'phone' => ''];
            $rid = (string) ($dd['transport']['legs'][$k]['reqId'] ?? '');
            $q = $rid !== '' ? $this->entityManager->getEntityById('CTransportRequest', $rid) : null;

            if ($q && $q->get('status') !== 'CANCELLED') {
                $leg['sent'] = true;
                $leg['status'] = (string) $q->get('status');
                $leg['route'] = (string) $q->get('route');
                $leg['date'] = (string) $q->get('travelDate');
                $leg['time'] = (string) $q->get('travelTime');
                $leg['flight'] = (string) $q->get('flightNo');
                $tid = (string) $q->get('tripId');
                $trip = $tid !== '' ? $this->entityManager->getEntityById('CTransportTrip', $tid) : null;

                if ($trip) {
                    $leg['vehicle'] = (string) $trip->get('vehicleName');
                    $leg['driver'] = (string) $trip->get('driverName');
                    $dr = $trip->get('driverId') ? $this->entityManager->getEntityById('CDriver', (string) $trip->get('driverId')) : null;
                    $leg['phone'] = $dr ? (string) $dr->get('phone') : '';
                }
            }

            $out[$k] = $leg;
        }

        return $out;
    }

    private function transportOk(array $leg, array $dd, string $k): bool
    {
        return ($leg['sent'] && in_array($leg['status'], ['ASSIGNED', 'DONE'], true)) || trim((string) ($dd['transport'][$k] ?? '')) !== ''; /* older UBs typed the transport by hand */
    }

    /** POST CPackageBooking/action/deptSave {id, line, act, ...} : record what the department found, for one UB */
    public function postActionDeptSave(Request $request, Response $response): array
    {
        $d = $request->getParsedBody();
        $e = $this->staffUb((string) ($d->id ?? ''));
        $i = (int) ($d->line ?? -1);

        if ($i < 0 || $i >= count(self::DEPTS)) {
            throw new BadRequest('Unknown department line.');
        }

        if (!in_array($i, $this->myLines(), true)) {
            throw new Forbidden('This line belongs to another department.');
        }

        $dd = $this->deptData($e);
        $act = (string) ($d->act ?? '');
        $k = (int) ($d->i ?? -1);
        $n = count($this->paxOf($e));
        $log = '';

        if ($i === 0 && $act === 'credit') {
            $c = $this->creditInfo($e);

            if (!$c['byPayment'] && !$c['byCredit'] && !$this->user->isAdmin()) {
                throw new BadRequest('This booking is not covered by payment or by the agent credit limit. Only the admin can pass it.');
            }

            $dd['fin']['credit'] = ['by' => (string) $this->user->get('name'), 'at' => gmdate('Y-m-d H:i:s'), 'how' => $c['byPayment'] ? 'Payment received' : ($c['byCredit'] ? 'Agent credit' : 'Admin override')];
            $log = 'Credit and payment check passed (' . $dd['fin']['credit']['how'] . ')';
        } elseif ($i === 0 && $act === 'invoice') {
            if (empty($dd['fin']['credit'])) {
                throw new BadRequest('Pass the credit and payment check first.');
            }

            $dd['fin']['invoice'] = ['by' => (string) $this->user->get('name'), 'at' => gmdate('Y-m-d H:i:s'), 'total' => $this->creditInfo($e)['total']];
            $log = 'Invoice confirmed: PKR ' . number_format($dd['fin']['invoice']['total']);
        } elseif ($i === 1 && $act === 'pax' && $k >= 0 && $k < $n) {
            $st = (string) ($d->status ?? 'Submitted');

            if (!in_array($st, ['Submitted', 'Issued', 'Rejected'], true)) {
                throw new BadRequest('Unknown visa status.');
            }

            $dd['visa']['pax'][$k] = ['status' => $st, 'number' => strtoupper(trim((string) ($d->number ?? ''))), 'reason' => strtoupper(trim((string) ($d->reason ?? '')))];
            $log = 'Visa, passenger ' . ($k + 1) . ': ' . $st . ($dd['visa']['pax'][$k]['number'] !== '' ? ' ' . $dd['visa']['pax'][$k]['number'] : '');
        } elseif ($i === 1 && $act === 'mofa') {
            /* HKMOFA228: the visa officer accepts the MOFA register result (one passenger, or all with i = -1) */
            $mm = $this->mofaMatches($e);
            $did = [];

            foreach ($mm as $q => $m) {
                if ($m['applied'] || ($k >= 0 && $k !== $q)) {
                    continue;
                }

                $dd['visa']['pax'][$q] = ['status' => 'Issued', 'number' => $m['number'], 'reason' => '', 'mofa' => true];
                $did[] = ($q + 1) . ' ' . $m['number'];
            }

            if (!$did) {
                throw new BadRequest('There is nothing to accept from the MOFA register.');
            }

            $log = 'Visa taken from the MOFA register, passenger ' . implode(', ', $did);
        } elseif ($i === 2 && $act === 'pax' && $k >= 0 && $k < $n) {
            $dd['docs']['pax'][$k] = ['ok' => !empty($d->ok), 'by' => (string) $this->user->get('name'), 'at' => gmdate('Y-m-d H:i:s')];
            $log = 'Passport, passenger ' . ($k + 1) . ': ' . (!empty($d->ok) ? 'verified' : 'not verified');
        } elseif ($i === 3 && $act === 'manual' && $k >= 0) {
            $dd['hotel']['manual'][$k] = !empty($d->on);
            $log = 'Hotel ' . ($k + 1) . ': ' . (!empty($d->on) ? 'booked by hand' : 'not booked by hand');
        } elseif ($i === 4 && $act === 'pnr') {
            $dd['flight']['pnr'] = strtoupper(trim((string) ($d->pnr ?? '')));
            $log = 'Flight PNR: ' . ($dd['flight']['pnr'] ?: 'cleared');
        } elseif ($i === 5 && $act === 'sector' && in_array($d->key ?? '', ['arr', 'dep'], true)) {
            $dd['transport'][$d->key] = strtoupper(trim((string) ($d->val ?? '')));
            $log = 'Transport ' . ($d->key === 'arr' ? 'arrival' : 'departure') . ': ' . ($dd['transport'][$d->key] ?: 'cleared');
        } elseif ($i === 5 && $act === 'tsend' && in_array($d->key ?? '', ['arr', 'dep', 'ex'], true)) {
            /* HKTRANS224: send one transport leg to the Transport Board */
            $key = (string) $d->key;
            $route = (string) ($d->route ?? '');
            $date = (string) ($d->date ?? '');
            $time = strtoupper(trim((string) ($d->time ?? '')));

            if (!in_array($route, self::TROUTES[$key], true)) {
                throw new BadRequest('Choose the route.');
            }

            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date) || !checkdate((int) substr($date, 5, 2), (int) substr($date, 8, 2), (int) substr($date, 0, 4))) {
                throw new BadRequest('Type the date as day-month-year.');
            }

            if ($time !== '' && !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $time)) {
                throw new BadRequest('Type the time in 24-hour format, for example 03:30.');
            }

            $rid = (string) ($dd['transport']['legs'][$key]['reqId'] ?? '');
            $q = $rid !== '' ? $this->entityManager->getEntityById('CTransportRequest', $rid) : null;

            if ($q && in_array($q->get('status'), ['ASSIGNED', 'DONE'], true)) {
                throw new BadRequest('This leg is already assigned on the Transport Board. Change it there.');
            }

            $vals = ['name' => 'UB# ' . $e->get('name') . ' - ' . strtoupper((string) $e->get('agentName')), 'pax' => max(1, $n), 'route' => $route, 'travelDate' => $date, 'travelTime' => $time,
                'flightNo' => strtoupper(trim((string) ($d->flight ?? ''))), 'status' => 'WAITING', 'serviceId' => 'UB:' . $e->getId()];

            if ($q && $q->get('status') !== 'CANCELLED') {
                $q->set($vals);
                $this->entityManager->saveEntity($q);
            } else {
                $q = $this->entityManager->createEntity('CTransportRequest', $vals);
            }

            $dd['transport']['legs'][$key] = ['reqId' => $q->getId(), 'at' => gmdate('Y-m-d H:i:s'), 'by' => (string) $this->user->get('name')];
            $log = 'Transport ' . strtolower(self::TLEG[$key]) . ' sent to the Transport Board: ' . $route . ', ' . $date . ($time !== '' ? ' ' . $time : '');
        } else {
            throw new BadRequest('Nothing to save for this line.');
        }

        $e->set('deptData', json_encode($dd));
        $dep = $this->depts($e);

        if ($dep[$i]['s'] === 0) {
            $dep[$i] = ['s' => 1, 'by' => (string) $this->user->get('name'), 'at' => gmdate('Y-m-d H:i:s')];
            $e->set('departments', json_encode($dep));
        }

        $this->addLog($e, 'line', self::DEPTS[$i] . ': ' . $log);
        $this->entityManager->saveEntity($e, ['hkReview' => true]);

        return ['missing' => $this->deptGate($e, $i), 'data' => $dd, 'depts' => $this->depts($e)];
    }
}

// HKTR421

// HKTS428

// HKHS429
