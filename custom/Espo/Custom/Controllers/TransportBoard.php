<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\Config;
use Espo\Custom\Classes\HotelKurki\KsaAccess;
use Espo\ORM\EntityManager;

/** Transport board: waiting passenger groups on the left, the day's trips (bus, driver, seats) on the right. */
class TransportBoard
{
    public const ROUTES = ['JEDDAH AIRPORT - MAKKAH', 'JEDDAH AIRPORT - MADINAH', 'MAKKAH - MADINAH', 'MADINAH - MAKKAH', 'MADINAH AIRPORT - MADINAH', 'MADINAH - MADINAH AIRPORT', 'MAKKAH - JEDDAH AIRPORT', 'MADINAH - JEDDAH AIRPORT', 'ZIYARAT MAKKAH', 'ZIYARAT MADINAH', 'OTHER'];

    public function __construct(private EntityManager $em, private \Espo\Entities\User $user, private Config $config, private \Espo\Core\FileStorage\Manager $fileStorage) {}

    /** secret part of the shared driver link */
    public static function key(Config $c): string
    {
        return substr(hash_hmac('sha256', 'nebras-driver-link', (string) ($c->get('passwordSalt') ?: $c->get('cryptKey'))), 0, 24);
    }

    private function guard(): void
    {
        if (!KsaAccess::may($this->em, $this->user) || !KsaAccess::allows($this->user, ['trn', 'vou'])) {
            throw new Forbidden();
        }
    }

    private function body(Request $r): \stdClass
    {
        $b = $r->getParsedBody();

        return is_object($b) ? $b : (object) [];
    }

