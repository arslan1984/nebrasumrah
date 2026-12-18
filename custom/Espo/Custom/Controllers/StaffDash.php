<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\KsaAccess;
use Espo\Custom\Classes\HotelKurki\NeedsAction;
use Espo\Custom\Classes\HotelKurki\RoomOccupancy;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * One dashboard for every office login. What a person sees depends on the department role and,
 * for the KSA Team, on the screens the admin ticked on the Staff page.
 *   GET /StaffDash/Data[?dept=ksa|hk|transport|accounts|pk]   (dept preview is for the admin only)
 * Blocks: cio (check in/out), kb (rooms), hk (cleaning), trn (transport), pkv (vouchers), acc (money)
 */
class StaffDash
{
    private const ROLE = ['ksa team' => 'ksa', 'housekeeping' => 'hk', 'transport desk' => 'transport', 'accounts department' => 'accounts', 'reservations' => 'pk'];
    private const TITLE = ['ksa' => 'KSA Team', 'hk' => 'Housekeeping', 'transport' => 'Transport Desk', 'accounts' => 'Accounts', 'pk' => 'Pakistan Office'];
    private const BLOCKS = ['ksa' => ['cio', 'kb', 'hk', 'trn'], 'hk' => ['hk'], 'transport' => ['trn'], 'accounts' => ['acc'], 'pk' => ['pkv', 'acc']];

    public function __construct(private User $user, private EntityManager $em, private RoomOccupancy $occupancy) {}

    private const DASH = ['type' => 'url', 'id' => 'hkdash', 'text' => 'My Dashboard', 'url' => '#StaffDash', 'iconClass' => 'fas fa-tachometer-alt', 'color' => '#d9b25f'];

    /** Gives a non-KSA staff login a menu that starts with the dashboard (the KSA Team menu is set by KsaSetup). */
    public static function applyMenu(EntityManager $em, string $userId, string $dept): void
    {
        $more = [
            'hk' => [(object) ['type' => 'url', 'id' => 'hkcln', 'text' => 'Cleaning Page', 'url' => '?entryPoint=cleaning', 'iconClass' => 'fas fa-broom', 'color' => '#d9b25f']],
            'transport' => [(object) ['type' => 'url', 'id' => 'hktrb', 'text' => 'Transport Board', 'url' => '#TransportBoard', 'iconClass' => 'fas fa-bus', 'color' => '#d9b25f']],
            'accounts' => ['CHotelVoucher', 'CBooking'],
            'pk' => ['CHotelVoucher', 'CBooking', 'CHotel'],
        ][$dept] ?? null;

        if ($more === null) {
            return;
        }

        $p = $em->getEntityById('Preferences', $userId);

        if (!$p) {
            $p = $em->getNewEntity('Preferences');
            $p->set('id', $userId);
        }

        $tl = $p->get('tabList');

        if ($p->get('useCustomTabList') && is_array($tl) && count($tl)) {
            foreach ($tl as $t) {
                if (is_object($t) && ($t->id ?? '') === 'hkdash') {
                    return;
                }
            }

            array_unshift($tl, (object) self::DASH);
            $p->set('tabList', $tl);
        } else {
            $p->set('useCustomTabList', true);
            $p->set('tabList', array_merge([(object) self::DASH], $more));
        }

        $em->saveEntity($p);
    }

    /** Admin: put the dashboard into every existing staff menu (not the KSA Team: they get it at their next sign-in). */
    public function postActionApplyAll(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $n = 0;

        foreach ($this->em->getRDBRepository('User')->where(['type' => 'regular', 'isActive' => true])->find() as $u) {
            if ($u->isAdmin()) {
                continue;
            }

            foreach ($u->getLinkMultipleIdList('roles') as $rid) {
                $r = $this->em->getEntityById('Role', $rid);
                $d = $r ? (self::ROLE[strtolower((string) $r->get('name'))] ?? '') : '';

                if ($d !== '' && $d !== 'ksa') {
                    self::applyMenu($this->em, $u->getId(), $d);
                    $n++;
                    break;
                }
            }
        }

        return ['ok' => true, 'changed' => $n];
    }

    private function deptOf(): string
    {
        foreach ($this->user->getLinkMultipleIdList('roles') as $rid) {
            $r = $this->em->getEntityById('Role', $rid);
            $n = $r ? strtolower((string) $r->get('name')) : '';

            if (isset(self::ROLE[$n])) {
                return self::ROLE[$n];
            }
        }

        return '';
    }

