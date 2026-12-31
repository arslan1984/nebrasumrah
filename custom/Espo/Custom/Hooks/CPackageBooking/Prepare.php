<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Umrah\OwnQuote;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Checks seats, prices passengers from the package's open-seat prices (by room type) and sets the hold expiry from the package's On Hold rule. */
class Prepare implements BeforeSave
{
    public static int $order = 9;

    public function __construct(private EntityManager $em, private \Espo\Entities\User $user) {}

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        if (!$e->isNew()) {
            /* HKGR307 */ /* HKTBA292: more beds on the same TBA reservation (UR), from the controller only */
            if ($o->get('tbaAdd')) {
                $this->tbaAdd($e);

                return;
            }

            /* HKFLOW154: the agent's Confirm Reservation (UR -> UB) and Save details, both from the controller only */
            if ($o->get('confirmReservation')) {
                $this->confirmReservation($e);

                return;
            }

            /* HKCORR183: the agent sends back the corrected passenger details of a booking (UB) that the office returned */
            if ($o->get('resubmit')) {
                $this->resubmit($e);

                return;
            }

            if ($o->get('saveDraft')) {
                $this->saveDraft($e);

                return;
            }

            if ($e->isAttributeChanged('status') && $e->get('status') === 'Confirmed' && $e->get('stage') === 'UR') {
                throw new BadRequest('This is still a reservation (UR): the agent must confirm it with the passenger details first.');
            }

            if ($e->isAttributeChanged('status') && $e->get('status') === 'Confirmed' && !$e->get('confirmedAt')) {
                $e->set('confirmedAt', gmdate('Y-m-d H:i:s'));
                $e->set('stage', 'TV');
                $e->set('flowStatus', 'Confirmed for Travel');
            }

            return;
        }

        $pkg = $e->get('packageId') ? $this->em->getEntityById('CPackage', $e->get('packageId')) : null;

        if (!$pkg) {
            throw new BadRequest('Select a package.');
        }

        /* HKGS319: a booking from a group hold uses seats already held, so a Sold or agent-closed package does not stop it */
        $fromHold = trim((string) $e->get('tbaLineOf')) !== '';

        if (!$fromHold && $pkg->get('status') !== 'Opened') {
            throw new BadRequest($pkg->get('status') === 'Sold' ? 'This package is sold out. If you hold seats on it, open your hold and book from there.' : 'This package is not open for booking' . ($pkg->get('status') === 'Unopened' ? ' yet' : '') . '.'); /* HKNV320 */
        }

        /* HKSW198: the office can close a package to new agent reservations */
        if (!$fromHold && $pkg->get('agentClosed') && $this->user->isPortal()) {
            throw new BadRequest('This package is closed to new reservations.');
        }

        if (!$e->get('agentId')) {
            throw new BadRequest('Select an agent.');
        }

        $pax = json_decode((string) $e->get('passengers'), true);
        $pax = is_array($pax) ? array_values(array_filter($pax, fn($p) => is_array($p))) : [];

        if (!$pax) {
            throw new BadRequest('Choose how many passengers to reserve.');
        }

        if (count($pax) > 60) {
            throw new BadRequest('A reservation can hold up to 60 passengers.');
        }

        /* HKFLOW154: a new booking is always a UR (reservation): only the passenger type and the room are kept, the details come at Confirm Reservation */
        $rooms = ['Sharing', 'Quad', 'Triple', 'Double'];

