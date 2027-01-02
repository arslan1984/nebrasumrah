<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Exceptions\NotFound;
use Espo\Entities\User;
use Espo\ORM\EntityManager;
use Espo\Custom\Classes\HotelKurki\Office\Brand;
use Espo\Custom\Classes\HotelKurki\UvLink;
use Espo\Core\Utils\Config;

/**
 * Printable Travel Voucher.
 *   ?entryPoint=hotelVoucherPrint&id=<voucher id>               voucher for the guests / agent (no prices)
 *   ?entryPoint=hotelVoucherPrint&id=<voucher id>&rates=1       same with rates and account summary
 */
class HotelVoucherPrint implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private User $user, private Config $config) {}

    /* HKUV474: the public (no login) page of an approved booking shows passports as their last 4 digits only */
    private bool $hkPub = false;

    private function pp($v): string
    {
        $s = (string) $v;

        if (!$this->hkPub || $s === '') {
            return $s;
        }

        $c = preg_replace('/\s+/', '', $s);

        return strlen($c) > 4 ? '•••• ' . substr($c, -4) : $c;
    }

    /** HKUV474: called by the publicUv entry point after it has checked the key; read only */
    public function publicPage($voucher, string $uvNo, string $qrUrl): string
    {
        $this->hkPub = true;
        $stays = $this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $voucher->getId()])->order('checkIn')->find();

        return $this->render($voucher, iterator_to_array($stays), false, $uvNo, $qrUrl);
    }

    /** Portal agents: the voucher must belong to one of their company accounts (portal ACL does not cover this entity). */
    private function portalOwns($voucher): bool
    {
        $ids = [];
        $a = $this->user->get('accountId');
        if ($a) { $ids[] = $a; }
        foreach ($this->entityManager->getRDBRepository('User')->getRelation($this->user, 'accounts')->find() as $acc) { $ids[] = $acc->getId(); }
        $cid = $this->user->get('contactId');
        if ($cid && ($c = $this->entityManager->getEntityById('Contact', $cid)) && $c->get('accountId')) { $ids[] = $c->get('accountId'); }

        return $voucher->get('accountId') && in_array($voucher->get('accountId'), $ids, true);
    }

    /** Contact details and wording of the voucher: data/hotel-kurki-voucher.json (all keys optional). */
    private function settings(): array
    {
        $defaults = [
            'supportPhone' => '', 'supportMakkah' => '', 'supportMadinah' => '', 'supportTransport' => '', 'email' => '', 'website' => '', 'office' => '',
            'checkInTime' => '3:00 PM', 'checkOutTime' => '12:00 PM',
            'blessing' => 'May Allah accept your Umrah and make this journey easy for you.',
            'closing' => 'Safe Travels and a Blessed Umrah',
        ];
        $file = dirname(__DIR__, 4) . '/data/hotel-kurki-voucher.json';
        $data = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;

        return is_array($data) ? array_merge($defaults, $data) : $defaults;
    }

    public function run(Request $request, Response $response): void
    {
        $id = (string) $request->getQueryParam('id');
        $uvNo = ''; $qrUrl = ''; /* HKUV473: ?bk=<booking id>&uv=1 prints the voucher of that booking in the same format, headed UV # and the booking number */
        $bkc = preg_replace('/[^A-Za-z0-9]/', '', (string) $request->getQueryParam('bk'));

        if ($id === '' && $bkc !== '') {
            $vv = $this->entityManager->getRDBRepository('CHotelVoucher')->where(['description*' => '%[PKG-BK:' . $bkc . ']%'])->findOne();

            if (!$vv) {
                throw new NotFound();
            }

            $id = (string) $vv->getId();

            if ($request->getQueryParam('uv') === '1' && ($bkE = $this->entityManager->getEntityById('CPackageBooking', $bkc))) {
                $uvNo = (string) $bkE->get('name');
                $qrUrl = UvLink::url($this->config, (string) $request->getHeader('Host'), $bkc); /* HKUV474: the QR opens the no-login page */
            }
        }

        if ($id === '') {
            throw new BadRequest();
        }

        $voucher = $this->entityManager->getEntityById('CHotelVoucher', $id);
        $hkB = $voucher ? Brand::of($this->entityManager, $voucher) : null;

        /* a Skypass voucher always carries the Skypass logo, even when an admin made it: the agent name decides */
        if ($voucher && !$hkB && strpos(strtoupper(preg_replace('/\s+/', '', (string) $voucher->get('agentName'))), 'SKYPASS') !== false) {
            $hkB = ['logo' => 'client/custom/res/offices/skypass-logo.png', 'name' => 'SKYPASS TRAVEL & TOUR'];
        }

        if (!$voucher) {
            throw new NotFound();
        }

        if ($this->user->isPortal()) {
            if (!$this->portalOwns($voucher) || $request->getQueryParam('rates') === '1') {
                throw new Forbidden();
            }
        } elseif (!$this->acl->checkEntityRead($voucher)) {
            throw new Forbidden();
        }

        $stays = $this->entityManager->getRDBRepository('CVoucherStay')
            ->where(['voucherId' => $id])->order('checkIn')->find();

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($this->render($voucher, iterator_to_array($stays), $request->getQueryParam('rates') === '1' && !$this->user->isPortal(), $uvNo, $qrUrl));
    }

    private function e($v): string
    {
        return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
    }

    private function d($v): string
    {
        return $v ? date('d-m-y', strtotime((string) $v)) : '';
    }

    private function money($v, $currency): string
    {
        return $this->e(number_format((float) $v, 0) . ' ' . $currency);
    }

    private function render($v, array $stays, bool $rates, string $uvNo = '', string $qrUrl = ''): string
    {
        /* office logo: the creator's office, or (for a Skypass agent) the agent name decides */
        $hkB = Brand::of($this->entityManager, $v);

        if (!$hkB && strpos(strtoupper(preg_replace('/\s+/', '', (string) $v->get('agentName'))), 'SKYPASS') !== false) {
            $hkB = ['logo' => 'client/custom/res/offices/skypass-logo.png', 'name' => 'SKYPASS TRAVEL & TOUR'];
        }

        $e = fn($x) => $this->e($x);
        $cfg = $this->settings();
        $status = (string) $v->get('status');
        $cancelled = $status === 'Cancelled';

        $mutamers = json_decode((string) $v->get('mutamers'), true);
        $mutamers = is_array($mutamers) ? array_values($mutamers) : [];
        $lead = $mutamers[0] ?? [];

        $cities = [];
        foreach ($stays as $s) {
            $c = (string) $s->get('city');
            if ($c !== '' && $c !== 'Self' && !in_array($c, $cities, true)) {
                $cities[] = $c;
            }
        }
        $subtitle = $cities ? strtoupper(implode(' & ', $cities)) : '';
        $package = trim((string) $v->get('packageName'));
        $nights = (int) $v->get('totalNights');
        $pax = (int) $v->get('pax');
        $paxText = trim(((int) $v->get('adults') ? (int) $v->get('adults') . ' Adult' . ((int) $v->get('adults') > 1 ? 's' : '') : '')
            . ((int) $v->get('children') ? ', ' . (int) $v->get('children') . ' Child' : '')
            . ((int) $v->get('infants') ? ', ' . (int) $v->get('infants') . ' Infant' : ''), ', ');

        /* hotel cards */
        $cards = '';
        $hrows = '';
        $cityCount = [];
        $cityNights = [];
        $cityStays = [];
        $plan = [];
        foreach ($stays as $s) {
            $c = (string) $s->get('city') ?: 'Hotel';
            $cityCount[$c] = ($cityCount[$c] ?? 0) + 1;
            $cityNights[$c] = ($cityNights[$c] ?? 0) + (int) $s->get('nights');
        }
        foreach ($stays as $s) {
            $city = (string) $s->get('city');
            $kind = $city === 'Madinah' ? 'madinah' : ($city === 'Makkah' ? 'makkah' : 'self');
            $title = $city === 'Self' ? 'OWN ARRANGED HOTEL' : strtoupper($city ?: 'Hotel') . ' HOTEL';
            $cityStays[$city ?: 'Hotel'] = ($cityStays[$city ?: 'Hotel'] ?? 0) + 1;
            if (($cityCount[$city ?: 'Hotel'] ?? 1) > 1) {
                $title .= ' — STAY ' . $cityStays[$city ?: 'Hotel'] . ' OF ' . $cityCount[$city ?: 'Hotel'];
            }
            $plan[] = '<span class="pl ' . ($city === 'Madinah' ? 'md' : ($city === 'Makkah' ? 'mk' : 'sf')) . '"><b>' . $e(strtoupper($city === 'Self' ? 'Own hotel' : ($city ?: 'Hotel'))) . '</b> '
                . ($s->get('checkIn') ? date('d M', strtotime((string) $s->get('checkIn'))) : '') . ' – ' . ($s->get('checkOut') ? date('d M', strtotime((string) $s->get('checkOut'))) : '')
                . ' · ' . (int) $s->get('nights') . 'N</span>';
            $address = '';

            if ($s->get('hotelId')) {
                $h = $this->entityManager->getEntityById('CHotel', (string) $s->get('hotelId'));
                $address = $h ? trim((string) $h->get('adress')) : '';
            }

            $in = $s->get('checkIn') ? strtotime((string) $s->get('checkIn')) : null;
            $out = $s->get('checkOut') ? strtotime((string) $s->get('checkOut')) : null;
            $day = fn($t) => $t ? ' <em>(' . date('D', $t) . ')</em>' : '';
            $room = trim((string) $s->get('roomType') . ((int) $s->get('rooms') > 1 ? ' × ' . (int) $s->get('rooms') . ' rooms' : ''));
            $meal = ['RO' => 'Room Only', 'BB' => 'Breakfast', 'HB' => 'Half Board', 'FB' => 'Full Board'][(string) $s->get('meal')] ?? (string) $s->get('meal');

            $line = fn($k, $val) => $val === '' ? '' : '<div class="ln"><span>' . $k . '</span><b>' . $val . '</b></div>';

            $nN = (int) $s->get('nights');
            $hrows .= '<tr><td><b>' . $e($city === 'Self' ? 'Own hotel' : ($city ?: 'Hotel')) . '</b></td><td>' . $e($s->get('name')) . '</td><td>'
                . ($in ? date('l', $in) . '<br>' . date('d F Y', $in) : '') . '</td><td>' . ($out ? date('l', $out) . '<br>' . date('d F Y', $out) : '') . '</td><td>'
                . $e($room) . ($meal !== '' ? '<br><span class="lb">' . $e($meal) . '</span>' : '') . '</td><td class="mo">' . $e($s->get('confirmationNo')) . '</td><td class="c"><span class="nt">' . $nN . '</span></td></tr>'; /* HKTV373 */
            $cards .= '<div class="hc ' . $kind . '"><div class="hh">' . $e($title) . '</div><div class="hb"><div class="hn">' . $e($s->get('name')) . '</div>'
                . ($address !== '' ? '<div class="ha">' . nl2br($e($address)) . '</div>' : '<div class="ha">&nbsp;</div>')
                . $line('Check-in Date', $in ? date('d M Y', $in) . $day($in) : '')
                . $line('Check-out Date', $out ? date('d M Y', $out) . $day($out) : '')
                . $line('No. of Nights', (int) $s->get('nights') . ' Night' . ((int) $s->get('nights') === 1 ? '' : 's'))
                . $line('Room Type', $e($room))
                . $line('View / Meal', $e(trim((string) $s->get('view') . ' · ' . $meal, ' ·')))
                . $line('Occupancy', $e($paxText))
                . $line('Confirmation No', $e($s->get('confirmationNo')))
                . ($s->get('roomNumbers') ? $line('Room No', $e($s->get('roomNumbers'))) : '')
                . (!$rates ? '' : $line('Amount', $this->money($s->get('amountSelling'), $s->get('amountSellingCurrency'))))
                . '</div></div>';
        }

        /* mutamers (passport list) */
        $guests = '';
        if ($mutamers) {
            $guests = '<div class="sec"><div class="st">1 · Guests</div><table class="t"><colgroup><col style="width:5%"><col style="width:18%"><col style="width:33%"><col style="width:12%"><col style="width:10%"><col style="width:8%"><col style="width:14%"></colgroup><tr><th>#</th><th>Passport</th><th>Guest name</th><th>Gender</th><th>Type</th><th>Bed</th><th>Group no</th></tr>';

            foreach ($mutamers as $i => $m) {
                $guests .= '<tr><td class="c">' . ($i + 1) . '</td><td>' . $e($this->pp($m['passport'] ?? '')) . '</td><td><b>' . $e($m['name'] ?? '') . '</b>' . (!empty($m['head']) ? ' <small>(Head)</small>' : '') . '</td><td>'
                    . $e($m['gender'] ?? '') . '</td><td>' . $e($m['paxType'] ?? '') . '</td><td>' . $e($m['bed'] ?? '') . '</td><td>' . $e($m['groupNo'] ?? '') . '</td></tr>';
            }

            $guests .= '</table></div>';
        }

        /* transport */
        $transport = '';
        $hasTransport = false;
        $services = $this->entityManager->getRDBRepository('CTransport')
            ->where(['voucherId' => $v->getId(), 'status!=' => 'Cancelled'])->order('travelDate')->find();

        $svcTypes = [];
        foreach ($services as $t) {
            $svcTypes[(string) $t->get('serviceType')] = true;
            $hasTransport = true;
            $transport .= '<tr><td>' . ($t->get('travelDate') ? date('l | d F Y', strtotime((string) $t->get('travelDate'))) : '') . '</td><td><b>' . $e($t->get('vehicleType')) . '</b></td><td>'
                . $e($t->get('serviceType')) . '</td><td>' . $e($t->get('route') ?: trim($t->get('pickupLocation') . ($t->get('dropoffLocation') ? ' → ' . $t->get('dropoffLocation') : ''))) . '</td><td>'
                . $e($t->get('supplierName') ?: ($uvNo !== '' ? 'NEBRAS AL FAWZ' : '')) . '</td></tr>'; /* HKUT478 */
        }

        if ($transport !== '') {
            $transport = '<div class="sec"><div class="st">4 · Transport</div><table class="t"><colgroup><col style="width:30%"><col style="width:8%"><col style="width:22%"><col style="width:24%"><col style="width:16%"></colgroup><tr><th>Date</th><th>Type</th><th>Service</th><th>Route</th><th>Transporter</th></tr>' . $transport . '</table></div>';
        }

        /* flight text scanned from the portal: "Flight: SV723 | Sector: ISB - JED | Departure: 21-Nov - 10:30 | Arrival: ..." */
        $flightPart = function (string $text, string $label): string {
            return preg_match('/' . $label . '\s*:\s*([^|]+)/i', $text, $m) ? trim($m[1]) : '';
        };
        $fmt = fn($d) => $d ? date('l | d F Y · H:i', strtotime((string) $d . ' UTC') + 0) : ''; /* HKTV373 */
        $flightRow = function (string $title, $flight, $sector, $dep, $arr, $depAt, $arrAt, $no = '') use ($e, $flightPart, $fmt): string {
            $f = (string) $flight;
            $structured = stripos($f, 'Flight:') !== false || stripos($f, 'Sector:') !== false;

            return '<tr><td><b>' . $title . '</b></td><td>' . $e((function ($fl, $no) { $fl = trim($fl); $no = trim($no); return ($no !== '' && $fl !== '' && stripos($no, $fl) === 0) ? $no : trim($fl . ' ' . $no); })($structured ? $flightPart($f, 'Flight') : $f, (string) $no)) . '</td><td>'
                . $e($structured ? $flightPart($f, 'Sector') : $sector) . '</td><td>' . $e($depAt ? $fmt($depAt) : ($structured ? $flightPart($f, 'Departure') : $dep)) . '</td><td>'
                . $e($arrAt ? $fmt($arrAt) : ($structured ? $flightPart($f, 'Arrival') : $arr)) . '</td></tr>';
        };

        $flights = '';
        if ($v->get('departureFlight') || $v->get('departureSector') || $v->get('returnFlight') || $v->get('returnSector') || $v->get('departureFlightNo') || $v->get('returnFlightNo') || $v->get('depDepartureAt') || $v->get('retDepartureAt')) {
            /* HKP20 - a sector like ISB-JED-ISB: the middle airport ends the going sector (ISB - JED) and starts the return sector (JED - ISB) */
            $one = function ($s) { $s = strtoupper(trim((string) $s)); return preg_match('/^[A-Z]{3}$/', $s) ? $s : null; };
            $pair = function ($s) { return preg_match('/^([A-Z]{3})\s*-\s*([A-Z]{3})$/', strtoupper(trim((string) $s)), $m) ? [$m[1], $m[2]] : null; };
            $secDep = (string) $v->get('departureSector');
            $secRet = (string) $v->get('returnSector');
            if (preg_match('/^([A-Z]{3})\s*-\s*([A-Z]{3})\s*-\s*([A-Z]{3})$/', strtoupper(trim((string) $v->get('sector'))), $m3)) {
                if ($secDep === '' || $one($secDep)) { $secDep = $m3[1] . ' - ' . $m3[2]; }
                if ($secRet === '' || $one($secRet)) { $secRet = $m3[2] . ' - ' . $m3[3]; }
            } else {
                $pd = $pair($secDep);
                $pr = $pair($secRet);
                if ($one($secDep) && $pr && $pr[1] === $one($secDep)) { $secDep = $one($secDep) . ' - ' . $pr[0]; }
                if ($one($secRet) && $pd && $pd[0] === $one($secRet)) { $secRet = $pd[1] . ' - ' . $one($secRet); }
            }
            $flights = '<div class="sec"><div class="st">2 · Flights</div><table class="t"><colgroup><col style="width:17%"><col style="width:9%"><col style="width:13%"><col style="width:30.5%"><col style="width:30.5%"></colgroup><tr><th>Direction</th><th>Flight</th><th>Sector</th><th>Departure</th><th>Arrival</th></tr>'
                . $flightRow('Pakistan to KSA', $v->get('departureFlight'), $secDep, $v->get('departureDate'), $v->get('departureArrival'), $v->get('depDepartureAt'), $v->get('depArrivalAt'), $v->get('departureFlightNo'))
                . $flightRow('KSA to Pakistan', $v->get('returnFlight'), $secRet, $v->get('returnDeparture'), $v->get('returnArrival'), $v->get('retDepartureAt'), $v->get('retArrivalAt'), $v->get('returnFlightNo')) . '</table></div>';
        }

        $acc = '';
        if ($rates) {
            $c = $v->get('totalSellingCurrency');
            $acc = '<div class="sec"><div class="st">ACCOUNT</div><table class="t"><tr><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th></tr><tr><td>'
                . $this->money($v->get('totalSelling'), $c) . '</td><td>' . $this->money($v->get('amountPaid'), $c) . '</td><td>'
                . $this->money($v->get('balance'), $c) . '</td><td>' . $e($v->get('paymentStatus')) . '</td></tr></table></div>';
        }

        /* included services */
        $inc = [];
        if ($stays) {
            $inc[] = 'Hotel Accommodation' . ($cities ? ' (' . implode(' & ', $cities) . ')' : '');
        }
        $meals = [];
        foreach ($stays as $s) {
            $m = (string) $s->get('meal');
            if ($m === 'BB') { $meals['Daily Breakfast'] = 1; }
            if ($m === 'HB') { $meals['Half Board Meals'] = 1; }
            if ($m === 'FB') { $meals['Full Board Meals'] = 1; }
        }
        foreach (array_keys($meals) as $m) { $inc[] = $m; }
        if ($hasTransport) { $inc[] = 'Transport Services'; }
        $ziarat = $svcTypes;
        if ($v->get('ziaratMakkah') || isset($ziarat['Ziarat Makkah'])) { $inc[] = 'Ziarat Makkah'; }
        if ($v->get('ziaratMadinah') || isset($ziarat['Ziarat Madinah'])) { $inc[] = 'Ziarat Madinah'; }
        $inc[] = '24/7 Travel Support';
        $incHtml = '';
        $pn = fn ($label, $num) => '<span class="sl">' . $label . '</span> <span class="sn">' . $e($num) . '</span>';
        $tNo = trim((string) $cfg['supportTransport']);
        foreach ($inc as $i) { $incHtml .= '<li>' . $e($i) . ($i === '24/7 Travel Support' && $tNo !== '' ? ' &mdash; ' . $pn('TRANSPORT', $tNo) : '') . '</li>'; }

        $notes = [
            'Please carry this voucher with you during your travel.',
            'Check-in time is ' . $cfg['checkInTime'] . ' and check-out time is ' . $cfg['checkOutTime'] . ', Saudi Arabia time (unless otherwise advised).',
            'Guest must present valid passport at check-in.',
            'Any changes are subject to hotel policy and availability.',
            'For assistance, contact our support team.',
        ];
        if (!empty($cfg['notes']) && is_array($cfg['notes'])) {
            $notes = $cfg['notes'];
        }
        $noteHtml = '';
        $mkNo = trim((string) $cfg['supportMakkah']);
        $mdNo = trim((string) $cfg['supportMadinah']);
        $gNo = trim((string) $cfg['supportPhone']);
        foreach ($notes as $n) {
            $x = '';

            if (stripos((string) $n, 'contact our support team') !== false) {
                $parts = [];
                if ($mkNo !== '') { $parts[] = $pn('MAKKAH', $mkNo); }
                if ($mdNo !== '') { $parts[] = $pn('MADINAH', $mdNo); }
                if (!$parts && $gNo !== '') { $parts[] = $pn('', $gNo); }
                $x = $parts ? ' ' . implode(' &nbsp;', $parts) : '';
            }

            $noteHtml .= '<li>' . rtrim($e($n), '.') . ($x !== '' ? ':' . $x : '.') . '</li>';
        }

        $mail = trim((string) $cfg['email']);
        $site = trim((string) $cfg['website']);
        if ($mail !== '' || $site !== '') {
            $noteHtml .= '<li>' . ($mail !== '' ? 'Email: <span class="sn">' . $e($mail) . '</span>' : '') . ($mail !== '' && $site !== '' ? ' &nbsp;' : '') . ($site !== '' ? '<span class="sn">' . $e($site) . '</span>' : '') . '</li>';
        }

        $contact = '';
        $sup = '';

        foreach ([['', $cfg['supportPhone']], ['MAKKAH', $cfg['supportMakkah']], ['MADINAH', $cfg['supportMadinah']], ['TRANSPORT', $cfg['supportTransport']]] as [$sl, $sn]) {
            if (trim((string) $sn) !== '') {
                $sup .= '<b class="sp">' . ($sl !== '' ? '<i>' . $sl . '</i>' : '') . $e($sn) . '</b>';
            }
        }

        if ($sup !== '') {
            $contact .= '<div><small>TRAVEL SUPPORT &middot; 24/7</small>' . $sup . '</div>';
        }

        foreach ([['EMAIL', $cfg['email'], $cfg['website']], ['OUR OFFICE', $cfg['office'], '']] as [$k, $a, $b]) {
            if (trim((string) $a) !== '' || trim((string) $b) !== '') {
                $contact .= '<div><small>' . $k . '</small><b>' . $e($a) . '</b><span>' . $e($b) . '</span></div>';
            }
        }
        /* the numbers now sit inside Included Services and Important Notes, so the separate strip is not printed */
        $contact = '';

        /* QR code: voucher summary as plain text (works offline, no login needed) */
        $qr = 'NEBRAS VOUCHER ' . $v->get('name') . ($v->get('manualNo') ? ' (Ref ' . $v->get('manualNo') . ')' : '')
            . "\nGuest: " . ($v->get('familyHead') ?: ($lead['name'] ?? '')) . ' | PAX ' . $pax
            . ($v->get('agentName') ? "\nAgent: " . $v->get('agentName') : '');
        foreach ($stays as $s) {
            $qr .= "\n" . ($s->get('city') ?: 'Hotel') . ': ' . $s->get('name') . ' ' . $this->d($s->get('checkIn')) . ' to '
                . $this->d($s->get('checkOut')) . ' (' . (int) $s->get('nights') . 'N)' . ($s->get('confirmationNo') ? ' Conf ' . $s->get('confirmationNo') : '');
        }
        $qr = trim(preg_replace('/[^\x20-\x7E\n]/', '', str_replace(['→', '–', '—'], ['to', '-', '-'], $qr)));
        $qr = substr($qr, 0, 330);
        if ($qrUrl !== '') { $qr = $qrUrl; } /* HKUV473: the QR of a UV opens the booking in the CRM */
        $qrLib = (string) @file_get_contents(__DIR__ . '/../Classes/HotelKurki/qrcode.js');
        $qrScript = $qrLib === '' ? '' : '<script>' . $qrLib . '</script><script>(function(){var t=' . json_encode($qr) . ',el=document.getElementById("hkqr");'
            . 'if(!el||!window.HKQR)return;var q=null,n;for(n=2;n<=20;n++){try{q=new HKQR(n,0);q.addData(t);q.make();break;}catch(e){q=null;}}'
            . 'if(!q)return;var c=q.getModuleCount(),d="",r,k;for(r=0;r<c;r++){for(k=0;k<c;k++){if(q.isDark(r,k)){d+="M"+(k+2)+" "+(r+2)+"h1v1h-1z";}}}'
            . 'el.innerHTML=\'<svg viewBox="0 0 \'+(c+4)+\' \'+(c+4)+\'" shape-rendering="crispEdges" width="100%" height="100%"><path d="\'+d+\'" fill="#0a2c55"/></svg>\';})();</script>';

        $special = $v->get('specialInstructions') ? '<div class="sec"><div class="st">SPECIAL INSTRUCTIONS</div><div class="sp">' . nl2br($e($v->get('specialInstructions'))) . '</div></div>' : '';

        $info = fn($k, $val) => trim((string) $val) === '' ? '' : '<div class="ln"><span>' . $k . '</span><b>' . $val . '</b></div>';

        $css = <<<'CSS'
*{box-sizing:border-box}
body{font:11px/1.3 Arial,Helvetica,sans-serif;color:#0b2a5b;margin:0;background:#e9eef6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;margin:12px auto;background:#fff;position:relative;overflow:hidden;border:2px solid #d9b25f}
.pg{display:flex;flex-direction:column;min-height:297mm}
.top{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#fff;padding:3mm 6mm;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;border-bottom:3px solid #d9b25f}
.ag{display:flex;align-items:center;gap:8px}.ag img{height:11mm;max-width:36mm;object-fit:contain;background:#fff;border-radius:5px;padding:2px 5px}.ag b{font-size:13px;font-weight:600}.ag small{display:block;font-size:9px;color:#f3d98b}
.nb{background:#fff;border-radius:6px;padding:3px 10px;text-align:center;color:#0b2a5b}.nb img{display:block;margin:0 auto;max-height:11mm;max-width:40mm}.nb .logo{font-size:17px;font-weight:700;letter-spacing:2px}
.vn{display:flex;gap:8px;align-items:center;justify-content:flex-end;text-align:right}.vn small{display:block;font-size:9px;letter-spacing:1px;color:#f3d98b}.vn b{display:block;font-size:17px;font-family:Consolas,monospace}.vn span{font-size:10px}
.qr{background:#fff;padding:3px;border-radius:5px;width:17mm;height:17mm}.qr #hkqr{width:100%;height:100%}
.body{padding:0 4mm 2mm}
.tl{display:flex;justify-content:space-between;align-items:center;margin:2.5mm 0 0}.tl b{font-size:13px;font-weight:600}
.pill{display:inline-block;padding:1px 10px;border-radius:99px;font-size:11px;font-weight:700;color:#fff}.pill.Approved{background:#1b7a3a}.pill.Pending{background:#16438c}.pill.Draft{background:#c47a1a}.pill.Cancelled{background:#c62828}
.dnote{background:#fbf3e2;border:1px solid #d9b25f;border-radius:6px;padding:4px 10px;margin-top:5px;font-size:10.5px;color:#8a4f0c}
.sec{margin-top:6px}.st{background:linear-gradient(135deg,#b88a2f,#f3d98b 55%,#d9b25f);color:#0b2a5b;font-weight:600;font-size:11px;padding:4px 10px;letter-spacing:.6px;text-transform:uppercase}
.lead{display:flex;justify-content:space-between;gap:8px;border:1px solid #efe6d2;border-top:0;padding:4px 8px}.lead span span{font-size:9.5px;letter-spacing:.6px;color:#7b86a0;text-transform:uppercase;margin-right:4px}
.t{width:100%;border-collapse:collapse;table-layout:fixed}.t th{background:#0b2a5b;color:#f3d98b;text-align:left;font-weight:500;font-size:10px;padding:4px 6px;text-transform:uppercase;vertical-align:middle}.t td{padding:4px 6px;border-bottom:1px solid #efe6d2;vertical-align:middle;overflow-wrap:anywhere}.t .c,.t th.c{text-align:center}.t .mo{font-family:Consolas,monospace}
.lb{font-size:9.5px;color:#7b86a0;text-transform:uppercase;letter-spacing:.4px}
.nt{display:inline-block;min-width:44px;text-align:center;background:#d9b25f;color:#0b2a5b;font-weight:700;border-radius:10px;padding:2px 8px;border:1px solid #b88a2f}
.hnote{padding:3px 6px 0;color:#7b86a0;font-size:10px}
.sp{padding:6px 10px;background:#fffaf0;border:1px solid #efdcae;border-radius:6px}
.two{display:grid;grid-template-columns:1.4fr 1fr;border:1px solid #efe6d2;border-top:0}.two .n{padding:6px 10px;font-size:10.5px}.two .n ul{margin:0;padding-left:14px}.two .n li{margin-bottom:2px}.two .n h5{margin:4px 0 2px;font-size:10px;letter-spacing:.6px;color:#7b86a0;text-transform:uppercase;font-weight:600}.two .n .inc{list-style:none;padding:0}.two .n .inc li:before{content:"✓ ";color:#1b7a3a;font-weight:700}
.two .h{padding:6px 10px;background:#fbf3e2;border-left:1px solid #efe6d2;font-size:10.5px}.two .h b{font-weight:600}.two .h div{margin-top:2px}
.foot{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#f3d98b;display:flex;justify-content:space-between;align-items:center;padding:2.2mm 6mm;font-size:10px;margin-top:auto}
.wm{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:5}.wm span{transform:rotate(-30deg);font:800 64px Arial,sans-serif;letter-spacing:5px;border:7px solid;padding:4px 24px;border-radius:14px;opacity:.16;white-space:nowrap}
.bar{position:fixed;top:0;left:0;right:0;padding:8px;background:#0b2a5b;text-align:center;z-index:9}.bar button{background:#d9b25f;border:0;border-radius:20px;padding:7px 22px;font-weight:700;cursor:pointer}
@page{size:A4;margin:0}
@media print{.bar,.bar-gap{display:none}html,body{background:#fff;height:296mm;overflow:hidden}.page{margin:0;width:210mm;height:296mm;min-height:0;overflow:hidden;page-break-after:avoid;page-break-inside:avoid}}
.pg{transform-origin:0 0}
CSS;

        $wmCol = ['Draft' => '#c47a1a', 'Pending' => '#16438c', 'Approved' => '#1b7a3a', 'Cancelled' => '#c62828'][$status] ?? '';
        $wm = $wmCol !== '' ? '<div class="wm"><span style="color:' . $wmCol . ';border-color:' . $wmCol . '">' . $e(strtoupper($status)) . '</span></div>' : '';

        $agentName = $e(preg_replace('/\bSKY\s+PASS\b/i', 'SKYPASS', (string) ($v->get('agentName') ?: 'Travel Voucher')));
        $gname = $v->get('customName') ?: $v->get('familyHead') ?: ($lead['name'] ?? '');
        $gpass = $this->pp($v->get('passportNo') ?: ($lead['passport'] ?? ''));

        $hotels = '<div class="sec"><div class="st">3 · Hotels</div>' . ($hrows !== '' ? '<table class="t"><colgroup><col style="width:9%"><col style="width:25%"><col style="width:17%"><col style="width:17%"><col style="width:11%"><col style="width:12%"><col style="width:9%"></colgroup><tr><th>City</th><th>Hotel</th><th>Check-in</th><th>Check-out</th><th>Room</th><th>Confirmation</th><th class="c">Nights</th></tr>' . $hrows . '</table><div class="hnote">Check-in ' . $e($cfg['checkInTime']) . ' · check-out ' . $e($cfg['checkOutTime']) . ($paxText !== '' ? ' · occupancy ' . $e($paxText) : '') . ($plan ? ' · ' . $e(implode(', ', array_map(fn($k) => ($k === 'Self' ? 'Own hotel' : $k) . ' ' . $cityNights[$k] . ' nights', array_keys($cityCount)))) : '') . '</div>' : '<div class="dnote"><b>NO HOTEL ADDED</b> — open this voucher and choose the Makkah / Madinah hotels in Accommodation Details.</div>') . '</div>';

        $helpLines = '';
        foreach ([['Makkah', $cfg['supportMakkah']], ['Madinah', $cfg['supportMadinah']], ['Transport', $cfg['supportTransport']], ['Support', $cfg['supportPhone']]] as [$hl, $hn]) {
            if (trim((string) $hn) !== '') { $helpLines .= '<div>' . $hl . ' <b>' . $e($hn) . '</b></div>'; }
        }
        $helpLines .= (trim((string) $cfg['email']) !== '' ? '<div>' . $e($cfg['email']) . '</div>' : '') . (trim((string) $cfg['website']) !== '' ? '<div><b>' . $e($cfg['website']) . '</b></div>' : '');
        $notesOnly = '';
        foreach ($notes as $n) { if (stripos((string) $n, 'contact our support team') === false) { $notesOnly .= '<li>' . $e(rtrim((string) $n, '.')) . '.</li>'; } }
        $instr = '<div class="sec"><div class="st">5 · Instructions and help</div><div class="two"><div class="n"><ul>' . $notesOnly . '</ul><h5>Included services</h5><ul class="inc">' . preg_replace('/<span class="sl">.*?<\/span> <span class="sn">.*?<\/span>/', '', $incHtml) . '</ul></div><div class="h"><b>Help line · 24/7</b>' . $helpLines . '</div></div></div>';

        $logoHtml = $hkB ? '<img src="' . $hkB['logo'] . '" alt="" onerror="this.style.display=\'none\'">' : '';
        $pkgTitle = strtoupper(preg_replace('/\s*package$/i', '', $package)) ?: 'VOUCHER';

        $mob = '';

        if ($this->hkPub) {
            $mob = '<script>' . <<<'JS'
(function(){var pg=document.querySelector('.page');if(!pg)return;function sc(){if(window.matchMedia&&window.matchMedia('print').matches)return;var w=document.documentElement.clientWidth,s=Math.min(1,(w-8)/794);pg.style.transformOrigin='0 0';pg.style.transform=s<1?'scale('+s+')':'none';pg.style.margin=s<1?'4px':'12px auto';document.body.style.height=s<1?(1123*s+64)+'px':'';document.body.style.overflowX='hidden'}window.addEventListener('resize',sc);window.addEventListener('load',sc);window.addEventListener('beforeprint',function(){pg.style.transform='none';pg.style.margin='0';document.body.style.height=''});window.addEventListener('afterprint',sc);sc()})();
JS . '</script>';
        }

        return '<!doctype html><html><head><meta charset="utf-8">' . ($this->hkPub ? '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">' : '') . '<link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><title>Voucher ' . $e($uvNo !== '' ? $uvNo : $v->get('name')) . '</title><style>' . $css . '</style></head><body>'
            . '<div class="bar"><button onclick="window.print()">Print / Save as PDF</button></div><div style="height:44px" class="bar-gap"></div>'
            . '<div class="page">' . $wm . '<div class="pg">'
            . '<div class="top"><div class="ag">' . $logoHtml . '<div><b>' . $agentName . '</b><small>Agent</small></div></div>'
            . '<div class="nb"><img src="?entryPoint=LogoImage&size=large" alt="" onerror="this.style.display=\'none\'"><span class="logo">NEBRAS</span></div>'
            . '<div class="vn"><div><small>' . ($uvNo !== '' ? 'UV #' : 'TRAVEL VOUCHER') . '</small><b>' . $e($uvNo !== '' ? $uvNo : $v->get('name')) . '</b><span>' . ($v->get('voucherDate') ? date('l | d F Y', strtotime((string) $v->get('voucherDate'))) : '') . '</span></div>'
            . ($qrScript !== '' ? '<div class="qr"><div id="hkqr"></div></div>' : '') . '</div></div>'
            . '<div class="body"><div class="tl"><b>' . $e($pkgTitle) . ' PACKAGE' . ($subtitle !== '' ? ' · ' . $e($subtitle) : '') . ($nights ? ' · ' . $nights . ' nights' : '') . ($v->get('manualNo') ? ' · Ref ' . $e($v->get('manualNo')) : '') . '</b>' . ($status !== '' ? '<span class="pill ' . $e($status) . '">' . $e(ucfirst(strtolower($status))) . '</span>' : '') . '</div>'
            . (in_array($status, ['Draft', 'Pending'], true) ? '<div class="dnote"><b>' . ($status === 'Draft' ? 'DRAFT VOUCHER' : 'PENDING APPROVAL') . '</b> — this voucher is not confirmed yet and is not posted to the accounts.</div>' : '')
            . '<div class="sec" style="margin-top:4px"><div class="lead"><span><span>Lead guest</span><b>' . $e($gname) . '</b></span><span><span>Passport</span><b>' . $e($gpass) . '</b></span><span><span>Guests</span><b>' . $e($pax ? $pax . ($paxText ? ' (' . $paxText . ')' : '') : '') . '</b></span></div></div>'
            . ($guests !== '' ? $guests : '')
            . $flights . $hotels . $transport . $acc . $special . $instr
            . '</div><div class="foot"><span>Safe travels and a blessed Umrah · LABBAIK ALLAHUMMA LABBAIK</span><span>' . $e($cfg['website']) . ' · Nebras Al Fawz (Pvt.) Ltd.</span></div>'
            . '</div></div>' . $qrScript . '<script>(function(){var H=1117;function fit(){var pg=document.querySelector(\'.pg\');if(!pg)return;var z=1,i,h;for(i=0;i<5;i++){pg.style.transform=\'none\';pg.style.width=(100/z)+\'%\';pg.style.height=\'auto\';pg.style.minHeight=\'0\';h=pg.offsetHeight;var n=Math.min(1,H/h);if(Math.abs(n-z)<0.004){z=n;break}z=n}
pg.style.width=(100/z)+\'%\';pg.style.height=(H/z)+\'px\';pg.style.transform=z<1?\'scale(\'+z+\')\':\'none\'}
window.addEventListener(\'load\',function(){fit();setTimeout(fit,400)});window.addEventListener(\'beforeprint\',fit);if(window.matchMedia){var m=window.matchMedia(\'print\');if(m.addListener)m.addListener(function(e){if(e.matches)fit()})}})();</script>' . $mob . '</body></html>';
    }
}
// HKTV373
