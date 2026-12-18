<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\ORM\EntityManager;

/**
 * HKP2 Pending Check-in (check-in date today or later, not yet checked in) and Check-in Missing (date passed, still not checked in).
 * ?entryPoint=stayPending&tab=pending|missing&hotel=..[&csv=1]
 */
class StayPending implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CBooking', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $tab = $request->getQueryParam('tab') === 'missing' ? 'missing' : 'pending';
        $hotelF = trim((string) $request->getQueryParam('hotel'));
        $done = ['Checked In', 'Checked Out', 'Cancelled', 'No Show', 'Voided'];
        $hotels = [];
        $rows = [];
        $pax = 0;
        $late = 0;
        $list = [];

        foreach ($this->entityManager->getRDBRepository('CBooking')->where(['bookingStatus!=' => $done, 'checkIn!=' => null])->order('checkIn')->find() as $b) {
            $d = substr((string) $b->get('checkIn'), 0, 10);

            if ($d === '' || ($tab === 'pending') !== ($d >= $today)) {
                continue;
            }

            $h = mb_strtoupper((string) $b->get('hotelName'));
            $hotels[$h] = $h;

            if ($hotelF !== '' && $hotelF !== $h) {
                continue;
            }

            $list[] = [$d, $b, $h];
        }

        ksort($hotels);

        foreach ($list as [$d, $b, $h]) {
            $days = (int) round((strtotime($today) - strtotime($d)) / 86400);
            $pax += (int) $b->get('pax');
            $late = max($late, $days);
            $r = [
                mb_strtoupper((string) $b->get('bookingNumber')), mb_strtoupper((string) $b->get('voucherNo')), mb_strtoupper((string) $b->get('guestName')),
                $h, mb_strtoupper((string) $b->get('roomNumbers')), strtoupper(date('d F Y', strtotime($d))), (string) $b->get('checkInTime'),
                mb_strtoupper((string) $b->get('bookingStatus')), (string) (int) $b->get('pax'),
            ];

            if ($tab === 'missing') {
                $r[] = (string) $days;
            }

            $rows[] = $r;
        }

        $head = ['Booking', 'Voucher', 'Guest', 'Hotel', 'Room', 'Check-in', 'Time', 'Status', 'Pax'];
        $cards = [[(string) count($rows), 'Bookings'], [(string) $pax, 'Pax']];

        if ($tab === 'missing') {
            $head[] = 'Days late';
            $cards[] = [(string) $late, 'Longest delay (days)'];
        }

        P::send($response, [
            'title' => $tab === 'missing' ? 'Check-in Missing' : 'Pending Check-in', 'entry' => 'stayPending',
            'filters' => [
                ['tab', 'View', 'select', ['pending' => 'Pending check-in', 'missing' => 'Check-in missing'], $tab],
                ['hotel', 'Hotel', 'select', ['' => 'All hotels'] + $hotels, $hotelF],
            ],
            'cards' => $cards, 'head' => $head, 'rows' => $rows, 'right' => $tab === 'missing' ? [8, 9] : [8],
            'note' => $tab === 'missing' ? 'Booked check-in date has passed and the guest is still not checked in.' : 'Check-in date is today or later and the guest is not yet checked in.',
            'csv' => (bool) $request->getQueryParam('csv'), 'csvName' => 'Check-in_' . $tab,
        ]);
    }
}