        foreach ($pax as $i => $p) {
            $t = in_array($p['type'] ?? '', ['Adult', 'Child', 'Infant'], true) ? $p['type'] : 'Adult';
            $pax[$i] = ['type' => $t, 'room' => in_array($p['room'] ?? '', $rooms, true) ? $p['room'] : 'Sharing', 'reserved' => true];

            /* HKSHARE238: Gender Sharing / Family Sharing is chosen at the reservation for a Sharing room */
            if ($pax[$i]['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $pax[$i]['sharing'] = $p['sharing'];

                if (!empty($p['quint']) && $p['sharing'] === 'Family' && $t !== 'Infant') {
                    $pax[$i]['quint'] = true; /* HKQB453: a separate Quint room: priced and booked as Sharing, marked for the back office */
                }
            }

            /* HKKID267: a child is reserved with a bed (adult price) or without a bed (child price) */
            if ($t === 'Child' && in_array($p['childBed'] ?? '', ['With', 'Without'], true)) {
                $pax[$i]['childBed'] = $p['childBed'];
            }

            /* HKFLOW158: the gender of the place is chosen at the reservation too */
            if (in_array($p['sex'] ?? '', ['M', 'F'], true)) {
                $pax[$i]['slotSex'] = $p['sex'];
            }
        }

        /* HKGS315: a group reservation holds seats only: no room, no bed, no price. Passengers are booked later from the hold, at the held rates */
        $seatHold = (bool) $e->get('tba') && trim((string) $e->get('tbaLineOf')) === '';

        if ($seatHold) {
            foreach ($pax as $i => $p) {
                $pax[$i] = ['type' => $p['type'], 'room' => 'Sharing', 'reserved' => true, 'seatHold' => true];

                if ($p['type'] === 'Child') {
                    $pax[$i]['childBed'] = 'Without';
                }
            }
        }

        /* HKROOMCAP204: a Double / Triple / Quad room must be filled: adults + children (infants take no bed) in multiples of the room size */
        $cap = ['Double' => 2, 'Triple' => 3, 'Quad' => 4];
        $beds = [];

        foreach ($pax as $q) {
            if (($q['type'] ?? '') !== 'Infant') {
                $beds[$q['room']] = ($beds[$q['room']] ?? 0) + 1;
            }
        }

        foreach ($cap as $room => $size) {
            $n = $beds[$room] ?? 0;

            if ($n > 0 && $n % $size !== 0) {
                $need = $size - ($n % $size);
                throw new BadRequest($room . ' rooms hold ' . $size . ' people: you chose ' . $n . '. Add ' . $need . ' more or choose another room type.');
            }
        }

        $min = $this->minPrices($pkg);
        $now = time();

        /* HKTBA271: a TBA group keeps the rates of the day the seats were held, and an agent can hold only so many seats */
        if ($e->get('tba')) {
            /* HKTBA292: another hotel or package added to a UR is a line of it: same group, same agent */
            $lineOf = trim((string) $e->get('tbaLineOf'));
            $par = null;

            if ($lineOf !== '') {
                $par = $this->em->getEntityById('CPackageBooking', $lineOf);

                if (!$par || !$par->get('tba') || $par->get('stage') !== 'UR' || $par->get('status') !== 'On Hold' || $par->get('agentId') !== $e->get('agentId')) {
                    throw new BadRequest('The reservation you add to is not open any more.');
                }

                $e->set('tbaLineOf', $par->get('tbaLineOf') ?: $par->getId());
                $e->set('tbaName', $par->get('tbaName'));

                if ($par->get('packageId') === $e->get('packageId')) {
                    $pr = json_decode((string) $par->get('tbaRates'), true);

                    if (is_array($pr) && $pr) {
                        $min = $pr;
                    }
                }
            }

            $this->tbaGuard($e, count($pax));
            $store = $min;

            if (!$par) {
                $store['opts'] = $this->flightOptions($pkg, $min); /* HKHO324 */
            }

            $e->set('tbaRates', json_encode($store));

            /* HKTBA294: the group number is 1, 2, 3 ... of the groups this agent holds; a line of a UR keeps the number of its UR */
            if ($par) {
                $e->set('tbaNo', $par->get('tbaNo'));
            } else {
                $mx = 0;

                foreach ($this->em->getRDBRepository('CPackageBooking')->select(['tbaNo'])->where(['agentId' => $e->get('agentId'), 'tba' => true])->find() as $og) {
                    $mx = max($mx, (int) $og->get('tbaNo'));
                }

                $e->set('tbaNo', $mx + 1);
            }
            $e->set('tbaName', strtoupper(trim((string) $e->get('tbaName'))));
        } elseif (trim((string) $e->get('tbaLineOf')) !== '') {
            /* HKGS315: passengers booked from a group hold: the held rates, the seats come out of the hold */
            $gpar = $this->batchParent($e, $pkg, $this->seatCount($pax)); /* HKNS388 */
            $e->set('tba', false);
            $e->set('tbaName', $gpar->get('tbaName'));
            $e->set('tbaNo', $gpar->get('tbaNo'));
            $pr = $this->heldRates($gpar, (string) $e->get('packageId')) ?: []; /* HKHO324: the rates held for the hotel (package) chosen */
            $e->set('tbaRates', json_encode($pr));
            $pkgDiff = $gpar->get('packageId') !== $e->get('packageId');

            if ($pkgDiff) { /* HKHO335: the hotels of one Umrah flight draw on the same seats, so the held seats are good for any of them */
                $pp = $this->em->getEntityById('CPackage', (string) $gpar->get('packageId'));

                if ($pp && (string) $pp->get('umrahKey') !== '') {
                    foreach ((new \Espo\Custom\Classes\HotelKurki\SeatSync($this->em))->siblings($pp) as $sb) {
                        if ($sb->getId() === $e->get('packageId')) {
                            $pkgDiff = false;
                        }
                    }
                }
            }

            if ($pkgDiff && ($pkg->get('status') !== 'Opened' || ($pkg->get('agentClosed') && $this->user->isPortal()))) {
                throw new BadRequest('This hotel is not open for booking.');
            }

            if ($pr) {
                $min = $pr;
            }
        } else {
            $e->set('tba', false);
        }

        if (empty($gpar) || !empty($pkgDiff)) { /* HKHO324: another hotel of the hold needs seats of its own */
            $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, '');

            if ($this->seatCount($pax) > $avail) {
                throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');
            }
        }

        if ($seatHold) {
            [$total, $totalPkr, $totalSar, $anyOwn, $roe] = [0, 0, 0, false, 0];
        } else {
            [$pax, $total, $totalPkr, $totalSar, $anyOwn, $roe] = $this->priceLoop($pkg, $pax, $min, $rooms, false);
        }

        $e->set('roe', $roe > 0 ? $roe : null);
        $e->set(['totalPkr' => round($totalPkr, 2), 'totalSar' => round($totalSar, 2)]);
        $e->set('passengers', json_encode($pax));
        $e->set('seats', $this->seatCount($pax));
        $e->set('totalAmount', $total);
        $e->set('status', 'On Hold');
        $e->set('stage', 'UR');
        $e->set('flowStatus', 'Reserved');

        $max = 200000;

        foreach ($this->em->getRDBRepository('CPackageBooking')->select(['name'])->find() as $b) {
            if (ctype_digit((string) $b->get('name'))) {
                $max = max($max, (int) $b->get('name'));
            }
        }

        $e->set('name', (string) ($max + 1));

