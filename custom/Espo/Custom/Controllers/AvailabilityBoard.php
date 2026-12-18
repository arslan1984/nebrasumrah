<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\RoomOccupancy;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\EntityManager;

/**
 * Hotel Availability report (read only). For one hotel or all hotels and a range of dates it works out, per date and per room type,
 * how many rooms and beds are available, occupied (checked in) and reserved (confirmed or pending, not arrived), plus the rooms of the
 * chosen date with their guests. Same rules as the KSA Kurki Board: bed-sharing stays use their pax as beds, other stays use the whole room.
 */
class AvailabilityBoard
{
    private const TYPES = ['Sharing', 'Double', 'Triple', 'Quad', 'Quint'];

    public function __construct(private EntityManager $em, private Acl $acl, private RoomService $rooms, private \Espo\Entities\User $user) {}

    private function guard(): void
    {
        if (!$this->acl->checkScope('CRoom', 'read') || !$this->acl->checkScope('CBooking', 'read')) {
            throw new Forbidden();
        }

        if (\Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($this->user) === 'Sub Admin') {
            throw new Forbidden('This screen is not given to a Sub Admin.');
        }
    }

    private static function typeOf(string $t): string
    {
        $t = trim($t);

        foreach (self::TYPES as $k) {
            if (stripos($t, $k) === 0) {
                return $k;
            }
        }

        return $t === '' ? 'Sharing' : $t;
    }

    private static function blank(): array
    {
        return ['rooms' => 0, 'beds' => 0, 'roomsOcc' => 0, 'roomsRes' => 0, 'roomsBlk' => 0, 'bedsOcc' => 0, 'bedsRes' => 0, 'bedsBlk' => 0];
    }

