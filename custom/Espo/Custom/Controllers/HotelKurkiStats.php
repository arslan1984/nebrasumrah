<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\RoomOccupancy;
use Espo\ORM\EntityManager;

/** Numbers for the dashboard cards: rooms of today by state, in total and per city. */
class HotelKurkiStats
{
    public function __construct(private RoomOccupancy $occupancy, private Acl $acl, private EntityManager $em, private \Espo\Entities\User $user) {}

    /** Tells the browser whether the logged-in user is an administrator (the dashboard lock button is for admins only). */
    public function getActionMe(Request $request, Response $response): array
    {
        $hk = false;

        try {
            $hk = !$this->user->isAdmin() && $this->em->getRDBRepository('User')->getRelation($this->user, 'roles')->where(['name' => 'Housekeeping'])->count() > 0;
        } catch (\Throwable $e) {
        }

        $ksa = !$this->user->isAdmin() && \Espo\Custom\Classes\HotelKurki\KsaAccess::may($this->em, $this->user);

        return ['admin' => $this->user->isAdmin(), 'housekeeping' => $hk, 'ksa' => $ksa];
    }

    /** gives a KSA Team login its own menu (board, rooms, bookings, vouchers, hotels, housekeeping); returns changed=true the first time */
    public function postActionKsaSetup(Request $request, Response $response): array
    {
        if ($this->user->isAdmin() || !\Espo\Custom\Classes\HotelKurki\KsaAccess::may($this->em, $this->user)) {
            throw new Forbidden();
        }

        $p = $this->em->getEntityById('Preferences', $this->user->getId());

        if (!$p) {
            $p = $this->em->getNewEntity('Preferences');
            $p->set('id', $this->user->getId());
        }

        if ($p->get('useCustomTabList') && $p->get('hkKsaMenu') !== false) {
            $tl = $p->get('tabList');

            if (is_array($tl) && count($tl) && is_object($tl[0] ?? null) && ($tl[0]->id ?? '') === 'hkksa7') {
                return ['changed' => false];
            }
        }

        $p->set('useCustomTabList', true);
        $p->set('tabList', [
            (object) ['type' => 'url', 'id' => 'hkksa7', 'text' => 'My Dashboard', 'url' => '#StaffDash', 'iconClass' => 'fas fa-tachometer-alt', 'color' => '#d9b25f'],
            (object) ['type' => 'url', 'id' => 'hkksa5', 'text' => 'KSA Kurki Board', 'url' => '#CRoom/kurki', 'iconClass' => 'fas fa-th-large', 'color' => '#d9b25f'],
            'CRoom', 'CBooking', 'CHotelVoucher', 'CHotel',
            (object) ['type' => 'url', 'id' => 'hkksa6', 'text' => 'Transport Board', 'url' => '#TransportBoard', 'iconClass' => 'fas fa-bus', 'color' => '#d9b25f'],
            (object) ['type' => 'url', 'id' => 'hkksa3', 'text' => 'Cleaning Page', 'url' => '?entryPoint=cleaning', 'iconClass' => 'fas fa-broom', 'color' => '#d9b25f'],
        ]);
        $this->em->saveEntity($p);

        return ['changed' => true];
    }

    public function getActionRooms(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CRoom', 'read')) {
            throw new Forbidden();
        }

        $d = $this->occupancy->states();
        $out = ['total' => 0, 'cities' => []];

        foreach (RoomOccupancy::STATES as $s) {
            $out[$s] = count($d['state'][$s]);
            $out['total'] += $out[$s];

            foreach ($d['state'][$s] as $rid) {
                $c = $d['city'][$rid] ?? 'Other';
                $out['cities'][$c] = $out['cities'][$c] ?? array_fill_keys(RoomOccupancy::STATES, 0) + ['total' => 0];
                $out['cities'][$c][$s]++;
                $out['cities'][$c]['total']++;
            }
        }

        $out['day'] = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

