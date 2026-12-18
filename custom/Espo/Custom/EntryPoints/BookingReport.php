<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\ORM\EntityManager;

/** Booking / reservation report: ?entryPoint=bookingReport&by=checkIn|checkOut|createdAt&from=..&to=..&status=..&hotel=<id> */
class BookingReport implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private \Espo\Entities\User $user) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('BookingReport') || !$this->acl->checkScope('CBooking', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $type = strtoupper((string) $request->getQueryParam('type'));
        $type = in_array($type, ['TV', 'HV'], true) ? $type : '';
        $daily = $type !== '' && (string) $request->getQueryParam('from') === '' && (string) $request->getQueryParam('to') === '';
        $from = P::date($request->getQueryParam('from'), $daily ? $today : date('Y-m-d', strtotime($today . ' -7 days')));
        $to = P::date($request->getQueryParam('to'), $daily ? $today : date('Y-m-d', strtotime($today . ' +30 days')));

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        $by = in_array($request->getQueryParam('by'), ['checkOut', 'createdAt'], true) ? $request->getQueryParam('by') : ($daily ? 'createdAt' : 'checkIn');
        $status = (string) $request->getQueryParam('status');
        $hotelId = (string) $request->getQueryParam('hotel');
        $where = [];

        if ($by === 'createdAt') {
            $utc = new \DateTimeZone('UTC');
            $kar = new \DateTimeZone('Asia/Karachi');
            $where['createdAt>='] = (new \DateTime($from . ' 00:00:00', $kar))->setTimezone($utc)->format('Y-m-d H:i:s');
            $where['createdAt<'] = (new \DateTime($to . ' 00:00:00', $kar))->modify('+1 day')->setTimezone($utc)->format('Y-m-d H:i:s');
        } else {
            $where[$by . '>='] = $from;
            $where[$by . '<='] = $to;
        }

        if (in_array($status, ['Pending', 'Confirmed', 'Checked In', 'Checked Out', 'Cancelled'], true)) {
            $where['bookingStatus'] = $status;
        }

        if ($hotelId !== '') {
            $where['hotelId'] = $hotelId;
        }

        if ($type !== '') {
            $where['voucherNo*'] = $type . '-%';
        }

        $hotels = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->order('name')->find() as $h) {
            $hotels[$h->getId()] = (string) $h->get('name');
        }

        $rows = [];
        $pax = 0;
        $nights = 0;
        $live = 0;
        $total = 0.0;
        $paid = 0.0;

        foreach ($this->entityManager->getRDBRepository('CBooking')->where($where)->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CBooking'))->order($by === 'createdAt' ? 'createdAt' : $by)->order('bookingNumber')->find() as $b) {
            $rows[] = [(string) $b->get('bookingNumber'), (string) $b->get('voucherNo'), (string) $b->get('guestName'), $hotels[(string) $b->get('hotelId')] ?? (string) $b->get('hotelName'), (string) $b->get('roomNumbers'), substr((string) $b->get('checkIn'), 0, 10), substr((string) $b->get('checkOut'), 0, 10), (int) $b->get('nights'), (int) $b->get('pax'), (string) $b->get('bookingStatus'), (string) $b->get('confirmationNumber'), number_format((float) $b->get('totalAmount'), 2, '.', ''), number_format((float) $b->get('amountPaid'), 2, '.', '')];

            if ($b->get('bookingStatus') !== 'Cancelled') {
                $live++;
                $total += (float) $b->get('totalAmount');
                $paid += (float) $b->get('amountPaid');
                $pax += (int) $b->get('pax');
                $nights += (int) $b->get('nights');
            }
        }

        P::send($response, [
            'title' => ($type === 'TV' ? 'Travel voucher (TV) bookings' : ($type === 'HV' ? 'Walk-in (HV) bookings' : 'Booking & reservation report')) . ' — ' . date('d M Y', strtotime($from)) . ' to ' . date('d M Y', strtotime($to)),
            'entry' => 'bookingReport',
            'csv' => (bool) $request->getQueryParam('csv'),
            'csvName' => 'booking-report-' . $from . '-to-' . $to,
            'filters' => [
                ['by', 'By', 'select', ['checkIn' => 'Check-in date', 'checkOut' => 'Check-out date', 'createdAt' => 'Booked on'], $by],
                ['from', 'From', 'date', [], $from], ['to', 'To', 'date', [], $to],
                ['status', 'Status', 'select', ['' => 'All statuses', 'Pending' => 'Pending', 'Confirmed' => 'Confirmed', 'Checked In' => 'Checked In', 'Checked Out' => 'Checked Out', 'Cancelled' => 'Cancelled'], $status],
                ['type', 'Type', 'select', ['' => 'All bookings', 'TV' => 'Travel voucher (TV)', 'HV' => 'Walk-in (HV)'], $type],
                ['hotel', 'Hotel', 'select', ['' => 'All hotels'] + $hotels, $hotelId],
            ],
            'cards' => [[$live, 'Bookings'], [$pax, 'Guests'], [$nights, 'Room nights'], [count($rows) - $live, 'Cancelled'], [number_format($total, 2), 'Total SAR'], [number_format($paid, 2), 'Received SAR']],
            'head' => ['Booking', 'Voucher', 'Guest', 'Hotel', 'Rooms', 'Check-in', 'Check-out', 'Nights', 'Pax', 'Status', 'Confirmation', 'Total', 'Paid'],
            'rows' => $rows,
            'right' => [7, 8, 11, 12],
            'note' => 'Cancelled bookings are listed but not counted in the cards.',
        ]);
    }
}