    /** GET AvailabilityBoard/Data {hotelId ('' = all), from, to, date?} */
    public function getActionData(Request $request, Response $response): array
    {
        $this->guard();

        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $from = (string) ($request->getQueryParam('from') ?: $today);
        $to = (string) ($request->getQueryParam('to') ?: '');
        $hotelId = (string) ($request->getQueryParam('hotelId') ?? '');
        $re = '/^\d{4}-\d{2}-\d{2}$/';

        if (!preg_match($re, $from)) {
            throw new BadRequest('Wrong from date.');
        }

        if ($to === '' || !preg_match($re, $to)) {
            $to = (new \DateTime($from))->modify('+6 day')->format('Y-m-d');
        }

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        if ((new \DateTime($from))->diff(new \DateTime($to))->days > 60) {
            $to = (new \DateTime($from))->modify('+60 day')->format('Y-m-d');
        }

        $date = (string) ($request->getQueryParam('date') ?: $from);

        if (!preg_match($re, $date) || $date < $from || $date > $to) {
            $date = $from;
        }

        $hotels = [];
        $hotelNames = [];

        foreach ($this->em->getRDBRepository('CHotel')->order('name')->find() as $h) {
            if ($this->em->getRDBRepository('CRoom')->where(['hotelId' => $h->getId()])->count() === 0) {
                continue;
            }

            $hotels[] = ['id' => $h->getId(), 'name' => (string) $h->get('name'), 'city' => RoomOccupancy::cityOf((string) $h->get('city'), (string) $h->get('name'))];
            $hotelNames[$h->getId()] = (string) $h->get('name');
        }

        $roomWhere = $hotelId !== '' && $hotelId !== 'all' ? ['hotelId' => $hotelId] : ['hotelId' => array_keys($hotelNames) ?: ['none']];
        $roomList = [];

        foreach ($this->em->getRDBRepository('CRoom')->where($roomWhere)->find() as $r) {
            $roomList[$r->getId()] = $r;
        }

        $bookWhere = ['bookingStatus' => RoomService::ACTIVE_STATUSES, 'checkIn<=' => $to, 'checkOut>=' => $from, 'hotelId' => array_values(array_unique(array_map(fn($r) => (string) $r->get('hotelId'), $roomList))) ?: ['none']];
        $byRoom = [];
        $waiting = [];
        $flow = [];
        $moves = [];
        $vouchers = [];

        foreach ($this->em->getRDBRepository('CBooking')->where($bookWhere)->order('checkIn')->find() as $b) {
            $ids = array_values(array_filter($this->rooms->roomIdsOf($b), fn($id) => isset($roomList[$id])));
            $pax = max(1, (int) $b->get('pax'));
            $in = (string) $b->get('checkIn');
            $out = (string) $b->get('checkOut');

            $flow[$in]['in'] = ($flow[$in]['in'] ?? 0) + $pax;
            $flow[$out]['out'] = ($flow[$out]['out'] ?? 0) + $pax;

            if ((string) $b->get('voucherNo') !== '') {
                $vouchers[(string) $b->get('voucherNo')] = true;
            }

            $moveRow = fn(string $t, string $d) => ['d' => $d, 't' => $t, 'h' => (string) $b->get('hotelId'), 'n' => (string) $b->get('name'), 'p' => $pax, 'v' => (string) $b->get('voucherNo'), 'r' => (string) $b->get('roomNumbers'), 'in' => $in, 'out' => $out, 'st' => (string) $b->get('bookingStatus')];

            if ($in >= $from && $in <= $to) {
                $moves[] = $moveRow('in', $in);
            }

            if ($out >= $from && $out <= $to) {
                $moves[] = $moveRow('out', $out);
            }

            if ($out <= $from) {
                continue;
            }

            if (!$ids) {
                $waiting[] = ['id' => $b->getId(), 'name' => (string) $b->get('name'), 'pax' => $pax, 'in' => $in, 'out' => $out, 'hotel' => $hotelNames[(string) $b->get('hotelId')] ?? ''];

                continue;
            }

            foreach ($ids as $rid) {
                $byRoom[$rid][] = $b;
            }
        }

        $agents = [];

        if ($vouchers) {
            foreach ($this->em->getRDBRepository('CHotelVoucher')->where(['name' => array_keys($vouchers)])->find() as $v) {
                $agents[(string) $v->get('name')] = ['id' => $v->getId(), 'agent' => (string) ($v->get('agentName') ?: '')];
            }
        }

        $dates = [];

        for ($d = new \DateTime($from); $d->format('Y-m-d') <= $to; $d->modify('+1 day')) {
            $dates[] = $d->format('Y-m-d');
        }

        $days = [];
        $roomsOut = [];
        $hd = [];

        foreach ($dates as $day) {
            $types = [];
            $tot = self::blank();

            foreach ($roomList as $rid => $r) {
                $cap = max(1, (int) $r->get('bedCapacity'));
                $type = self::typeOf((string) $r->get('roomType'));
                $status = (string) $r->get('roomStatus');
                $blocked = in_array($status, ['Maintenance', 'Out of Order'], true);
                $occ = 0;
                $res = 0;
                $stays = [];

                foreach ($byRoom[$rid] ?? [] as $b) {
                    if ((string) $b->get('checkIn') > $day || (string) $b->get('checkOut') <= $day) {
                        continue;
                    }

                    $beds = in_array((string) $b->get('sharingType'), RoomService::BED_SHARING, true) ? max(1, (int) $b->get('pax')) : $cap;
                    $beds = min($beds, $cap);
                    $inHouse = (string) $b->get('bookingStatus') === 'Checked In';

                    if ($inHouse) {
                        $occ += $beds;
                    } else {
                        $res += $beds;
                    }

                    if ($day === $date) {
                        $vn = (string) $b->get('voucherNo');
                        $stays[] = [
                            'name' => (string) $b->get('name'), 'voucher' => $vn, 'voucherId' => $agents[$vn]['id'] ?? '', 'agent' => $agents[$vn]['agent'] ?? '',
                            'pax' => (int) $b->get('pax'), 'beds' => $beds, 'in' => (string) $b->get('checkIn'), 'out' => (string) $b->get('checkOut'),
                            'status' => (string) $b->get('bookingStatus'), 'conf' => (string) $b->get('confirmationNumber'),
                        ];
                    }
                }

                $occ = min($occ, $cap);
                $res = min($res, $cap - $occ);
                $t = $types[$type] ?? self::blank();
                $t['rooms']++;
                $t['beds'] += $cap;

                if ($blocked) {
                    $t['roomsBlk']++;
                    $t['bedsBlk'] += max(0, $cap - $occ - $res);
                }

                if ($occ > 0) {
                    $t['roomsOcc']++;
                } elseif ($res > 0) {
                    $t['roomsRes']++;
                }

                $t['bedsOcc'] += $occ;
                $t['bedsRes'] += $res;
                $types[$type] = $t;

                $hk = (string) $r->get('hotelId');
                $h = $hd[$hk][$day][$type] ?? self::blank();
                $h['rooms']++;
                $h['beds'] += $cap;
                $h['roomsBlk'] += $blocked ? 1 : 0;
                $h['roomsOcc'] += $occ > 0 ? 1 : 0;
                $h['roomsRes'] += ($occ === 0 && $res > 0) ? 1 : 0;
                $h['bedsOcc'] += $occ;
                $h['bedsRes'] += $res;
                $hd[$hk][$day][$type] = $h;

                if ($day === $date) {
                    $roomsOut[] = [
                        'id' => $rid, 'hotel' => $hotelNames[(string) $r->get('hotelId')] ?? '', 'number' => (string) $r->get('roomNumber'), 'floor' => (string) $r->get('floor'),
                        'type' => $type, 'beds' => $cap, 'occ' => $occ, 'res' => $res, 'blocked' => $blocked, 'status' => $status, 'stays' => $stays,
                    ];
                }
            }

            foreach (self::TYPES as $k) {
                $types[$k] = $types[$k] ?? self::blank();
            }

            foreach ($types as $t) {
                foreach ($t as $key => $val) {
                    $tot[$key] += $val;
                }
            }

            $days[] = ['date' => $day, 'types' => $types, 'total' => $tot, 'checkIns' => $flow[$day]['in'] ?? 0, 'checkOuts' => $flow[$day]['out'] ?? 0];
        }

        usort($roomsOut, fn($a, $b) => [$a['hotel'], (int) $a['number'], $a['number']] <=> [$b['hotel'], (int) $b['number'], $b['number']]);

        return ['hotels' => $hotels, 'hotelId' => $hotelId === '' ? 'all' : $hotelId, 'from' => $from, 'to' => $to, 'date' => $date, 'days' => $days, 'rooms' => $roomsOut, 'waiting' => count($waiting), 'types' => self::TYPES, 'perHotel' => $hd, 'moves' => array_map(function ($m) use ($agents) { $m['a'] = $agents[$m['v']]['agent'] ?? ''; return $m; }, $moves)];
    }
}