        if (isset($par) && $par) {
            $base = explode('-', (string) $par->get('name'))[0];
            $top = 1;

            foreach ($this->em->getRDBRepository('CPackageBooking')->select(['name'])->where(['name*' => $base . '-%'])->find() as $ln) {
                $x = explode('-', (string) $ln->get('name'));
                $top = max($top, (int) ($x[1] ?? 1));
            }

            $e->set('name', $base . '-' . ($top + 1));
        }

        if (!empty($gpar)) { /* HKGS315: UR 200006 gives UB 200006-1, 200006-2 ... one for every batch of passengers */
            $base = explode('-', (string) $gpar->get('name'))[0];
            $top = 0;

            foreach ($this->em->getRDBRepository('CPackageBooking')->select(['name'])->where(['name*' => $base . '-%'])->find() as $ln) {
                $x = explode('-', (string) $ln->get('name'));
                $top = max($top, (int) ($x[1] ?? 0));
            }

            /* HKGS329: all the held seats booked together, and nothing booked from the hold before: the plain UR number, no suffix */
            $prev = 0;

            foreach ($this->em->getRDBRepository('CPackageBooking')->select(['status'])->where(['tbaLineOf' => $gpar->getId()])->find() as $pb) {
                if (!in_array($pb->get('status'), ['Cancelled', 'Expired'], true)) {
                    $prev++;
                }
            }

            $all = $prev === 0 && $this->seatCount($pax) === (int) $gpar->get('seats');
            $e->set('name', $all ? $base : $base . '-' . ($top + 1));
        }

        $legs = json_decode((string) $pkg->get('outbound'), true);
        $leg = is_array($legs) && $legs ? $legs[0] : [];
        $dep = null;

        if (!empty($leg['depDate'])) {
            $dt = \DateTime::createFromFormat('Y-m-d H:i', $leg['depDate'] . ' ' . ($leg['depTime'] ?: '00:00'), new \DateTimeZone('Asia/Karachi'));
            $dep = $dt ? $dt->getTimestamp() : null;
        }

        if ($dep !== null && $dep <= $now) {
            throw new BadRequest('This flight has already departed.');
        }

        $holdMin = 120;

        if ($dep !== null && $pkg->get('onHoldRuleId')) {
            $rule = $this->em->getEntityById('CHoldRule', $pkg->get('onHoldRuleId'));
            $bands = $rule ? json_decode((string) $rule->get('bands'), true) : [];
            $hoursLeft = ($dep - $now) / 3600;

            foreach (is_array($bands) ? $bands : [] as $b) {
                $from = (float) ($b['from'] ?? 0);
                $to = ($b['to'] ?? '') === '' || ($b['to'] ?? null) === null ? INF : (float) $b['to'];

                if ($hoursLeft >= $from && $hoursLeft < $to) {
                    $holdMin = (int) ($b['holdH'] ?? 0) * 60 + (int) ($b['holdM'] ?? 0);
                    break;
                }
            }
        }

        $expiry = $now + $holdMin * 60;

        if ($dep !== null) {
            $expiry = min($expiry, $dep);
        }

        $e->set('holdExpiry', gmdate('Y-m-d H:i:s', $expiry));