    private function day($v): string
    {
        $v = (string) $v;

        return preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) ? $v : (new \DateTime('now', new \DateTimeZone('Asia/Riyadh')))->format('Y-m-d');
    }

    /** Once an expense is added, the trip card is locked for the staff; only an administrator can still change it. */
    private function locked($trip): ?array
    {
        if (!$trip || $this->user->isAdmin()) {
            return null;
        }

        try {
            $n = $this->em->getRDBRepository('CTripExpense')->where(['tripId' => $trip->getId()])->count();
        } catch (\Throwable $e) {
            $n = 0;
        }

        return $n > 0 ? ['ok' => false, 'error' => 'This trip is locked because an expense was added. Only an administrator can change it.'] : null;
    }

    private function recount(string $tripId): void
    {
        $trip = $this->em->getEntityById('CTransportTrip', $tripId);

        if (!$trip) {
            return;
        }

        $sum = 0;

        foreach ($this->em->getRDBRepository('CTransportRequest')->where(['tripId' => $tripId, 'status!=' => 'CANCELLED'])->find() as $q) {
            $sum += (int) $q->get('pax');
        }

        $trip->set('passengers', $sum);
        $this->em->saveEntity($trip);
    }

    public function getActionData(Request $request, Response $response): array
    {
        $this->guard();
        $date = $this->day($request->getQueryParam('date'));

        $feedError = '';

        /* reading the vouchers into the board is heavy: do it at most once every 40 seconds (or when Refresh is pressed), not on every click */
        $stamp = dirname(__DIR__, 4) . '/data/transport-feed.stamp';
        $fresh = is_file($stamp) && (time() - (int) @filemtime($stamp)) < 40 && !$request->getQueryParam('force');

        if (!$fresh) {
            try {
                \Espo\Custom\Classes\HotelKurki\TransportFeed::pull($this->em, date('Y-m-d', strtotime($date . ' -30 days')));
                @file_put_contents($stamp, (string) time());
            } catch (\Throwable $e) {
                $feedError = $e->getMessage();
            }
        }

        $repoT = $this->em->getRDBRepository('CTransportTrip');

        /* passengers still sitting on a trip that was cancelled earlier go back to waiting (two queries, recent trips only) */
        $cancelled = [];

        foreach ($repoT->select(['id'])->where(['status' => 'CANCELLED', 'tripDate>=' => date('Y-m-d', strtotime($date . ' -45 days'))])->find() as $ct) {
            $cancelled[] = $ct->getId();
        }

        if ($cancelled) {
            foreach ($this->em->getRDBRepository('CTransportRequest')->where(['tripId' => $cancelled, 'status!=' => 'CANCELLED'])->find() as $q) {
                $q->set(['tripId' => null, 'status' => 'WAITING']);
                $this->em->saveEntity($q);
            }
        }

        $vehicles = [];

        foreach ($this->em->getRDBRepository('CVehicle')->where(['isActive' => true])->order('name')->find() as $v) {
            $vehicles[$v->getId()] = ['id' => $v->getId(), 'name' => (string) $v->get('name'), 'seats' => (int) $v->get('seats'), 'type' => (string) $v->get('vehicleType'), 'owner' => (string) $v->get('owner'), 'vendor' => (string) $v->get('vendorName')];
        }

        $drivers = [];

        foreach ($this->em->getRDBRepository('CDriver')->where(['isActive' => true])->order('name')->find() as $d) {
            $drivers[] = ['id' => $d->getId(), 'name' => (string) $d->get('name'), 'phone' => (string) $d->get('phone'), 'vehicleId' => $d->get('vehicleId')];
        }

        $trips = [];
        $ids = [];

        foreach ($repoT->where(['tripDate' => $date])->order('tripTime')->find() as $t) {
            $ids[] = $t->getId();
            $v = $vehicles[$t->get('vehicleId')] ?? null;
            $trips[$t->getId()] = [
                'id' => $t->getId(), 'time' => (string) $t->get('tripTime'), 'route' => (string) $t->get('route'), 'status' => (string) $t->get('status'),
                'vehicleId' => $t->get('vehicleId'), 'vehicle' => (string) $t->get('vehicleName'), 'seats' => $v ? $v['seats'] : 0, 'owner' => $v ? $v['owner'] : '',
                'driverId' => $t->get('driverId'), 'driver' => (string) $t->get('driverName'), 'pax' => (int) $t->get('passengers'),
                'startedAt' => (string) $t->get('startedAt'), 'lat' => $t->get('lastLat'), 'lng' => $t->get('lastLng'), 'pingAt' => (string) $t->get('lastPingAt'),
                'sale' => $t->get('salePrice'), 'cost' => $t->get('cost'), 'extra' => (float) $t->get('extraCost'), 'total' => (float) $t->get('totalCost'), 'expenses' => [], 'locked' => false, 'requests' => [],
            ];
        }

        if ($ids) {
            try {
                foreach ($this->em->getRDBRepository('CTripExpense')->where(['tripId' => $ids])->order('createdAt')->find() as $x) {
                    $trips[$x->get('tripId')]['locked'] = !$this->user->isAdmin();
                $trips[$x->get('tripId')]['expenses'][] = [
                        'id' => $x->getId(), 'type' => (string) $x->get('expenseType'), 'amount' => (float) $x->get('amount'), 'note' => (string) $x->get('note'),
                        'receipt' => (bool) $x->get('receiptId'), 'by' => (string) $x->get('createdByName'), 'at' => (string) $x->get('createdAt'),
                        'mine' => $this->user->isAdmin(),
                    ];
                }
            } catch (\Throwable $e) {
                // expenses table is created by the CRM Rebuild; the board works without it
            }

            foreach ($this->em->getRDBRepository('CTransportRequest')->where(['tripId' => $ids, 'status!=' => 'CANCELLED'])->find() as $q) {
                $trips[$q->get('tripId')]['requests'][] = ['id' => $q->getId(), 'name' => (string) $q->get('name'), 'pax' => (int) $q->get('pax'), 'flight' => (string) $q->get('flightNo'), 'phone' => (string) $q->get('phone'), 'voucher' => (string) $q->get('voucherName'), 'pickup' => (string) $q->get('pickup'), 'dropoff' => (string) $q->get('dropoff')];
            }
        }

        $waiting = [];

        foreach ($this->em->getRDBRepository('CTransportRequest')->where(['status' => 'WAITING', 'travelDate' => $date])->order('travelTime')->find() as $q) {
            $waiting[] = ['id' => $q->getId(), 'name' => (string) $q->get('name'), 'pax' => (int) $q->get('pax'), 'route' => (string) $q->get('route'), 'time' => (string) $q->get('travelTime'), 'flight' => (string) $q->get('flightNo'), 'phone' => (string) $q->get('phone'), 'voucher' => (string) $q->get('voucherName'), 'pickup' => (string) $q->get('pickup'), 'dropoff' => (string) $q->get('dropoff')];
        }

        $other = $this->em->getRDBRepository('CTransportRequest')->where(['status' => 'WAITING', 'travelDate!=' => $date])->count();

        return ['date' => $date, 'trips' => array_values($trips), 'waiting' => $waiting, 'otherWaiting' => $other, 'vehicles' => array_values($vehicles), 'drivers' => $drivers, 'routes' => self::ROUTES, 'key' => self::key($this->config), 'feedError' => $feedError, 'demoDone' => is_file(dirname(__DIR__, 4) . '/data/transport-demo.done')];
    }

    /** adds sample vehicles, drivers, one outside vendor and a few waiting groups so the board can be tried */
    /** Where every started trip's bus is right now (each trip has its own position), refreshed by the drivers' phones. */
    public function getActionLive(Request $request, Response $response): array
    {
        $this->guard();
        $out = [];

        foreach ($this->em->getRDBRepository('CTransportTrip')->where(['status' => 'ON THE WAY'])->find() as $t) {
            $out[$t->getId()] = ['lat' => $t->get('lastLat'), 'lng' => $t->get('lastLng'), 'at' => (string) $t->get('lastPingAt'), 'speed' => $t->get('lastSpeed'), 'startedAt' => (string) $t->get('startedAt')];
        }

        return ['trips' => $out, 'now' => gmdate('Y-m-d H:i:s')];
    }

    public function postActionDemo(Request $request, Response $response): array
    {
        $this->guard();

        $flag = dirname(__DIR__, 4) . '/data/transport-demo.done';

        if (is_file($flag) || $this->em->getRDBRepository('CVehicle')->count() > 0) {
            @file_put_contents($flag, date('c'));

            return ['ok' => true, 'skipped' => true];
        }

        @file_put_contents($flag, date('c'));

        $vendor = $this->em->getNewEntity('CTransportVendor');
        $vendor->set(['name' => 'AL SAFA TRANSPORT (DEMO)', 'phone' => '0500000000']);
        $this->em->saveEntity($vendor);
        $veh = [];

        foreach ([['BUS 01 (DEMO)', 'BUS 49 SEATS', 49, 'OWN'], ['BUS 02 (DEMO)', 'BUS 49 SEATS', 49, 'OWN'], ['COASTER 03 (DEMO)', 'COASTER', 35, 'OWN'], ['GMC 04 (DEMO)', 'GMC', 7, 'VENDOR']] as $r) {
            $v = $this->em->getNewEntity('CVehicle');
            $v->set(['name' => $r[0], 'vehicleType' => $r[1], 'seats' => $r[2], 'owner' => $r[3], 'vendorId' => $r[3] === 'VENDOR' ? $vendor->getId() : null, 'isActive' => true]);
            $this->em->saveEntity($v);
            $veh[] = $v->getId();
        }

        foreach ([['AHMED KHAN (DEMO)', '0501111111'], ['BILAL HUSSAIN (DEMO)', '0502222222'], ['SALEEM RAZA (DEMO)', '0503333333'], ['KHALID MAHMOOD (DEMO)', '0504444444']] as $i => $r) {
            $d = $this->em->getNewEntity('CDriver');
            $d->set(['name' => $r[0], 'phone' => $r[1], 'vehicleId' => $veh[$i] ?? null, 'isActive' => true]);
            $this->em->saveEntity($d);
        }

        $today = $this->day('');
        $tomorrow = date('Y-m-d', strtotime($today . ' +1 day'));

        foreach ([['DEMO MASARAT KHALIL GROUP', 40, 'JEDDAH AIRPORT - MAKKAH', $today, '14:30', 'SV 727'], ['DEMO TARA ZAHBI GROUP', 12, 'JEDDAH AIRPORT - MAKKAH', $today, '14:30', 'SV 727'], ['DEMO SAIF AL MAJD FAMILY', 5, 'MAKKAH - MADINAH', $today, '09:00', ''], ['DEMO WEDAM SIX GROUP', 30, 'MADINAH AIRPORT - MADINAH', $tomorrow, '08:00', 'SV 1403']] as $r) {
            $q = $this->em->getNewEntity('CTransportRequest');
            $q->set(['name' => $r[0], 'pax' => $r[1], 'route' => $r[2], 'travelDate' => $r[3], 'travelTime' => $r[4], 'flightNo' => $r[5], 'status' => 'WAITING']);
            $this->em->saveEntity($q);
        }

        return ['ok' => true];
    }

    public function postActionAddRequest(Request $request, Response $response): array
    {
        $this->guard();
        $b = $this->body($request);
        $name = mb_strtoupper(trim((string) ($b->name ?? '')));

        if ($name === '') {
            return ['ok' => false, 'error' => 'Please type the guest or group name.'];
        }

        $q = $this->em->getNewEntity('CTransportRequest');
        $q->set([
            'name' => $name, 'pax' => max(1, (int) ($b->pax ?? 1)), 'route' => in_array($b->route ?? '', self::ROUTES, true) ? $b->route : self::ROUTES[0],
            'travelDate' => $this->day($b->date ?? ''), 'travelTime' => mb_strtoupper(trim((string) ($b->time ?? ''))), 'flightNo' => mb_strtoupper(trim((string) ($b->flight ?? ''))),
            'phone' => trim((string) ($b->phone ?? '')), 'status' => 'WAITING',
        ]);
        $this->em->saveEntity($q);

        return ['ok' => true, 'id' => $q->getId()];
    }

    public function postActionRemoveRequest(Request $request, Response $response): array
    {
        $this->guard();
        $q = $this->em->getEntityById('CTransportRequest', (string) ($this->body($request)->id ?? ''));

        if ($q) {
            $trip = $q->get('tripId');
            $this->em->removeEntity($q);

            if ($trip) {
                $this->recount($trip);
            }
        }

        return ['ok' => true];
    }

    public function postActionNewTrip(Request $request, Response $response): array
    {
        $this->guard();
        $b = $this->body($request);
        $v = $this->em->getEntityById('CVehicle', (string) ($b->vehicleId ?? ''));

        if (!$v) {
            return ['ok' => false, 'error' => 'Please choose a vehicle.'];
        }

        $date = $this->day($b->date ?? '');
        $time = mb_strtoupper(trim((string) ($b->time ?? '')));
        $route = in_array($b->route ?? '', self::ROUTES, true) ? $b->route : self::ROUTES[0];

        $need = 0;

        foreach ((array) ($b->requestIds ?? []) as $rid) {
            $q0 = $this->em->getEntityById('CTransportRequest', (string) $rid);
            $need += $q0 ? (int) $q0->get('pax') : 0;
        }

        if ((int) $v->get('seats') > 0 && $need > (int) $v->get('seats')) {
            return ['ok' => false, 'hard' => true, 'error' => $v->get('name') . ' has only ' . (int) $v->get('seats') . ' seats but the selected groups are ' . $need . ' passengers. Choose a bigger vehicle or split the groups.'];
        }

        if ($time !== '') {
            $clash = $this->em->getRDBRepository('CTransportTrip')->where(['vehicleId' => $v->getId(), 'tripDate' => $date, 'tripTime' => $time, 'status!=' => 'CANCELLED'])->count();

            if ($clash && empty($b->force)) {
                return ['ok' => false, 'clash' => true, 'error' => $v->get('name') . ' already has a trip on this day at ' . $time . '. Continue anyway?'];
            }
        }

        $t = $this->em->getNewEntity('CTransportTrip');
        $t->set(['name' => mb_strtoupper($route . ' ' . $date . ' ' . $time), 'tripDate' => $date, 'tripTime' => $time, 'route' => $route, 'vehicleId' => $v->getId(), 'vendorId' => $v->get('vendorId'), 'driverId' => ($b->driverId ?? '') ?: null, 'status' => 'PLANNED', 'passengers' => 0]);
        $this->em->saveEntity($t);

        foreach ((array) ($b->requestIds ?? []) as $rid) {
            $q = $this->em->getEntityById('CTransportRequest', (string) $rid);

            if ($q && $q->get('status') === 'WAITING') {
                $q->set(['tripId' => $t->getId(), 'status' => 'ASSIGNED']);
                $this->em->saveEntity($q);
            }
        }

        $this->recount($t->getId());

        return ['ok' => true, 'id' => $t->getId()];
    }

    public function postActionAssign(Request $request, Response $response): array
    {
        $this->guard();
        $b = $this->body($request);
        $q = $this->em->getEntityById('CTransportRequest', (string) ($b->requestId ?? ''));
        $t = $this->em->getEntityById('CTransportTrip', (string) ($b->tripId ?? ''));

        if (!$q || !$t || in_array($t->get('status'), ['DONE', 'CANCELLED'], true)) {
            return ['ok' => false, 'error' => 'This trip can no longer take passengers.'];
        }

        if ($lk = $this->locked($t)) {
            return $lk;
        }

        $v = $t->get('vehicleId') ? $this->em->getEntityById('CVehicle', (string) $t->get('vehicleId')) : null;
        $seats = $v ? (int) $v->get('seats') : 0;
        $after = (int) $t->get('passengers') + ($q->get('tripId') === $t->getId() ? 0 : (int) $q->get('pax'));

        if ($seats && $after > $seats) {
            return ['ok' => false, 'hard' => true, 'error' => $v->get('name') . ' has only ' . $seats . ' seats. It already carries ' . (int) $t->get('passengers') . ' and this group is ' . (int) $q->get('pax') . ', so ' . $after . ' would not fit. Choose another vehicle or another trip.'];
        }

        $old = $q->get('tripId');
        $q->set(['tripId' => $t->getId(), 'status' => 'ASSIGNED']);
        $this->em->saveEntity($q);
        $this->recount($t->getId());

        if ($old && $old !== $t->getId()) {
            $this->recount($old);
        }

        return ['ok' => true];
    }

    public function postActionUnassign(Request $request, Response $response): array
    {
        $this->guard();
        $q = $this->em->getEntityById('CTransportRequest', (string) ($this->body($request)->requestId ?? ''));

        if ($q && $q->get('tripId')) {
            if ($lk = $this->locked($this->em->getEntityById('CTransportTrip', (string) $q->get('tripId')))) {
                return $lk;
            }

            $old = $q->get('tripId');
            $q->set(['tripId' => null, 'status' => 'WAITING']);
            $this->em->saveEntity($q);
            $this->recount($old);
        }

        return ['ok' => true];
    }

    public function postActionTripSet(Request $request, Response $response): array
    {
        $this->guard();
        $b = $this->body($request);
        $t = $this->em->getEntityById('CTransportTrip', (string) ($b->tripId ?? ''));

        if (!$t) {
            return ['ok' => false];
        }

        if ($lk = $this->locked($t)) {
            return $lk;
        }

        if (isset($b->driverId)) {
            $t->set('driverId', $b->driverId ?: null);
        }

        if (isset($b->vehicleId) && $b->vehicleId) {
            $v = $this->em->getEntityById('CVehicle', (string) $b->vehicleId);

            if ($v && (int) $v->get('seats') > 0 && (int) $t->get('passengers') > (int) $v->get('seats')) {
                return ['ok' => false, 'hard' => true, 'error' => $v->get('name') . ' has only ' . (int) $v->get('seats') . ' seats, but this trip carries ' . (int) $t->get('passengers') . ' passengers. Move some passengers out first.'];
            }

            if ($v) {
                $t->set(['vehicleId' => $v->getId(), 'vendorId' => $v->get('vendorId')]);
            }
        }

        foreach (['salePrice', 'cost'] as $f) {
            if (isset($b->$f) && $b->$f !== '') {
                $t->set($f, (float) $b->$f);
            }
        }

        if (isset($b->status) && in_array($b->status, ['PLANNED', 'ON THE WAY', 'DONE', 'CANCELLED'], true)) {
            $t->set('status', $b->status);

            if ($b->status === 'ON THE WAY' && !$t->get('startedAt')) {
                $t->set('startedAt', gmdate('Y-m-d H:i:s'));
            }

            if ($b->status === 'DONE' && !$t->get('doneAt')) {
                $t->set('doneAt', gmdate('Y-m-d H:i:s'));
            }

            if ($b->status === 'CANCELLED') {
                /* the bus was cancelled or the group moves to another bus: its passengers wait for a new trip */
                foreach ($this->em->getRDBRepository('CTransportRequest')->where(['tripId' => $t->getId(), 'status!=' => 'CANCELLED'])->find() as $q) {
                    $q->set(['tripId' => null, 'status' => 'WAITING']);
                    $this->em->saveEntity($q);
                }

                $t->set('passengers', 0);
            }

            if ($b->status === 'DONE') {
                foreach ($this->em->getRDBRepository('CTransportRequest')->where(['tripId' => $t->getId(), 'status' => 'ASSIGNED'])->find() as $q) {
                    $q->set('status', 'DONE');
                    $this->em->saveEntity($q);
                }
            }
        }

        $this->em->saveEntity($t);

        return ['ok' => true];
    }

    public function postActionDeleteTrip(Request $request, Response $response): array
    {
        $this->guard();
        $t = $this->em->getEntityById('CTransportTrip', (string) ($this->body($request)->tripId ?? ''));

        if ($lk = $this->locked($t)) {
            return $lk;
        }

        if ($t) {
            foreach ($this->em->getRDBRepository('CTransportRequest')->where(['tripId' => $t->getId()])->find() as $q) {
                $q->set(['tripId' => null, 'status' => 'WAITING']);
                $this->em->saveEntity($q);
            }

            $this->em->removeEntity($t);
        }

        return ['ok' => true];
    }

    public const EXPENSE_TYPES = ['FUEL', 'TYRE PUNCTURE / REPAIR', 'VEHICLE REPAIR', 'TOLL', 'PARKING', 'DRIVER ALLOWANCE / FOOD', 'WASHING', 'FINE', 'OTHER'];

    /**
     * Unexpected costs on the road (fuel, puncture, toll...) with the photo of each slip, all saved together.
     * The trip is locked for the staff once its expenses are saved.
     */
    public function postActionAddExpense(Request $request, Response $response): array
    {
        $this->guard();
        $b = $this->body($request);
        $trip = $this->em->getEntityById('CTransportTrip', (string) ($b->tripId ?? ''));

        if (!$trip) {
            return ['ok' => false, 'error' => 'Trip not found.'];
        }

        if ($lk = $this->locked($trip)) {
            return $lk;
        }

        $items = (isset($b->items) && is_array($b->items)) ? $b->items : [$b];

        if (!$items || count($items) > 30) {
            return ['ok' => false, 'error' => 'Add between 1 and 30 expenses.'];
        }

        /* check every line first, so either all are saved or none */
        $clean = [];

        foreach ($items as $n => $it) {
            $it = (object) $it;
            $amount = round((float) ($it->amount ?? 0), 2);

            if ($amount <= 0 || $amount > 1000000) {
                return ['ok' => false, 'error' => 'Enter the amount in SAR for expense ' . ($n + 1) . '.'];
            }

            $bytes = null;
            $mime = '';
            $photo = (string) ($it->photo ?? '');

            if ($photo !== '') {
                if (!preg_match('#^data:(image/(?:jpeg|png|webp));base64,(.+)$#s', $photo, $m)) {
                    return ['ok' => false, 'error' => 'The slip of expense ' . ($n + 1) . ' must be a photo (JPG, PNG or WEBP).'];
                }

                $bytes = base64_decode($m[2], true);
                $mime = $m[1];

                if ($bytes === false || strlen($bytes) < 200 || strlen($bytes) > 8 * 1024 * 1024) {
                    return ['ok' => false, 'error' => 'The photo of expense ' . ($n + 1) . ' is too large or damaged. Take it again.'];
                }
            }

            $clean[] = [
                'type' => in_array($it->type ?? '', self::EXPENSE_TYPES, true) ? $it->type : 'OTHER',
                'amount' => $amount, 'note' => mb_strtoupper(trim((string) ($it->note ?? ''))), 'bytes' => $bytes, 'mime' => $mime,
            ];
        }

        $day = (new \DateTime('now', new \DateTimeZone('Asia/Riyadh')))->format('Y-m-d');
        $ids = [];

        foreach ($clean as $c) {
            $x = $this->em->getNewEntity('CTripExpense');
            $x->set([
                'tripId' => $trip->getId(), 'expenseType' => $c['type'], 'amount' => $c['amount'], 'note' => $c['note'],
                'expenseDate' => $day, 'addedFrom' => 'APP', 'createdById' => $this->user->getId(),
            ]);

            if ($c['bytes'] !== null) {
                $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'][$c['mime']];
                $att = $this->em->getNewEntity('Attachment');
                $att->set(['name' => 'slip-' . date('Ymd-His') . '-' . (count($ids) + 1) . '.' . $ext, 'type' => $c['mime'], 'size' => strlen($c['bytes']), 'role' => 'Attachment', 'relatedType' => 'CTripExpense', 'field' => 'receipt', 'contents' => $c['bytes']]);
                $this->em->saveEntity($att);

                try {
                    if (!$this->fileStorage->exists($att)) {
                        $this->fileStorage->putContents($att, $c['bytes']);
                    }
                } catch (\Throwable $e) {
                    $this->fileStorage->putContents($att, $c['bytes']);
                }

                $x->set('receiptId', $att->getId());
            }

            $this->em->saveEntity($x);
            $ids[] = $x->getId();
        }

        return ['ok' => true, 'ids' => $ids, 'count' => count($ids)];
    }

    public function postActionDeleteExpense(Request $request, Response $response): array
    {
        $this->guard();
        $x = $this->em->getEntityById('CTripExpense', (string) ($this->body($request)->id ?? ''));

        if (!$x) {
            return ['ok' => true];
        }

        if (!$this->user->isAdmin()) {
            return ['ok' => false, 'error' => 'An expense cannot be changed or removed once it is added. Ask an administrator.'];
        }

        $this->em->removeEntity($x);

        return ['ok' => true];
    }

    /** The slip photo of an expense, as a data link. */
    public function getActionReceipt(Request $request, Response $response): array
    {
        $this->guard();
        $x = $this->em->getEntityById('CTripExpense', (string) $request->getQueryParam('id'));
        $att = $x && $x->get('receiptId') ? $this->em->getEntityById('Attachment', (string) $x->get('receiptId')) : null;

        if (!$att) {
            return ['data' => ''];
        }

        return ['data' => 'data:' . ($att->get('type') ?: 'image/jpeg') . ';base64,' . base64_encode($this->fileStorage->getContents($att))];
    }

    /** Voucher look-up for the KSA staff app: read only, no prices. GET TransportBoard/Vouchers?q= */
    public function getActionVouchers(Request $request, Response $response): array
    {
        $this->guard();
        $q = trim((string) $request->getQueryParam('q'));

        if ($q === '') {
            return ['list' => []];
        }

        $list = [];
        $rows = $this->em->getRDBRepository('CHotelVoucher')
            ->where(['OR' => [['name*' => '%' . $q . '%'], ['agentName*' => '%' . $q . '%'], ['familyHead*' => '%' . $q . '%'], ['manualNo*' => '%' . $q . '%']]])
            ->order('createdAt', 'DESC')->limit(0, 20)->find();

        foreach ($rows as $v) {
            $list[] = ['id' => $v->getId(), 'name' => (string) $v->get('name'), 'status' => (string) $v->get('status'), 'agentName' => (string) $v->get('agentName'), 'familyHead' => (string) $v->get('familyHead'), 'pax' => (int) $v->get('pax')];
        }

        return ['list' => $list];
    }

    /** One voucher for the KSA staff app: names, dates, flights, hotels, transport and confirmation numbers only. GET TransportBoard/Voucher?id= */
    public function getActionVoucher(Request $request, Response $response): array
    {
        $this->guard();
        $v = $this->em->getEntityById('CHotelVoucher', (string) $request->getQueryParam('id'));

        if (!$v) {
            throw new \Espo\Core\Exceptions\NotFound();
        }

        $out = ['id' => $v->getId()];

        foreach (['name', 'status', 'agentName', 'familyHead', 'pax', 'departureFlight', 'departureFlightNo', 'departureSector', 'returnFlight', 'returnFlightNo', 'returnSector', 'depDepartureAt', 'retDepartureAt'] as $f) {
            $out[$f] = $v->get($f);
        }

        foreach ($v->getAttributeList() as $a) {
            if (stripos($a, 'confirm') !== false && !isset($out[$a]) && is_scalar($v->get($a))) {
                $out[$a] = $v->get($a);
            }
        }

        $keep = function ($json, array $keys) {
            $a = is_string($json) ? json_decode($json ?: '[]', true) : $json;
            $r = [];

            foreach (is_array($a) ? $a : [] as $row) {
                $o = [];

                foreach ($keys as $k) {
                    if (isset($row[$k])) {
                        $o[$k] = $row[$k];
                    }
                }

                $r[] = $o;
            }

            return $r;
        };

        $out['accommodation'] = $keep($v->get('accommodation'), ['hotelName', 'hotel', 'city', 'checkIn', 'checkOut', 'roomType', 'rooms', 'meal']);
        $out['transportRows'] = $keep($v->get('transportRows'), ['serviceType', 'route', 'vehicleType', 'travelDate', 'pickupTime', 'pickupLocation', 'dropoffLocation']);

        return $out;
    }
}
