<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\Config;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\EntityManager;
use Espo\Entities\User;

/**
 * Data health: bookings and rooms that need attention.
 * ?entryPoint=dataHealth[&issue=...][&hotel=<id>][&csv=1][&fix=1 (admin: sync room statuses first)]
 */
class DataHealth implements EntryPoint
{
    private const ISSUES = [
        'overdueIn' => 'Check-in overdue (still Confirmed)',
        'overdueOut' => 'Check-out overdue (still Checked In)',
        'noRoom' => 'No room assigned',
        'noRate' => 'No room rate',
        'beds' => 'More guests than beds',
        'roomStatus' => 'Room status differs from bookings',
        'vNights' => 'Voucher: total nights differ from its hotel stays',
        'vStay' => 'Voucher: stay dates and nights do not agree',
        'vBooking' => 'Voucher: approved stay has no booking',
    ];

    public function __construct(
        private EntityManager $entityManager,
        private Acl $acl,
        private User $user,
        private RoomService $rooms
    ) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CBooking', 'read') || !$this->acl->checkScope('CRoom', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $issueFilter = (string) $request->getQueryParam('issue');
        $hotelId = (string) $request->getQueryParam('hotel');
        $fixed = 0;

        if ($request->getQueryParam('fix') && $this->user->isAdmin()) {
            $ids = [];

            foreach ($this->entityManager->getRDBRepository('CRoom')->select(['id'])->find() as $r) {
                $ids[] = (string) $r->getId();
            }

            $before = $this->roomStatusMap();
            $this->rooms->refresh($ids);
            $fixed = count(array_diff_assoc($this->roomStatusMap(), $before));
        }

