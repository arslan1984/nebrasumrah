<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\ORM\EntityManager;

/**
 * Check-in / Check-out report by date: ?entryPoint=checkInOut&type=in|out&from=2026-10-24&to=2026-10-24&hotel=<id>
 * Lists the bookings arriving (or leaving) in the date range, grouped by day, with a print button.
 */
class CheckInOut implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private \Espo\Entities\User $user) {}

    private static function e(mixed $v): string
    {
        return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CBooking', 'read')) {
            throw new Forbidden();
        }

        $type = $request->getQueryParam('type') === 'out' ? 'out' : 'in';
        $from = (string) $request->getQueryParam('from');
        $to = (string) $request->getQueryParam('to');
        $from = preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) ? $from : date('Y-m-d');
        $to = preg_match('/^\d{4}-\d{2}-\d{2}$/', $to) ? $to : $from;

        if ($to < $from) {
            [$from, $to] = [$to, $from];
        }

        if ((strtotime($to) - strtotime($from)) > 92 * 86400) {
            $to = date('Y-m-d', strtotime($from . ' +92 days'));
        }

        $hotelId = (string) $request->getQueryParam('hotel');
        $field = $type === 'in' ? 'checkIn' : 'checkOut';
        $where = [$field . '>=' => $from, $field . '<=' => $to, 'bookingStatus!=' => 'Cancelled'];

        if ($hotelId !== '') {
            $where['hotelId'] = $hotelId;
        }

        $hotels = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->order('name')->find() as $h) {
            $hotels[$h->getId()] = (string) $h->get('name');
        }

        $days = [];
        $pax = 0;
        $count = 0;

        foreach ($this->entityManager->getRDBRepository('CBooking')->where($where)->where(\Espo\Custom\Classes\HotelKurki\Select\ReportScope::cond($this->entityManager, $this->user, 'CBooking'))->order($field)->order('bookingNumber')->find() as $b) {
            $day = substr((string) $b->get($field), 0, 10);
            $guest = (string) $b->get('guestName');
            $days[$day][] = [
                'no' => (string) $b->get('bookingNumber'),
                'voucher' => (string) $b->get('voucherNo'),
                'guest' => $guest,
                'hotel' => $hotels[(string) $b->get('hotelId')] ?? (string) $b->get('hotelName'),
                'rooms' => (string) $b->get('roomNumbers'),
                'pax' => (int) $b->get('pax'),
                'time' => (string) ($type === 'in' ? $b->get('checkInTime') : $b->get('checkOutTime')),
                'other' => substr((string) $b->get($type === 'in' ? 'checkOut' : 'checkIn'), 0, 10),
                'nights' => (int) $b->get('nights'),
                'conf' => (string) $b->get('confirmationNumber'),
                'status' => (string) $b->get('bookingStatus'),
                'phone' => (string) $b->get('contactNumber'),
            ];
            $pax += (int) $b->get('pax');
            $count++;
        }

        $title = $type === 'in' ? 'Check-in' : 'Check-out';
        $otherLabel = $type === 'in' ? 'Check-out' : 'Check-in';
        $opts = '<option value="">All hotels</option>';

        foreach ($hotels as $id => $name) {
            $opts .= '<option value="' . self::e($id) . '"' . ($id === $hotelId ? ' selected' : '') . '>' . self::e($name) . '</option>';
        }

        $rows = '';

        foreach ($days as $day => $list) {
            $dp = array_sum(array_column($list, 'pax'));
            $rows .= '<tr class="day"><td colspan="9">' . self::e(date('l, d M Y', strtotime($day))) . ' &nbsp;·&nbsp; ' . count($list) . ' booking(s) &nbsp;·&nbsp; ' . $dp . ' guests</td></tr>';

            foreach ($list as $r) {
                $rows .= '<tr><td><b>' . self::e($r['no']) . '</b></td><td>' . self::e($r['voucher']) . '</td><td>' . self::e($r['guest']) . '<div class="s">' . self::e($r['phone']) . '</div></td><td>' . self::e($r['hotel']) . '</td><td>' . self::e($r['rooms']) . '</td><td class="n">' . $r['pax'] . '</td><td>' . self::e($r['time']) . '</td><td>' . self::e($r['other']) . ' <span class="s">(' . $r['nights'] . ' n)</span></td><td>' . self::e($r['conf']) . '</td></tr>';
            }
        }

        if ($rows === '') {
            $rows = '<tr><td colspan="9" class="empty">No ' . strtolower($title) . 's between ' . self::e($from) . ' and ' . self::e($to) . '.</td></tr>';
        }

        $self = '?entryPoint=checkInOut';
        $tabs = '<a class="tab' . ($type === 'in' ? ' on' : '') . '" href="' . $self . '&type=in&from=' . $from . '&to=' . $to . '&hotel=' . urlencode($hotelId) . '">Check-in</a><a class="tab' . ($type === 'out' ? ' on' : '') . '" href="' . $self . '&type=out&from=' . $from . '&to=' . $to . '&hotel=' . urlencode($hotelId) . '">Check-out</a>';

        $html = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . $title . ' report</title><style>
