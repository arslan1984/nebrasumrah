<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\EntityManager;

/**
 * Daily Hotels Kurki report: ?entryPoint=kurkiReport&month=2026-10
 * Per hotel, per day of the month: how many rooms (Separate) and beds (Sharing) are still unsold. "-" = none left (full).
 * A room is taken from check-in night until the night before check-out, by any Pending / Confirmed / Checked In booking.
 */
class KurkiReport implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private RoomService $rooms) {}

    private function cityOf(string $city, string $name): string
    {
        $t = strtolower($city . ' ' . $name);

        return preg_match('/mak|mec/', $t) ? 'Makkah' : (preg_match('/madin|medin|hamouda|nebras/', $t) ? 'Madinah' : 'Other');
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CRoom', 'read')) {
            throw new Forbidden();
        }

        $month = (string) $request->getQueryParam('month');
        $month = preg_match('/^\d{4}-\d{2}$/', $month) ? $month : date('Y-m');
        $first = $month . '-01';
        $n = (int) date('t', strtotime($first));
        $dates = [];

        for ($i = 0; $i < $n; $i++) {
            $dates[] = date('Y-m-d', strtotime($first . " +$i day"));
        }

        $hotels = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->order('name')->find() as $h) {
            $hotels[$h->getId()] = ['name' => (string) $h->get('name'), 'city' => $this->cityOf((string) $h->get('city'), (string) $h->get('name')), 'sep' => [], 'shr' => []];
        }

        $roomInfo = [];

        foreach ($this->entityManager->getRDBRepository('CRoom')->find() as $r) {
            $hid = (string) $r->get('hotelId');

            if (!isset($hotels[$hid]) || in_array((string) $r->get('roomStatus'), ['Maintenance', 'Out of Order'], true)) {
                continue;
            }

            $beds = max(1, (int) $r->get('bedCapacity'));
            $roomInfo[$r->getId()] = $hid;

            if ((string) $r->get('roomType') === 'Sharing') {
                $hotels[$hid]['shr'][$r->getId()] = $beds;
            } else {
                $hotels[$hid]['sep'][$r->getId()] = 1;
            }
        }

        $taken = [];

        $bookings = $this->entityManager->getRDBRepository('CBooking')->where([
            'bookingStatus' => RoomService::ACTIVE_STATUSES,
            'checkIn<=' => end($dates),
            'checkOut>' => $first,
        ])->find();

        foreach ($bookings as $b) {
            $in = substr((string) $b->get('checkIn'), 0, 10);
            $out = substr((string) $b->get('checkOut'), 0, 10);

            foreach ($this->rooms->roomIdsOf($b) as $rid) {
                foreach ($dates as $d) {
                    if ($d >= $in && $d < $out) {
                        $taken[$rid][$d] = true;
                    }
                }
            }
        }

        /* hotel => [sep => [date => free], shr => [date => free beds]] */
        $data = [];

        foreach ($hotels as $hid => $h) {
            foreach (['sep', 'shr'] as $k) {
                foreach ($dates as $d) {
                    $free = 0;

                    foreach ($h[$k] as $rid => $units) {
                        if (empty($taken[$rid][$d])) {
                            $free += $units;
                        }
                    }

                    $data[$hid][$k][$d] = $free;
                }
            }
        }

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody(self::render($hotels, $data, $dates, $month));
    }

    /** Pure rendering: the same function draws the report for the CRM and for tests. */
    public static function render(array $hotels, array $data, array $dates, string $month): string
    {
        $e = fn($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
        $title = strtoupper(date('F-Y', strtotime($month . '-01')));
        $head = '';

        foreach ($dates as $d) {
            $head .= '<th class="d' . (in_array(date('N', strtotime($d)), ['5'], true) ? ' fr' : '') . '">' . strtoupper(date('d-M', strtotime($d))) . '</th>';
        }

        $groups = [];

        foreach ($hotels as $hid => $h) {
            if ($h['sep'] || $h['shr']) {
                $groups[$h['city']][$hid] = $h;
            }
        }

        $body = '';
        $grand = [];

        foreach (['Madinah', 'Makkah', 'Other'] as $city) {
            if (empty($groups[$city])) {
                continue;
            }

            $rows = count($groups[$city]) * 2;
            $firstRow = true;

            foreach ($groups[$city] as $hid => $h) {
                foreach (['sep' => 'Separate', 'shr' => 'Sharing (Beds)'] as $k => $label) {
                    $body .= '<tr class="' . $k . '">';

                    if ($firstRow) {
                        $body .= '<td class="city" rowspan="' . $rows . '"><span>' . $e($city) . '</span></td>';
                        $firstRow = false;
                    }

                    if ($k === 'sep') {
                        $body .= '<td class="hn" rowspan="2">' . $e($h['name']) . '</td>';
                    }

                    $body .= '<td class="rt">' . $label . '</td>';
                    $tot = 0;

                    foreach ($dates as $d) {
                        $v = (int) ($data[$hid][$k][$d] ?? 0);
                        $tot += $v;
                        $grand[$k][$d] = ($grand[$k][$d] ?? 0) + $v;
                        $body .= '<td class="v' . ($v === 0 ? ' z' : '') . '">' . ($v === 0 ? '-' : $v) . '</td>';
                    }

                    $body .= '<td class="tt">' . $tot . '</td></tr>';
                }
            }
        }

        foreach (['sep' => 'Separate', 'shr' => 'Sharing (Beds)'] as $k => $label) {
            $body .= '<tr class="gr"><td colspan="3" class="rt">All hotels — ' . $label . '</td>';
            $tot = 0;

            foreach ($dates as $d) {
                $v = (int) ($grand[$k][$d] ?? 0);
                $tot += $v;
                $body .= '<td class="v' . ($v === 0 ? ' z' : '') . '">' . ($v === 0 ? '-' : $v) . '</td>';
            }

            $body .= '<td class="tt">' . $tot . '</td></tr>';
        }

        $prev = date('Y-m', strtotime($month . '-01 -1 month'));
        $next = date('Y-m', strtotime($month . '-01 +1 month'));

        return '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><title>Daily Hotels Kurki Report</title><style>
@page{size:A4 landscape;margin:8mm}*{box-sizing:border-box}
body{font-family:Segoe UI,Arial,sans-serif;margin:0;background:#eef1f6;color:#111}
.bar{padding:10px 16px;display:flex;gap:10px;align-items:center;background:#fff;border-bottom:1px solid #ccd}.bar a,.bar button{padding:6px 12px;border:1px solid #2f5597;border-radius:6px;color:#2f5597;text-decoration:none;background:#fff;font-size:13px;cursor:pointer}
.bar input{padding:5px;border:1px solid #aab;border-radius:6px}
.sheet{padding:14px;overflow:auto}
table{border-collapse:collapse;width:100%;background:#fff;border:2px solid #000;font-size:12px}
th,td{border:1px solid #000;text-align:center;padding:5px 2px}
.t1{background:#2f5597;color:#fff;font-size:26px;font-weight:800;padding:8px}
.h2{background:#b4c7e7;font-weight:800;font-size:14px}.hh{background:#d6dce5;font-weight:800}
th.d{font-size:10px;font-weight:700;background:#fff;min-width:34px}th.fr{background:#fff3cd}
td.city{background:#2f5597;color:#fff;width:22px;padding:0}td.city span{writing-mode:vertical-rl;transform:rotate(180deg);font-weight:700;letter-spacing:.05em}
td.hn{font-weight:700;width:110px}td.rt{font-size:11px;width:92px}
tr.sep td.v,tr.sep td.rt{background:#fff}tr.shr td.v,tr.shr td.rt{background:#d9e1f2}
td.v{font-weight:600}td.v.z{color:#888}td.tt{font-weight:800;width:44px;background:#f2f2f2}
tr.gr td{background:#fce4d6;font-weight:800}tr.gr td.z{color:#888}
@media print{.bar{display:none}body{background:#fff}.sheet{padding:0}}
</style></head><body><div class="bar"><a href="?entryPoint=kurkiReport&month=' . $prev . '">‹ ' . $prev . '</a><form method="get" style="display:flex;gap:6px;margin:0"><input type="hidden" name="entryPoint" value="kurkiReport"><input type="month" name="month" value="' . $e($month) . '"><button>Show</button></form><a href="?entryPoint=kurkiReport&month=' . $next . '">' . $next . ' ›</a><button onclick="window.print()">Print / PDF</button><span style="color:#667;font-size:12px">Numbers = rooms / beds still unsold. “-” = full.</span></div>
<div class="sheet"><table><tr><th colspan="' . (4 + count($dates)) . '" class="t1">Daily Hotels Kurki Report</th></tr>
<tr><th colspan="2" class="h2">Hotel Name</th><th class="h2">Room Type</th><th colspan="' . count($dates) . '" class="h2">Date-wise Hotels Kurki Pending Status (' . $e(date('F-Y', strtotime($month . '-01'))) . ')</th><th class="h2">TOTAL</th></tr>
<tr><th colspan="3" class="hh"></th>' . $head . '<th class="hh"></th></tr>' . $body . '</table></div></body></html>';
    }
}