        $hotels = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->order('name')->find() as $h) {
            $hotels[$h->getId()] = (string) $h->get('name');
        }

        $rows = [];
        $count = array_fill_keys(array_keys(self::ISSUES), 0);
        $add = function (string $issue, string $ref, string $guest, string $hotel, string $room, string $detail, string $hid) use (&$rows, &$count, $issueFilter, $hotelId) {
            $count[$issue]++;

            if (($issueFilter !== '' && $issueFilter !== $issue) || ($hotelId !== '' && $hotelId !== $hid)) {
                return;
            }

            $rows[] = [self::ISSUES[$issue], $ref, $guest, $hotel, $room, $detail];
        };

        $rooms = [];

        foreach ($this->entityManager->getRDBRepository('CRoom')->find() as $r) {
            $rooms[$r->getId()] = $r;
        }

        $busy = [];

        foreach ($this->entityManager->getRDBRepository('CBooking')->order('checkIn')->find() as $b) {
            $status = (string) $b->get('bookingStatus');
            $ref = (string) $b->get('bookingNumber');
            $hid = (string) $b->get('hotelId');
            $hotel = $hotels[$hid] ?? (string) $b->get('hotelName');
            $guest = (string) $b->get('guestName');
            $in = substr((string) $b->get('checkIn'), 0, 10);
            $out = substr((string) $b->get('checkOut'), 0, 10);
            $roomIds = $this->rooms->roomIdsOf($b);
            $roomNo = (string) $b->get('roomNumbers');
            $active = in_array($status, RoomService::ACTIVE_STATUSES, true);

            if ($status === 'Checked In') {
                foreach ($roomIds as $rid) {
                    $busy[$rid] = true;
                }
            }

            if ($status === 'Confirmed' && $in !== '' && $in < $today && $out > $today) {
                $add('overdueIn', $ref, $guest, $hotel, $roomNo, 'Check-in was ' . $in . ' - status not updated', $hid);
            }

            if ($status === 'Checked In' && $out !== '' && $out < $today) {
                $add('overdueOut', $ref, $guest, $hotel, $roomNo, 'Check-out was ' . $out . ' - status not updated', $hid);
            }

            if ($active && !$roomIds) {
                $add('noRoom', $ref, $guest, $hotel, '', $in . ' to ' . $out, $hid);
            }

            if ($active && (float) $b->get('roomRate') <= 0) {
                $add('noRate', $ref, $guest, $hotel, $roomNo, $in . ' to ' . $out, $hid);
            }

            if ($active && $roomIds) {
                $beds = 0;

                foreach ($roomIds as $rid) {
                    $beds += isset($rooms[$rid]) ? (int) $rooms[$rid]->get('bedCapacity') : 0;
                }

                $pax = max((int) $b->get('pax'), (int) $b->get('guestCount'));

                if ($beds > 0 && $pax > $beds) {
                    $add('beds', $ref, $guest, $hotel, $roomNo, $pax . ' guests, ' . $beds . ' beds', $hid);
                }
            }
        }

        foreach ($rooms as $rid => $r) {
            $s = (string) $r->get('roomStatus');
            $hid = (string) $r->get('hotelId');

            if (in_array($s, ['Cleaning', 'Needs Cleaning', 'Maintenance', 'Out of Order'], true)) {
                continue;
            }

            if (isset($busy[$rid]) && $s !== 'Occupied') {
                $add('roomStatus', '', '', $hotels[$hid] ?? '', (string) $r->get('roomNumber'), 'Guest checked in, room shows ' . $s, $hid);
            } elseif (!isset($busy[$rid]) && $s === 'Occupied') {
                $add('roomStatus', '', '', $hotels[$hid] ?? '', (string) $r->get('roomNumber'), 'Room shows Occupied, nobody checked in', $hid);
            }
        }

        /* Vouchers made in the CRM (TV-xxxxx): nights, stay dates and bookings */
        $stays = [];

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->find() as $st) {
            $stays[(string) $st->get('voucherId')][] = $st;
        }

        $bookings = $this->entityManager->getRDBRepository('CBooking')
            ->where(['bookingStatus!=' => 'Cancelled'])->find();

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->order('name')->find() as $v) {
            $name = (string) $v->get('name');

            if (!str_starts_with($name, 'TV-') || $v->get('status') === 'Cancelled') {
                continue;
            }

            $list = $stays[$v->getId()] ?? [];
            $sum = 0;
            $agent = (string) $v->get('agentName');

            foreach ($list as $st) {
                $sum += (int) $st->get('nights');
                $in = substr((string) $st->get('checkIn'), 0, 10);
                $out = substr((string) $st->get('checkOut'), 0, 10);
                $hid = (string) $st->get('hotelId');
                $hn = $hotels[$hid] ?? '';

                if ($in !== '' && $out !== '') {
                    $diff = (int) round((strtotime($out) - strtotime($in)) / 86400);

                    if ($diff !== (int) $st->get('nights')) {
                        $add('vStay', $name, $agent, $hn, '', $in . ' to ' . $out . ' = ' . $diff . ' nights, stay says ' . (int) $st->get('nights'), $hid);
                    }
                }

                if ($v->get('status') === 'Approved' && $in !== '' && $out !== '') {
                    $found = false;

                    foreach ($bookings as $b) {
                        if ((string) $b->get('hotelId') === $hid && substr((string) $b->get('checkIn'), 0, 10) === $in && substr((string) $b->get('checkOut'), 0, 10) === $out
                            && in_array((string) $b->get('voucherNo'), [$name, (string) $v->get('manualNo')], true)) {
                            $found = true;
                            break;
                        }
                    }

                    if (!$found) {
                        $add('vBooking', $name, $agent, $hn, '', $in . ' to ' . $out . ' - no booking for this stay', $hid);
                    }
                }
            }

            if ($list && (int) $v->get('totalNights') !== $sum) {
                $add('vNights', $name, $agent, '', '', 'Voucher says ' . (int) $v->get('totalNights') . ' nights, stays add up to ' . $sum, '');
            }
        }

        $total = array_sum($count);
        $cards = [[$total, 'Items to review']];

        foreach (self::ISSUES as $k => $l) {
            $cards[] = [$count[$k], $l];
        }

        if ($request->getQueryParam('fix')) {
            $cards[] = [$fixed, 'Room statuses corrected now'];
        }

        P::send($response, [
            'title' => 'Data health - ' . date('d M Y', strtotime($today)),
            'entry' => 'dataHealth',
            'csv' => (bool) $request->getQueryParam('csv'),
            'csvName' => 'data-health-' . $today,
            'filters' => [
                ['issue', 'Issue', 'select', ['' => 'All issues'] + self::ISSUES, $issueFilter],
                ['hotel', 'Hotel', 'select', ['' => 'All hotels'] + $hotels, $hotelId],
            ],
            'cards' => $cards,
            'head' => ['Issue', 'Booking', 'Guest', 'Hotel', 'Room', 'Detail'],
            'rows' => $rows,
            'note' => 'Admin: add &fix=1 to the address to correct room statuses from the bookings (they are also corrected automatically every 15 minutes).',
        ]);
    }

    /** @return array<string,string> */
    private function roomStatusMap(): array
    {
        $m = [];

        foreach ($this->entityManager->getRDBRepository('CRoom')->select(['id', 'roomStatus'])->find() as $r) {
            $m[$r->getId()] = (string) $r->get('roomStatus');
        }

        return $m;
    }
}