        if ($e->get('tba')) { /* HKTBA271 */
            $dl = \Espo\Custom\Classes\HotelKurki\Tba::deadline($dep, $now);
            $end = $dl + \Espo\Custom\Classes\HotelKurki\Tba::WINDOW_H * 3600;
            $e->set('tbaDeadline', gmdate('Y-m-d H:i:s', $dl));
            $e->set('tbaClosed', false);
            $e->set('holdExpiry', gmdate('Y-m-d H:i:s', $dep !== null ? min($end, $dep) : $end));
        }
    }

    /** HKNS388: an infant has no seat of its own: only adults and children are counted as seats */
    private function seatCount(array $pax): int
    {
        return count(array_filter($pax, fn($p) => is_array($p) && ($p['type'] ?? '') !== 'Infant'));
    }

    /** HKGS315: the open group hold that a batch of passengers is booked from: the agent's own, same package, before the deadline, enough seats still held */
    private function batchParent(Entity $e, Entity $pkg, int $n): Entity
    {
        $p = $this->em->getEntityById('CPackageBooking', trim((string) $e->get('tbaLineOf')));

        if (!$p || !$p->get('tba') || $p->get('stage') !== 'UR' || $p->get('status') !== 'On Hold' || $p->get('tbaClosed') || $p->get('agentId') !== $e->get('agentId') || $this->heldRates($p, (string) $e->get('packageId')) === null) {
            throw new BadRequest('The seats you hold on this package are not open any more.');
        }

        if (!$p->get('tbaDeadline') || strtotime($p->get('tbaDeadline') . ' UTC') < time()) {
            throw new BadRequest('The holding deadline has passed. The seats that were not booked are released.');
        }

        if ($n > (int) $p->get('seats')) {
            throw new BadRequest('Only ' . (int) $p->get('seats') . ' seat(s) are still on hold on this group reservation.');
        }

        return $p;
    }

    /** HKTBA292: more beds on the same UR at the held rates; the totals are priced again for every passenger, so the account gets the right amount at the UB */
    private function tbaAdd(Entity $e): void
    {
        if (!$e->get('tba')) {
            throw new BadRequest('Only a group reservation can take more beds here.');
        }

        $this->ownerCheck($e);
        $old = json_decode((string) $e->getFetched('passengers'), true);
        $new = json_decode((string) $e->get('passengers'), true);
        $old = is_array($old) ? array_values(array_filter($old, fn($p) => is_array($p))) : [];
        $new = is_array($new) ? array_values(array_filter($new, fn($p) => is_array($p))) : [];

        if (count($new) <= count($old)) {
            throw new BadRequest('Add at least one bed.');
        }

        $pkg = $e->get('packageId') ? $this->em->getEntityById('CPackage', $e->get('packageId')) : null;

        if (!$pkg || $pkg->get('status') !== 'Opened') {
            throw new BadRequest('Seats are not open for this package.');
        }

        $rooms = ['Sharing', 'Quad', 'Triple', 'Double'];
        $pax = $old;

        foreach (array_slice($new, count($old)) as $p) {
            $t = in_array($p['type'] ?? '', ['Adult', 'Child', 'Infant'], true) ? $p['type'] : 'Adult';
            $q = ['type' => $t, 'room' => in_array($p['room'] ?? '', $rooms, true) ? $p['room'] : 'Sharing', 'reserved' => true];

            if ($q['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $q['sharing'] = $p['sharing'];

                if (!empty($p['quint']) && $p['sharing'] === 'Family' && $t !== 'Infant') {
                    $q['quint'] = true; /* HKQB453 */
                }
            }

            if ($t === 'Child' && in_array($p['childBed'] ?? '', ['With', 'Without'], true)) {
                $q['childBed'] = $p['childBed'];
            }

            $pax[] = $q;
        }

        if (count($pax) > 60) {
            throw new BadRequest('A reservation can hold up to 60 passengers.');
        }

        $cap = ['Double' => 2, 'Triple' => 3, 'Quad' => 4];
        $beds = [];

        foreach ($pax as $q) {
            if (($q['type'] ?? '') !== 'Infant') {
                $beds[$q['room']] = ($beds[$q['room']] ?? 0) + 1;
            }
        }

        foreach ($cap as $room => $size) {
            $n = $beds[$room] ?? 0;

            if ($n > 0 && $n % $size !== 0) {
                throw new BadRequest($room . ' rooms hold ' . $size . ' people: you have ' . $n . '. Add ' . ($size - ($n % $size)) . ' more or choose another room type.');
            }
        }

        $this->tbaGuard($e, count($pax) - count($old));
        $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, (string) $e->getId());

        if (count($pax) > $avail) {
            throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');
        }

        [$pax, $total, $totalPkr, $totalSar, $anyOwn, $roe] = $this->priceLoop($pkg, $pax, $this->ratesFor($e, $pkg), $rooms, false);

        $e->set('roe', $roe > 0 ? $roe : null);
        $e->set(['totalPkr' => round($totalPkr, 2), 'totalSar' => round($totalSar, 2)]);
        $e->set('passengers', json_encode($pax));
        $e->set('seats', $this->seatCount($pax));
        $e->set('totalAmount', $total);
    }

    /** HKTBA271: the group needs a name and an agent cannot hold more than the allowed seats at once */
    private function tbaGuard(Entity $e, int $n): void
    {
        if (trim((string) $e->get('tbaName')) === '') {
            throw new BadRequest('Enter the group name.');
        }

        $held = 0;

        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['agentId' => $e->get('agentId'), 'tba' => true, 'stage' => 'UR', 'status' => 'On Hold'])->find() as $o) {
            $held += (int) $o->get('seats');
        }

        $max = \Espo\Custom\Classes\HotelKurki\Tba::MAX_SEATS;

        if ($held + $n > $max) {
            throw new BadRequest('You can hold up to ' . $max . ' seats in group reservations at one time. You hold ' . $held . ' now.');
        }
    }

    /** HKHO324: the flight of a package (airline + flights + dates): the hotel options of one flight share it */
    private function flightKey(Entity $p): string
    {
        $f = function ($j) {
            $l = json_decode((string) $j, true);
            $o = [];

            foreach (is_array($l) ? $l : [] as $x) {
                $o[] = ($x['flightCode'] ?? '') . ($x['flightNo'] ?? '') . ($x['depDate'] ?? '');
            }

            return implode(',', $o);
        };

        return $p->get('airlineId') . '|' . $f($p->get('outbound')) . '|' . ($p->get('groupType') === 'Return/Two way' ? $f($p->get('inbound')) : '');
    }

    /** HKHO324: every hotel of the flight with its rates of today, kept with the hold (this package first) */
    private function flightOptions(Entity $pkg, array $own): array
    {
        $key = $this->flightKey($pkg);
        $o = fn(Entity $q, array $r) => ['id' => $q->getId(), 'mk' => (string) $q->get('makkahHotel'), 'mkN' => (int) $q->get('makkahNights'), 'mk2' => (string) $q->get('makkahHotel2'), 'mk2N' => (int) $q->get('makkahNights2'), 'md' => (string) $q->get('madinahHotel'), 'mdN' => (int) $q->get('madinahNights'), 'rates' => $r];
        $out = [$o($pkg, $own)];
        $d = $pkg->get('departureDate');

        if (!$d) {
            return $out;
        }

        foreach ($this->em->getRDBRepository('CPackage')->where(['departureDate' => $d])->find() as $q) {
            if ($q->getId() === $pkg->getId() || $q->get('status') !== 'Opened' || $this->flightKey($q) !== $key) {
                continue;
            }

            $r = $this->minPrices($q);

            if ($r) {
                $out[] = $o($q, $r);
            }
        }

        return $out;
    }

    /** HKHO324: the rates held for a package of the hold (its own, or one of the hotel options); null = not a package of this hold */
    private function heldRates(Entity $p, string $pkgId): ?array
    {
        $r = json_decode((string) $p->get('tbaRates'), true);
        $r = is_array($r) ? $r : [];
        $opts = is_array($r['opts'] ?? null) ? $r['opts'] : [];
        unset($r['opts']);

        if ($p->get('packageId') === $pkgId) {
            return $r;
        }

        foreach ($opts as $x) {
            if (($x['id'] ?? '') === $pkgId && is_array($x['rates'] ?? null)) {
                return $x['rates'];
            }
        }

        return null;
    }

    /** HKTBA271: the rates held with the group (kept at the hold), otherwise the package rates today */
    private function ratesFor(Entity $e, Entity $pkg): array
    {
        $r = ($e->get('tba') || trim((string) $e->get('tbaLineOf')) !== '') ? json_decode((string) $e->get('tbaRates'), true) : null; /* HKGS315 */

        return is_array($r) && $r ? $r : $this->minPrices($pkg);
    }

    /** HKTBA271: Confirm keeps the passengers that have a passport; a place without one is given up */
    private function tbaTrim(Entity $e): void
    {
        if (!$e->get('tba')) {
            return;
        }

        $old = json_decode((string) $e->getFetched('passengers'), true);
        $new = json_decode((string) $e->get('passengers'), true);
        $old = is_array($old) ? array_values($old) : [];
        $new = is_array($new) ? array_values($new) : [];

        if (count($old) !== count($new)) {
            return;
        }

        $ko = [];
        $kn = [];

        foreach ($new as $i => $p) {
            if (is_array($p) && trim((string) ($p['passport'] ?? '')) !== '') {
                $ko[] = $old[$i];
                $kn[] = $p;
            }
        }

        if (!$kn) {
            throw new BadRequest('Add at least one passenger with a passport before you confirm.');
        }

        if (count($kn) < count($new)) {
            $e->setFetched('passengers', json_encode($ko));
            $e->set('passengers', json_encode($kn));
        }
    }

    /** the lowest price of every passenger type / room over the package's lots */
    private function minPrices(Entity $pkg): array
    {
        $min = [];
        $rooms = ['Sharing', 'Quad', 'Triple', 'Double'];

        foreach ($this->em->getRDBRepository('CPackageLot')->where(['packageId' => $pkg->getId()])->find() as $lot) {
            foreach ($rooms as $r) {
                foreach (['adult', 'child'] as $t) {
                    $v = (float) $lot->get($t . $r);

                    if ($v > 0 && (!isset($min[$t . $r]) || $v < $min[$t . $r])) {
                        $min[$t . $r] = $v;
                    }
                }
            }

            $iv = (float) $lot->get('infantPrice');

            if ($iv > 0 && (!isset($min['infant']) || $iv < $min['infant'])) {
                $min['infant'] = $iv;
            }
        }

        return $min;
    }

    private function openSeats(Entity $pkg): int
    {
        $open = 0;

        foreach ($this->em->getRDBRepository('CPackageLot')->where(['packageId' => $pkg->getId()])->find() as $lot) {
            $open += (int) $lot->get('seatsOpened');
        }

        return $open;
    }

    /** seats held by the other bookings of the package (a reservation past its hold time is expired and gives its seats back) */
    private function bookedSeats(Entity $pkg, string $exceptId): int
    {
        $now = time();
        $booked = 0;

        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['packageId' => array_map(fn ($s) => $s->getId(), (new \Espo\Custom\Classes\HotelKurki\SeatSync($this->em))->siblings($pkg)), 'status' => ['On Hold', 'Confirmed']])->find() as $b) {
            if ($exceptId !== '' && $b->getId() === $exceptId) {
                continue;
            }

            if ($b->get('status') === 'On Hold' && $b->get('holdExpiry') && strtotime($b->get('holdExpiry') . ' UTC') < $now) {
                $b->set('status', 'Expired');
                $b->set('flowStatus', 'Expired');
                $this->em->saveEntity($b, ['skipHooks' => true]);
                continue;
            }

            $booked += (int) $b->get('seats');
        }

        return $booked;
    }

    /** every passenger needs the full passport details */
    private function validatePax(array $pax): void
    {
        foreach ($pax as $i => $p) {
            if (trim((string) ($p['name'] ?? '')) === '' || trim((string) ($p['passport'] ?? '')) === '') {
                throw new BadRequest('Passenger ' . ($i + 1) . ': name and passport are required.');
            }

            /* bookings from the new passenger form carry separate name / surname / passport expiry: double-check them here too */
            if (array_key_exists('givenName', $p)) {
                $w = 'Passenger ' . ($i + 1) . ': ';

                if (!preg_match("/^[A-Z][A-Z' \-]*$/", strtoupper(trim((string) $p['givenName']))) || !preg_match("/^[A-Z][A-Z' \-]*$/", strtoupper(trim((string) ($p['surname'] ?? ''))))) {
                    throw new BadRequest($w . 'name and surname must be letters only, exactly as on the passport.');
                }

                if (!preg_match('/^[A-Z0-9]{6,9}$/', strtoupper(trim((string) $p['passport'])))) {
                    throw new BadRequest($w . 'passport number must be 6 to 9 letters/digits.');
                }

                $x = (string) ($p['passportExpiry'] ?? '');

                if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $x) || $x < date('Y-m-d')) {
                    throw new BadRequest($w . 'passport expiry date is missing or the passport has expired.');
                }

                /* the sharing type (Family / Male / Female) is no longer asked here: it is chosen when the hotel voucher is created */
            }
        }

    }

    /** prices every passenger; $strict is the Confirm Reservation step (passports, ages and own ticket / own visa count) */
    private function priceLoop(Entity $pkg, array $pax, array $min, array $rooms, bool $strict): array
    {
        $roe = (float) $pkg->get('roe');
        $anyOwn = false;
        $total = 0.0;
        $totalPkr = 0.0;
        $totalSar = 0.0;

        foreach ($pax as $i => $p) {
            $t = (string) ($p['type'] ?? 'Adult');
            $room = in_array($p['room'] ?? '', $rooms, true) ? $p['room'] : 'Sharing';
            $pax[$i]['room'] = $room;

            /* HKPASS143: no passenger without a passport: the number and the date of birth must be there */
            if ($strict && (!preg_match('/^[A-Z0-9]{6,9}$/', strtoupper((string) ($p['passport'] ?? ''))) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($p['dob'] ?? '')))) {
                throw new BadRequest('Passenger ' . ($i + 1) . ': add the passport. A booking needs the passport details of every passenger.');
            }

            /* HKBED140: the type follows the passport date of birth on the departure date, so it cannot be changed by hand: under 2 infant, 2 to 11 child (10 and above has the bed in the child price), 12 and above adult */
            $dob = (string) ($p['dob'] ?? '');
            $ref = substr((string) $pkg->get('departureDate'), 0, 10);
            if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $dob, $dm) && preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $ref, $rm)) {
                $age = (int) $rm[1] - (int) $dm[1] - (((int) $rm[2] < (int) $dm[2] || ((int) $rm[2] === (int) $dm[2] && (int) $rm[3] < (int) $dm[3])) ? 1 : 0);
                if ($age >= 0 && $age < 120) {
                    $t = $age < 2 ? 'Infant' : ($age < 12 ? 'Child' : 'Adult');
                    $pax[$i]['type'] = $t;
                }
            }
            $kidWith = $t === 'Child' && ($p['childBed'] ?? '') === 'With'; /* HKKID267 */
            $pax[$i]['bed'] = ($t === 'Infant' || ($t === 'Child' && ($p['childBed'] ?? '') === 'Without')) ? 'No' : 'Yes';

            if ($t !== 'Child') {
                unset($pax[$i]['childBed']);
            }

            if ($t === 'Infant') {
                $price = $min['infant'] ?? 0.0;
            } else {
                $price = $min[($t === 'Child' && !$kidWith ? 'child' : 'adult') . $room] ?? ($min['adult' . $room] ?? 0.0);
            }

            if ($price <= 0) {
                throw new BadRequest('No price is set for ' . $t . ' / ' . $room . '.');
            }

            /* HKOWN145: own ticket / own visa: the package price minus what the price lists say that part costs */
            $ownT = $strict && !empty($p['ownTicket']);
            $ownV = $strict && !empty($p['ownVisa']);
            $pax[$i]['ownTicket'] = $ownT;
            $pax[$i]['ownVisa'] = $ownV;
            $own = null;

            if ($ownT || $ownV) {
                $c = OwnQuote::parts($this->em, $pkg, $t, $room, $i + 1);
                $non = ($c['hotels'] + $c['visaTr'] + $c['ziarat']) * OwnQuote::RATE;
                $ticket = round($price - $non, 2);

                if ($ticket <= 0) {
                    throw new BadRequest('Passenger ' . ($i + 1) . ': the package price is not higher than the hotel, visa, transport and ziarat rates in the price lists, so the ticket part cannot be worked out.');
                }

                $pay = $price;
                $pax[$i]['full'] = $price;

                if ($ownT) {
                    $pay -= $ticket;
                    $pax[$i]['ticketPkr'] = $ticket;
                }

                if ($ownV) {
                    $pay -= $c['visaOnly'] * OwnQuote::RATE;
                    $pax[$i]['visaPkr'] = round($c['visaOnly'] * OwnQuote::RATE, 2);
                }

                $pay = round($pay, 2);

                if ($pay <= 0) {
                    throw new BadRequest('Passenger ' . ($i + 1) . ': nothing is left to charge after the own ticket / own visa deduction.');
                }

                $sarOwn = $c['hotels'] + $c['ziarat'] + ($ownV ? $c['visaTr'] - $c['visaOnly'] : $c['visaTr']);
                $own = ['pay' => $pay, 'sar' => round($sarOwn, 2), 'pkr' => round($pay - $sarOwn * OwnQuote::RATE, 2)];
                $price = $pay;
                $anyOwn = true;
            }

            /* ticket (and the margin) is PKR; visa, hotels and ziarat are SAR */
            if ($own) {
                $sar = $own['sar'];
                $pkr = max(0.0, $own['pkr']);
            } else {
                $sar = 0.0;

                if ($roe > 0) {
                    $pre = ($t === 'Child' && !$kidWith) ? 'child' : 'adult';
                    $sar = $t === 'Infant'
                        ? (float) $pkg->get('infantVisa')
                        : (float) $pkg->get($pre . 'Visa') + (float) $pkg->get($pre . 'Mk' . $room) + (float) $pkg->get($pre . 'Md' . $room) + (float) $pkg->get($pre . 'MkZiarat') + (float) $pkg->get($pre . 'MdZiarat');
                }

                $pkr = round($price - $sar * $roe, 2);

                if ($pkr < 0) {
                    $pkr = 0.0;
                    $sar = $roe > 0 ? round($price / $roe, 2) : 0.0;
                }
            }

            $pax[$i]['price'] = $price;
            $pax[$i]['pkr'] = $pkr;
            $pax[$i]['sar'] = round($sar, 2);
            $total += $price;
            $totalPkr += $pkr;
            $totalSar += round($sar, 2);
        }


        return [$pax, $total, $totalPkr, $totalSar, $anyOwn, $roe];
    }

    private function ownerCheck(Entity $e): void
    {
        /* HKTBA271: at the deadline the unused seats are given back; the agent reopens the group to see what is left */
        if ($e->get('tba') && !$e->get('tbaClosed') && $e->get('tbaDeadline') && strtotime($e->get('tbaDeadline') . ' UTC') < time()) {
            $f = $this->em->getEntityById('CPackageBooking', $e->getId());

            if ($f) {
                \Espo\Custom\Classes\HotelKurki\Tba::release($this->em, $f);
            }

            throw new BadRequest('The holding deadline has passed. Unused seats were released. Open the group again to see the passengers that remain.');
        }

        if ($e->get('stage') !== 'UR' || $e->get('status') !== 'On Hold') {
            throw new BadRequest('This reservation can no longer be changed here.');
        }

        if ($e->get('holdExpiry') && strtotime($e->get('holdExpiry') . ' UTC') < time()) {
            $e->set('status', 'Expired');
            $e->set('flowStatus', 'Expired');
            $this->em->saveEntity($e, ['skipHooks' => true]);

            throw new BadRequest('This reservation has expired. Please reserve again.');
        }
    }

    /** the agent keeps the reserved number of passengers: only the details are filled in */
    private function slots(Entity $e): array
    {
        $old = json_decode((string) $e->getFetched('passengers'), true);
        $new = json_decode((string) $e->get('passengers'), true);
        $old = is_array($old) ? array_values($old) : [];
        $new = is_array($new) ? array_values(array_filter($new, fn($p) => is_array($p))) : [];

        if (count($new) !== count($old)) {
            throw new BadRequest('The reservation is for ' . count($old) . ' passenger(s): add the details of exactly ' . count($old) . '.');
        }

        return $new;
    }

    /** HKFLOW154: Save details: keeps what the agent has typed so far, without submitting */
    private function saveDraft(Entity $e): void
    {
        $this->ownerCheck($e);
        $pax = $this->slots($e);
        $keep = ['type', 'room', 'givenName', 'surname', 'name', 'passport', 'passportExpiry', 'dob', 'sex', 'scan', 'ownTicket', 'ownVisa', 'childBed'];

        $old = json_decode((string) $e->getFetched('passengers'), true);
        $old = is_array($old) ? array_values($old) : [];

        foreach ($pax as $i => $p) {
            $pax[$i] = ['reserved' => true] + array_intersect_key($p, array_flip($keep));

            if (!empty($old[$i]['sharing'])) {
                $pax[$i]['sharing'] = $old[$i]['sharing']; /* HKSHARE238 fixed by the reservation */
            }

            if (!empty($old[$i]['childBed'])) {
                $pax[$i]['childBed'] = $old[$i]['childBed']; /* HKKID267 */
            }

            if (!empty($old[$i]['quint'])) {
                $pax[$i]['quint'] = true; /* HKQB453 */
            }

            /* the type and the gender of a place are fixed by the reservation */
            if (!empty($old[$i]['type'])) {
                $pax[$i]['type'] = $old[$i]['type'];
            }

            if (!empty($old[$i]['slotSex'])) {
                $pax[$i]['slotSex'] = $old[$i]['slotSex'];
            }
        }

        $e->set('passengers', json_encode($pax));

        /* HKMISS191: a reservation with some passports still to come shows Missing Details; nothing typed yet stays On Hold */
        $some = count(array_filter($pax, fn($p) => trim((string) ($p['passport'] ?? '')) !== ''));
        $e->set('flowStatus', $some > 0 ? 'Awaiting Passenger Details' : 'Reserved');
    }

    /** HKFLOW157: the passenger type is fixed by the reservation (a Child passport cannot fill an Infant place) and what was typed must be what the passport says */
    private function matchReservation(Entity $e, Entity $pkg, array &$pax): void
    {
        $old = json_decode((string) $e->getFetched('passengers'), true);
        $old = is_array($old) ? array_values($old) : [];
        $ref = substr((string) $pkg->get('departureDate'), 0, 10);

        foreach ($pax as $i => $p) {
            $w = 'Passenger ' . ($i + 1) . ': ';
            $slot = $old[$i]['type'] ?? null;

            if (!empty($old[$i]['sharing'])) {
                $pax[$i]['sharing'] = $old[$i]['sharing']; /* HKSHARE238 */
            }

            if (!empty($old[$i]['childBed'])) {
                $pax[$i]['childBed'] = $old[$i]['childBed']; /* HKKID267 fixed by the reservation: the client cannot change it */
            }

            if (!empty($old[$i]['quint'])) {
                $pax[$i]['quint'] = true; /* HKQB453 */
            }
            $dob = (string) ($p['dob'] ?? '');
            $t = null;

            if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $dob, $dm) && preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $ref, $rm)) {
                $age = (int) $rm[1] - (int) $dm[1] - (((int) $rm[2] < (int) $dm[2] || ((int) $rm[2] === (int) $dm[2] && (int) $rm[3] < (int) $dm[3])) ? 1 : 0);
                $t = $age < 0 || $age >= 120 ? null : ($age < 2 ? 'Infant' : ($age < 12 ? 'Child' : 'Adult'));
            }

            if ($slot && $t && $t !== $slot && !$e->get('tba')) { /* HKTBA280 */
                throw new BadRequest($w . 'this passport is for a ' . $t . ' but this place was reserved as ' . (in_array($slot, ['Adult', 'Infant'], true) ? 'an ' : 'a ') . $slot . '.');
            }

            if ($e->get('tba') && $t) {
                $pax[$i]['type'] = $t;
            } elseif ($slot) {
                $pax[$i]['type'] = $slot;
            }

            $ss = $old[$i]['slotSex'] ?? null;

            if ($ss) {
                $pax[$i]['slotSex'] = $ss;

                if ((string) ($p['sex'] ?? '') !== $ss) {
                    throw new BadRequest($w . 'this passport is for a ' . (($p['sex'] ?? '') === 'F' ? 'female' : 'male') . ' but this place was reserved as ' . ($ss === 'F' ? 'female' : 'male') . '.');
                }
            }

            $s = $p['scan'] ?? null;

            if (is_array($s)) {
                if (!empty($s['passport']) && strtoupper(trim((string) ($p['passport'] ?? ''))) !== strtoupper((string) $s['passport'])) {
                    throw new BadRequest($w . 'the passport number is not the same as on the passport.');
                }

                if (!empty($s['dob']) && $dob !== (string) $s['dob']) {
                    throw new BadRequest($w . 'the date of birth is not the same as on the passport.');
                }

                if (!empty($s['expiry']) && (string) ($p['passportExpiry'] ?? '') !== (string) $s['expiry']) {
                    throw new BadRequest($w . 'the passport expiry is not the same as on the passport.');
                }

                if (!empty($s['sex']) && (string) ($p['sex'] ?? '') !== (string) $s['sex']) {
                    throw new BadRequest($w . 'the gender is not the same as on the passport.');
                }
            }
        }
    }

    /** HKFLOW154: Confirm Reservation: every passenger complete, then the UR becomes a UB (same record, same number) and waits for review */
    private function confirmReservation(Entity $e): void
    {
        $this->ownerCheck($e);
        $p0 = json_decode((string) $e->get('passengers'), true); /* HKGS315 */

        if (is_array($p0) && !empty($p0[0]['seatHold'])) {
            throw new BadRequest('This group reservation holds seats only. Book the passengers from this hold.');
        }

        $this->tbaTrim($e); /* HKTBA271 */
        $pax = $this->slots($e);
        $pkg = $e->get('packageId') ? $this->em->getEntityById('CPackage', $e->get('packageId')) : null;

        if (!$pkg) {
            throw new BadRequest('Package not found.');
        }

        $this->validatePax($pax);
        $this->matchReservation($e, $pkg, $pax);
        $rooms = ['Sharing', 'Quad', 'Triple', 'Double'];
        $min = $this->ratesFor($e, $pkg);
        $avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, (string) $e->getId());
        $seatPax = count(array_filter($pax, fn($p) => empty($p['ownTicket']) && ($p['type'] ?? '') !== 'Infant'));

        if ($seatPax > $avail) {
            throw new BadRequest('Only ' . max($avail, 0) . ' seat(s) available.');
        }

        [$pax, $total, $totalPkr, $totalSar, $anyOwn, $roe] = $this->priceLoop($pkg, $pax, $min, $rooms, true);

        $e->set('roe', $anyOwn && $roe <= 1 ? OwnQuote::RATE : ($roe > 0 ? $roe : null));
        $e->set(['totalPkr' => round($totalPkr, 2), 'totalSar' => round($totalSar, 2)]);
        $e->set('passengers', json_encode($pax));
        $e->set('seats', $seatPax);
        $e->set('totalAmount', $total);
        $e->set('stage', 'UB');
        $e->set('flowStatus', 'Pending Review');
        $e->set('holdExpiry', null);
        $e->set('submittedAt', gmdate('Y-m-d H:i:s'));
    }

    /** HKCORR183: Awaiting Corrections: only the passenger details change (name, passport, dates, scan); the rooms, prices and seats stay as booked */
    private function resubmit(Entity $e): void
    {
        if ($e->get('stage') !== 'UB' || $e->get('flowStatus') !== 'Awaiting Corrections' || $e->get('status') !== 'On Hold') {
            throw new BadRequest('This booking is not waiting for corrections.');
        }

        $pax = $this->slots($e);
        $pkg = $e->get('packageId') ? $this->em->getEntityById('CPackage', $e->get('packageId')) : null;

        if (!$pkg) {
            throw new BadRequest('Package not found.');
        }

        $this->validatePax($pax);
        $this->matchReservation($e, $pkg, $pax);
        $old = json_decode((string) $e->getFetched('passengers'), true);
        $old = is_array($old) ? array_values($old) : [];
        $id = ['givenName', 'surname', 'name', 'passport', 'passportExpiry', 'dob', 'sex', 'scan'];

        foreach ($pax as $i => $p) {
            $pax[$i] = array_intersect_key($p, array_flip($id)) + (is_array($old[$i] ?? null) ? $old[$i] : []);
        }

        $e->set('passengers', json_encode($pax));
        $e->set('flowStatus', 'Pending Review');
        $e->set('reviewNote', null);
        $e->set('submittedAt', gmdate('Y-m-d H:i:s'));
    }
}

/* HKGS315 */

// HKHO324

// HKHO335

// HKNS388

// HKHD409

// HKQB453