        return $out;
    }

    /** Only the counters of the voucher list tiles (one light request instead of eight list queries). */
    public function getActionVoucherCounts(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $repo = $this->em->getRDBRepository('CHotelVoucher');
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $live = ['status!=' => 'Cancelled'];
        $out = [];

        foreach (['Draft', 'Pending', 'Approved', 'Cancelled'] as $st) {
            $out[strtolower($st)] = $repo->where(['status' => $st])->count();
        }

        $out['byHand'] = $repo->where($live + ['hkMessage*' => '%BOOK THE HOTEL BY HAND%'])->count();
        $out['unpaid'] = $repo->where($live + ['paymentStatus' => ['Unpaid', 'Partially']])->count();
        $out['travelSoon'] = $repo->where($live + ['travelDate>=' => $today, 'travelDate<=' => (new \DateTime('+7 days', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d')])->count();
        $out['createdToday'] = $repo->where([
            'createdAt>=' => gmdate('Y-m-d H:i:s', strtotime($today . ' 00:00:00')),
            'createdAt<' => gmdate('Y-m-d H:i:s', strtotime($today . ' 00:00:00 +1 day')),
        ])->count();

        return $out;
    }

    /** Numbers for the voucher / transport / money cards of the dashboard. */
    public function getActionOps(Request $request, Response $response): array
    {
        $out = ['vouchers' => [], 'transport' => [], 'money' => [], 'bookings' => [], 'recent' => [], 'travel' => []];
        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $soon = (new \DateTime('+7 days', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');

        if ($this->acl->checkScope('CHotelVoucher', 'read')) {
            $repo = $this->em->getRDBRepository('CHotelVoucher');

            foreach (['Draft', 'Pending', 'Approved', 'Cancelled'] as $st) {
                $out['vouchers'][strtolower($st)] = $repo->where(['status' => $st])->count();
            }

            $live = ['status!=' => 'Cancelled'];

            $out['vouchers']['byHand'] = $repo->where($live + ['hkMessage*' => '%BOOK THE HOTEL BY HAND%'])->count();
            $out['vouchers']['unpaid'] = $repo->where($live + ['paymentStatus' => ['Unpaid', 'Partially']])->count();
            $out['vouchers']['travelSoon'] = $repo->where($live + ['travelDate>=' => $today, 'travelDate<=' => $soon])->count();
            $out['vouchers']['createdToday'] = $repo->where([
                'createdAt>=' => gmdate('Y-m-d H:i:s', strtotime($today . ' 00:00:00')),
                'createdAt<' => gmdate('Y-m-d H:i:s', strtotime($today . ' 00:00:00 +1 day')),
            ])->count();

            $money = ['profitPkr' => 0.0, 'profitSar' => 0.0, 'balancePkr' => 0.0, 'balanceSar' => 0.0];

            foreach ($repo->where($live)->select(array_keys($money))->find() as $v) {
                foreach ($money as $k => $_) {
                    $money[$k] += (float) $v->get($k);
                }
            }

            $out['money'] = $money;

            foreach ($repo->where($live)->order('createdAt', 'DESC')->limit(0, 8)->find() as $v) {
                $out['recent'][] = [
                    'id' => $v->getId(), 'name' => $v->get('name'), 'head' => $v->get('familyHead'), 'agent' => $v->get('agentName'),
                    'pax' => (int) $v->get('pax'), 'status' => $v->get('status'), 'travelDate' => $v->get('travelDate'),
                    'payment' => $v->get('paymentStatus'), 'hk' => $v->get('hkStatus'),
                    'byHand' => str_contains((string) $v->get('hkMessage'), 'BOOK THE HOTEL BY HAND'),
                ];
            }

            foreach ($repo->where($live + ['travelDate>=' => $today, 'travelDate<=' => $soon])->order('travelDate', 'ASC')->limit(0, 8)->find() as $v) {
                $out['travel'][] = [
                    'id' => $v->getId(), 'name' => $v->get('name'), 'head' => $v->get('familyHead'), 'pax' => (int) $v->get('pax'),
                    'travelDate' => $v->get('travelDate'), 'flight' => trim($v->get('departureFlight') . ' ' . $v->get('departureFlightNo')),
                    'sector' => $v->get('departureSector'),
                ];
            }
        }

        if ($this->acl->checkScope('CTransport', 'read')) {
            $repo = $this->em->getRDBRepository('CTransport');
            $live = ['status!=' => 'Cancelled'];

            $out['transport']['today'] = $repo->where($live + ['travelDate' => $today])->count();
            $out['transport']['upcoming'] = $repo->where($live + ['travelDate>=' => $today])->count();
            $out['transport']['unconfirmed'] = $repo->where(['status!=' => ['Cancelled', 'Completed'], 'confirmed!=' => 'Yes', 'travelDate>=' => $today])->count();
        }

        if ($this->acl->checkScope('CBooking', 'read')) {
            $repo = $this->em->getRDBRepository('CBooking');

            $out['bookings']['pending'] = $repo->where(['bookingStatus' => 'Pending'])->count();
            $out['bookings']['balanceDue'] = $repo->where(['bookingStatus' => ['Pending', 'Confirmed', 'Checked In', 'Checked Out'], 'balance>' => 0])->count();
        }

        return $out;
    }
}