    private function day(): string
    {
        return (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
    }

    public function getActionData(Request $request, Response $response): array
    {
        $dept = $this->deptOf();
        $isAdmin = $this->user->isAdmin();
        $want = (string) $request->getQueryParam('dept');

        if ($isAdmin) {
            $dept = isset(self::TITLE[$want]) ? $want : ($dept ?: 'pk');
        } elseif ($dept === '') {
            throw new Forbidden('This login has no department yet. Ask the admin to choose one on the Staff page.');
        }

        $blocks = self::BLOCKS[$dept];

        if ($dept === 'ksa' && !$isAdmin) {
            $screens = KsaAccess::screens($this->user);

            if ($screens !== null) {
                $map = ['cio' => 'cio', 'kb' => 'kb', 'hk' => 'hk', 'trn' => 'trn'];
                $blocks = array_values(array_filter($blocks, fn ($b) => in_array($b, $screens, true) && isset($map[$b])));

                if (!$blocks) {
                    $blocks = ['cio'];
                }
            }
        }

        $day = $this->day();
        $out = ['dept' => $dept, 'title' => self::TITLE[$dept], 'day' => $day, 'admin' => $isAdmin, 'depts' => $isAdmin ? self::TITLE : new \stdClass(), 'blocks' => []];

        foreach ($blocks as $b) {
            try {
                $out['blocks'][$b] = $this->{'block' . ucfirst($b)}($day);
            } catch (\Throwable $e) {
                $out['blocks'][$b] = ['error' => 'Could not load this part.'];
            }
        }

        return $out;
    }

    /** Reception action on one booking from the "Needs staff action" list. */
    private function reception(Request $request, string $to): array
    {
        if (!$this->user->isAdmin() && !($this->deptOf() === 'ksa' && KsaAccess::allows($this->user, ['cio']))) {
            throw new Forbidden('This is for the KSA reception.');
        }

        $data = $request->getParsedBody();
        $id = (string) ($data->id ?? '');
        $note = trim((string) ($data->note ?? ''));
        $b = $id !== '' ? $this->em->getEntityById('CBooking', $id) : null;

        if (!$b) {
            return ['ok' => false, 'message' => 'Booking not found.'];
        }

        $from = (string) $b->get('bookingStatus');
        $allowed = ['Checked In' => ['Pending', 'Confirmed'], 'No Show' => ['Pending', 'Confirmed'], 'Checked Out' => ['Checked In']];

        if (!in_array($from, $allowed[$to], true)) {
            return ['ok' => false, 'message' => 'This booking is already ' . $from . '.'];
        }

        $b->set('bookingStatus', $to);

        if ($to === 'No Show' || $note !== '') {
            $line = date('d-m-Y H:i') . ' ' . $this->user->get('userName') . ': ' . $to . ($note !== '' ? ' - ' . $note : '');
            $old = trim((string) $b->get('notes'));
            $b->set('notes', $old === '' ? $line : $old . "\n" . $line);
        }

        try {
            $this->em->saveEntity($b);
        } catch (\Throwable $e) {
            return ['ok' => false, 'message' => $e->getMessage() ?: 'Could not save this booking.'];
        }

        return ['ok' => true, 'status' => $to];
    }

    public function postActionArrived(Request $request, Response $response): array
    {
        return $this->reception($request, 'Checked In');
    }

    public function postActionNoShow(Request $request, Response $response): array
    {
        return $this->reception($request, 'No Show');
    }

    public function postActionDeparted(Request $request, Response $response): array
    {
        return $this->reception($request, 'Checked Out');
    }

    /* ---------- KSA reception: check in / out ---------- */
    private function blockCio(string $day): array
    {
        $r = $this->em->getRDBRepository('CBooking');
        $arr = $r->where(['checkIn' => $day, 'bookingStatus' => ['Pending', 'Confirmed']]);
        $dep = $r->where(['checkOut' => $day, 'bookingStatus' => 'Checked In']);
        $row = function ($b) {
            return ['id' => $b->getId(), 'voucher' => (string) $b->get('voucherNo'), 'name' => (string) $b->get('name'), 'hotel' => (string) $b->get('hotelName'),
                'pax' => (int) $b->get('pax'), 'status' => (string) $b->get('bookingStatus'), 'time' => (string) ($b->get('checkInTime') ?: ''), 'out' => (string) ($b->get('checkOutTime') ?: '')];
        };
        $tiles = [
            ['Arrivals to check in', $r->where(['checkIn' => $day, 'bookingStatus' => ['Pending', 'Confirmed']])->count(), '#2f6fe0'],
            ['Check-outs due today', $r->where(['checkOut' => $day, 'bookingStatus' => 'Checked In'])->count(), '#e08a1e'],
            ['Guests in the hotel', $r->where(['bookingStatus' => 'Checked In'])->count(), '#1f9d57'],
            ['Needs staff action', $r->where(NeedsAction::any())->count(), '#d64545'],
        ];
        $lists = [
            ['Arriving today', array_map($row, iterator_to_array($arr->order('createdAt')->limit(0, 12)->find(), false)), 'cio'],
            ['Leaving today', array_map(fn ($b) => array_merge($row($b), ['time' => $row($b)['out']]), iterator_to_array($dep->order('createdAt')->limit(0, 12)->find(), false)), 'cio'],
            ['Needs staff action (possible no-show / forgotten check-out)', array_map(function ($b) use ($row) {
                $in = (string) $b->get('bookingStatus') === 'Checked In';

                return array_merge($row($b), ['act' => $in ? 'out' : 'in', 'time' => ($in ? 'was due out ' . $b->get('checkOut') : 'was due in ' . $b->get('checkIn'))]);
            }, iterator_to_array($r->where(NeedsAction::any())->order('checkIn')->limit(0, 30)->find(), false)), 'cio'],
        ];

        return ['title' => 'Check in / out', 'tiles' => $tiles, 'lists' => $lists, 'go' => 'cio'];
    }

    /* ---------- KSA: rooms ---------- */
    private function blockKb(string $day): array
    {
        $d = $this->occupancy->states();
        $n = fn ($s) => count($d['state'][$s]);

        return ['title' => 'Rooms today', 'go' => 'kb', 'tiles' => [
            ['Free rooms', $n('available'), '#1f9d57'], ['Occupied', $n('occupied'), '#2f6fe0'], ['Reserved', $n('reserved'), '#e08a1e'],
            ['To clean', $n('cleaning'), '#8e5bd6'], ['Out of order', $n('blocked'), '#d64545'],
        ], 'lists' => []];
    }

    /* ---------- Cleaning ---------- */
    private function blockHk(string $day): array
    {
        $repo = $this->em->getRDBRepository('CRoom');
        $mk = function ($status) use ($repo) {
            $rows = [];

            foreach ($repo->where(['roomStatus' => $status])->order('roomNumber')->limit(0, 40)->find() as $x) {
                $rows[] = ['name' => 'Room ' . $x->get('roomNumber'), 'hotel' => (string) $x->get('hotelName'), 'status' => (string) $x->get('roomStatus')];
            }

            return $rows;
        };
        $need = $mk('Needs Cleaning');
        $busy = $mk('Cleaning');
        $out = $mk('Out of Order');
        $mt = $mk('Maintenance');

        return ['title' => 'Cleaning', 'go' => 'hk', 'tiles' => [
            ['Rooms to clean', $repo->where(['roomStatus' => 'Needs Cleaning'])->count(), '#8e5bd6'], ['Being cleaned now', $repo->where(['roomStatus' => 'Cleaning'])->count(), '#2f6fe0'],
            ['Maintenance', $repo->where(['roomStatus' => 'Maintenance'])->count(), '#e08a1e'], ['Out of order', $repo->where(['roomStatus' => 'Out of Order'])->count(), '#d64545'],
        ], 'lists' => [['Waiting to be cleaned', array_merge($need, $busy), 'hk'], ['Out of service', array_merge($out, $mt), 'hk']]];
    }

    /* ---------- Transport ---------- */
    private function blockTrn(string $day): array
    {
        $t = $this->em->getRDBRepository('CTransportTrip');
        $q = $this->em->getRDBRepository('CTransportRequest');
        $rows = [];

        foreach ($t->where(['tripDate' => $day, 'status!=' => 'CANCELLED'])->order('tripTime')->limit(0, 20)->find() as $x) {
            $rows[] = ['name' => trim($x->get('tripTime') . ' ' . $x->get('route')), 'hotel' => trim((string) $x->get('driverName') . ' ' . (string) $x->get('vehicleName')), 'pax' => (int) $x->get('passengers'), 'status' => (string) $x->get('status')];
        }

        $wait = [];

        foreach ($q->where(['travelDate' => $day, 'status' => 'WAITING'])->order('travelTime')->limit(0, 12)->find() as $x) {
            $wait[] = ['name' => trim($x->get('travelTime') . ' ' . $x->get('route')), 'hotel' => (string) $x->get('name'), 'pax' => (int) $x->get('pax'), 'status' => 'WAITING'];
        }

        return ['title' => 'Transport today', 'go' => 'trn', 'tiles' => [
            ['Trips today', $t->where(['tripDate' => $day, 'status!=' => 'CANCELLED'])->count(), '#2f6fe0'],
            ['On the way', $t->where(['tripDate' => $day, 'status' => 'ON THE WAY'])->count(), '#e08a1e'],
            ['Done', $t->where(['tripDate' => $day, 'status' => 'DONE'])->count(), '#1f9d57'],
            ['Waiting for a vehicle', $q->where(['travelDate' => $day, 'status' => 'WAITING'])->count(), '#d64545'],
        ], 'lists' => [['Trips', $rows, 'trn'], ['Groups waiting for a vehicle', $wait, 'trn']]];
    }

    /* ---------- Pakistan office: vouchers ---------- */
    private function blockPkv(string $day): array
    {
        $v = $this->em->getRDBRepository('CHotelVoucher');
        $live = ['status!=' => 'Cancelled'];
        $soon = (new \DateTime('+7 days', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $from = gmdate('Y-m-d H:i:s', strtotime($day . ' 00:00:00 -5 hours'));
        $row = fn ($x) => ['id' => $x->getId(), 'name' => (string) $x->get('name'), 'hotel' => (string) $x->get('familyHead'), 'pax' => (int) $x->get('pax'),
            'status' => (string) $x->get('status'), 'time' => (string) $x->get('travelDate')];
        $recent = iterator_to_array($v->where($live)->order('createdAt', 'DESC')->limit(0, 10)->find(), false);
        $travel = iterator_to_array($v->where($live + ['travelDate>=' => $day, 'travelDate<=' => $soon])->order('travelDate')->limit(0, 10)->find(), false);
        $hand = iterator_to_array($v->where($live + ['hkMessage*' => '%BOOK THE HOTEL BY HAND%'])->order('createdAt', 'DESC')->limit(0, 10)->find(), false);

        return ['title' => 'Vouchers', 'go' => 'vou', 'link' => '#CHotelVoucher', 'tiles' => [
            ['Made today', $v->where(['createdAt>=' => $from])->count(), '#2f6fe0'],
            ['Waiting approval', $v->where(['status' => 'Pending'])->count(), '#e08a1e'],
            ['Travelling in 7 days', $v->where($live + ['travelDate>=' => $day, 'travelDate<=' => $soon])->count(), '#8e5bd6'],
            ['Hotel to book by hand', $v->where($live + ['hkMessage*' => '%BOOK THE HOTEL BY HAND%'])->count(), '#d64545'],
            ['Not fully paid', $v->where($live + ['paymentStatus' => ['Unpaid', 'Partially']])->count(), '#c4452b'],
            ['Drafts', $v->where(['status' => 'Draft'])->count(), '#7b8aa8'],
        ], 'lists' => [['Travelling soon', array_map($row, $travel), 'vou'], ['Book the hotel by hand', array_map($row, $hand), 'vou'], ['Latest vouchers', array_map($row, $recent), 'vou']]];
    }

    /* ---------- Money ---------- */
    private function blockAcc(string $day): array
    {
        $v = $this->em->getRDBRepository('CHotelVoucher');
        $live = ['status!=' => 'Cancelled'];
        $m = ['profitPkr' => 0.0, 'profitSar' => 0.0, 'balancePkr' => 0.0, 'balanceSar' => 0.0];

        foreach ($v->where($live)->select(array_keys($m))->find() as $x) {
            foreach ($m as $k => $_) {
                $m[$k] += (float) $x->get($k);
            }
        }

        $due = [];

        foreach ($v->where($live + ['paymentStatus' => ['Unpaid', 'Partially']])->order('travelDate')->limit(0, 12)->find() as $x) {
            $due[] = ['id' => $x->getId(), 'name' => (string) $x->get('name'), 'hotel' => (string) $x->get('agentName'), 'pax' => (int) $x->get('pax'), 'status' => (string) $x->get('paymentStatus'),
                'time' => (string) $x->get('travelDate'), 'money' => number_format((float) $x->get('balancePkr')) . ' PKR / ' . number_format((float) $x->get('balanceSar')) . ' SAR'];
        }

        $f = fn ($n) => number_format($n);

        return ['title' => 'Money', 'go' => 'vou', 'link' => '#CHotelVoucher', 'tiles' => [
            ['Balance to collect (PKR)', $f($m['balancePkr']), '#d64545'], ['Balance to collect (SAR)', $f($m['balanceSar']), '#e08a1e'],
            ['Profit (PKR)', $f($m['profitPkr']), '#1f9d57'], ['Profit (SAR)', $f($m['profitSar']), '#2f6fe0'],
            ['Vouchers not fully paid', $v->where($live + ['paymentStatus' => ['Unpaid', 'Partially']])->count(), '#8e5bd6'],
        ], 'lists' => [['Not fully paid (soonest travel first)', $due, 'vou']]];
    }
}