body{margin:0;font-family:"Segoe UI",Arial,sans-serif;font-size:14px;background:#eef3fa;color:#0d2748}
.wrap{max-width:1250px;margin:0 auto;padding:22px}
h1{font-size:20px;margin:0 0 14px}
.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px}
.tab{padding:8px 18px;border-radius:99px;background:#fff;color:#0d2748;text-decoration:none;font-weight:700;border:1px solid #dbe4f0}.tab.on{background:#0d2748;color:#fff}
input,select,button{font:inherit;padding:8px 10px;border:1px solid #cfd9e8;border-radius:8px;background:#fff}
button{background:#0d2748;color:#fff;font-weight:700;cursor:pointer;border:0}button.g{background:#d9b25f;color:#0d2748}
.cards{display:flex;gap:10px;margin-bottom:14px}.c{background:#fff;border-radius:14px;padding:10px 18px;border-top:4px solid #d9b25f;box-shadow:0 6px 22px rgba(8,34,68,.08)}.c b{display:block;font-size:20px}.c span{font-size:11px;font-weight:700;color:#5f7391;text-transform:uppercase;letter-spacing:.06em}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 6px 22px rgba(8,34,68,.08)}
th{background:#f4f7fc;color:#5f7391;font-size:11px;text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:10px 12px;border-bottom:2px solid #dbe4f0}
td{font-size:13px;padding:9px 12px;border-top:1px solid #edf1f7;vertical-align:top}td.n{text-align:center;font-weight:700}.s{font-size:11px;color:#5f7391}
tr.day td{background:#0d2748;color:#fff;font-weight:700;letter-spacing:.02em}.empty{text-align:center;padding:30px;color:#5f7391}
@media print{.bar,.nopr{display:none}body{background:#fff}.wrap{padding:0}}
</style></head><body><div class="wrap"><h1>' . $title . ' report &mdash; Hotel Kurki</h1>
<div class="bar nopr">' . $tabs . '<form method="get" style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input type="hidden" name="entryPoint" value="checkInOut"><input type="hidden" name="type" value="' . $type . '">
<input type="date" name="from" value="' . $from . '"><span>to</span><input type="date" name="to" value="' . $to . '"><select name="hotel">' . $opts . '</select><button>Show</button><button type="button" class="g" onclick="window.print()">Print</button></form></div>
<div class="cards"><div class="c"><b>' . $count . '</b><span>Bookings</span></div><div class="c"><b>' . $pax . '</b><span>Guests</span></div><div class="c"><b>' . self::e($from === $to ? date('d M Y', strtotime($from)) : date('d M', strtotime($from)) . ' – ' . date('d M Y', strtotime($to))) . '</b><span>Date</span></div></div>
<table><tr><th>Booking</th><th>Voucher</th><th>Guest</th><th>Hotel</th><th>Rooms</th><th>Pax</th><th>Time</th><th>' . $otherLabel . '</th><th>Confirmation</th></tr>' . $rows . '</table></div></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
