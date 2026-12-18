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

/**
 * Printable Travel Voucher.
 *   ?entryPoint=hotelVoucherPrint&id=<voucher id>               voucher for the guests / agent (no prices)
 *   ?entryPoint=hotelVoucherPrint&id=<voucher id>&rates=1       same with rates and account summary
 */
class HotelVoucherPrint implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl, private User $user) {}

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
        $response->writeBody($this->render($voucher, iterator_to_array($stays), $request->getQueryParam('rates') === '1' && !$this->user->isPortal()));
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

    private function render($v, array $stays, bool $rates): string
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
            $guests = '<div class="sec"><div class="st">ALL GUESTS</div><table class="t"><tr><th>#</th><th>Passport No</th><th>Guest name</th><th>Gender</th><th>Type</th><th>Bed</th><th>Group No</th></tr>';

            foreach ($mutamers as $i => $m) {
                $guests .= '<tr><td class="c">' . ($i + 1) . '</td><td>' . $e($m['passport'] ?? '') . '</td><td><b>' . $e($m['name'] ?? '') . '</b>' . (!empty($m['head']) ? ' <small>(Head)</small>' : '') . '</td><td>'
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
            $transport .= '<tr><td>' . $this->d($t->get('travelDate')) . '</td><td><b>' . $e($t->get('vehicleType')) . '</b></td><td>'
                . $e($t->get('serviceType')) . '</td><td>' . $e($t->get('route') ?: trim($t->get('pickupLocation') . ($t->get('dropoffLocation') ? ' → ' . $t->get('dropoffLocation') : ''))) . '</td><td>'
                . $e($t->get('supplierName')) . '</td><td>'
                . $e(((string) $t->get('confirmed') === 'Yes' || in_array((string) $t->get('status'), ['Confirmed', 'Completed'], true)) ? 'Yes' : 'No') . '</td></tr>';
        }

        if ($transport !== '') {
            $transport = '<div class="sec"><div class="st">TRANSPORT</div><table class="t"><tr><th>Date</th><th>Type</th><th>Service</th><th>Route</th><th>Transporter</th><th>Confirmed</th></tr>' . $transport . '</table></div>';
        }

        /* flight text scanned from the portal: "Flight: SV723 | Sector: ISB - JED | Departure: 21-Nov - 10:30 | Arrival: ..." */
        $flightPart = function (string $text, string $label): string {
            return preg_match('/' . $label . '\s*:\s*([^|]+)/i', $text, $m) ? trim($m[1]) : '';
        };
        $fmt = fn($d) => $d ? date('d M Y  H:i', strtotime((string) $d . ' UTC') + 0) : '';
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
            $flights = '<div class="sec"><div class="st">FLIGHTS</div><table class="t"><tr><th></th><th>Flight</th><th>Sector</th><th>Departure</th><th>Arrival</th></tr>'
                . $flightRow('Departure (Pakistan → KSA)', $v->get('departureFlight'), $secDep, $v->get('departureDate'), $v->get('departureArrival'), $v->get('depDepartureAt'), $v->get('depArrivalAt'), $v->get('departureFlightNo'))
                . $flightRow('Arrival (KSA → Pakistan)', $v->get('returnFlight'), $secRet, $v->get('returnDeparture'), $v->get('returnArrival'), $v->get('retDepartureAt'), $v->get('retArrivalAt'), $v->get('returnFlightNo')) . '</table></div>';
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
        $qrLib = (string) @file_get_contents(__DIR__ . '/../Classes/HotelKurki/qrcode.js');
        $qrScript = $qrLib === '' ? '' : '<script>' . $qrLib . '</script><script>(function(){var t=' . json_encode($qr) . ',el=document.getElementById("hkqr");'
            . 'if(!el||!window.HKQR)return;var q=null,n;for(n=2;n<=20;n++){try{q=new HKQR(n,0);q.addData(t);q.make();break;}catch(e){q=null;}}'
            . 'if(!q)return;var c=q.getModuleCount(),d="",r,k;for(r=0;r<c;r++){for(k=0;k<c;k++){if(q.isDark(r,k)){d+="M"+(k+2)+" "+(r+2)+"h1v1h-1z";}}}'
            . 'el.innerHTML=\'<svg viewBox="0 0 \'+(c+4)+\' \'+(c+4)+\'" shape-rendering="crispEdges" width="100%" height="100%"><path d="\'+d+\'" fill="#0a2c55"/></svg>\';})();</script>';

        $special = $v->get('specialInstructions') ? '<div class="sec"><div class="st">SPECIAL INSTRUCTIONS</div><div class="sp">' . nl2br($e($v->get('specialInstructions'))) . '</div></div>' : '';

        $info = fn($k, $val) => trim((string) $val) === '' ? '' : '<div class="ln"><span>' . $k . '</span><b>' . $val . '</b></div>';

        $css = <<<'CSS'
*{box-sizing:border-box}
body{font:13px/1.45 Arial,Helvetica,sans-serif;color:#10233f;margin:0;background:#e9eef6;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;min-height:297mm;margin:12px auto;background:#fff;position:relative;overflow:hidden}
.hero{padding:4mm 11mm 2mm;display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;gap:8px;background:linear-gradient(180deg,#f4f8fd,#fff)}
.hero .a{font-size:19px;font-weight:800;color:#0a2c55;line-height:1.1}.hero .a .alg{display:block;height:10mm;width:auto;max-width:48mm;object-fit:contain;margin:0 0 2mm}.hero .a small{display:block;font-weight:400;font-style:italic;color:#51648a;font-size:11px;margin-top:3px}
.hero .m{text-align:center;border-left:1px solid #cdd7e8;border-right:1px solid #cdd7e8;padding:2px 8px}
.logo{font-size:24px;font-weight:800;letter-spacing:3px;color:#0a2c55}.logo img{display:block;margin:0 auto 2px;max-height:15mm;max-width:46mm;width:auto}.tag{font-size:8px;letter-spacing:1.6px;color:#51648a}
.hero .p{text-align:right;font-size:26px;font-weight:800;letter-spacing:1px;color:#0a2c55;line-height:1}.hero .p small{display:block;font-size:12px;letter-spacing:5px;color:#b8893a;margin-top:5px;font-weight:600}
.band{background:#0a2c55;color:#fff;padding:2.5mm 11mm;display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #d9b25f}
.band h1{margin:0;font-size:26px;letter-spacing:1.5px;font-weight:700}.band h1+div{color:#e3bc66;letter-spacing:4px;font-size:15px;margin-top:2px}
.band .off{display:flex;align-items:center;gap:8px;background:#fff;border-radius:8px;padding:3px 10px;margin:0 10px 0 auto}.band .off img{height:11mm;width:auto;display:block}.band .off span{color:#0a2c55;font-weight:800;font-size:11px;letter-spacing:.6px;max-width:34mm;line-height:1.2}
.band i{font:italic 17px Georgia,serif;text-align:right;line-height:1.3;color:#eaf0fa}
.body{padding:3mm 11mm 0}
.strip{display:grid;grid-template-columns:1fr .9fr 1.3fr 28mm;align-items:center;border:1px solid #cfdaec;border-radius:9px;padding:4px 6px;margin-bottom:6px;background:#fbfcff}
.strip div{padding:2px 14px;border-right:1px solid #dbe4f2}.strip div:last-child{border-right:0}.qr{padding:0 6px!important;text-align:center}.qr #hkqr{width:22mm;height:22mm;margin:0 auto}.qr small{font-size:8.5px!important;margin-top:1px}
.strip small{display:block;color:#6d7c99;font-size:11px}.strip b{font-size:16px;color:#0a2c55}.strip em{font-size:11.5px;font-style:normal;color:#51648a;display:block}
.guest{display:grid;grid-template-columns:1.25fr 1fr;border:1px solid #cfdaec;border-radius:9px;overflow:hidden;margin-bottom:6px}
.gt{background:#0a2c55;color:#fff;padding:5px 16px;font-weight:700;letter-spacing:1px;display:inline-block;border-radius:0 0 18px 0;font-size:13px}
.gl{padding:0 0 8px}.gl .rows{padding:6px 16px 0}.gr{display:flex;align-items:center;justify-content:center;text-align:center;padding:4px 20px;font:italic 17px/1.4 Georgia,serif;color:#27406a;border-left:1px solid #dbe4f2}
.ln{display:flex;justify-content:space-between;gap:10px;padding:2px 0;border-bottom:1px dotted #dde5f2}.ln span{color:#51648a;white-space:nowrap}.ln b{text-align:right;color:#0a2c55}.ln em{font-style:normal;color:#6d7c99;font-weight:400}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px}
.plan{margin:6px 0;padding:5px 12px;border:1px solid #cfdaec;border-radius:10px;background:#f5f9ff}.plan .pt{font-size:11px;letter-spacing:2px;color:#5a6f89;font-weight:700;margin-bottom:6px}.plan .pr{display:flex;flex-wrap:wrap;align-items:center;gap:6px}.plan .pl{padding:5px 10px;border-radius:14px;color:#fff;font-size:12px;background:#0a2c55}.plan .pl.md{background:#1b6b5a}.plan .pl.sf{background:#6a4c93}.plan i{font-style:normal;color:#5a6f89}.plan .ps{margin-top:6px;font-size:12px;color:#35516b;font-weight:600}
.hc{border:1px solid #cfdaec;border-radius:10px;overflow:hidden;background:#fff;page-break-inside:avoid}
.hh{padding:8px 14px;color:#fff;font-weight:700;letter-spacing:1px;font-size:14px;background:#0a2c55}
.hc.madinah .hh{background:#1b6b5a}.hc.self .hh{background:#6a4c93}
.hb{padding:5px 12px 6px}.hn{font:700 19px Georgia,serif;color:#0a2c55;margin-bottom:2px}.ha{color:#51648a;font-size:11.5px;margin-bottom:3px}
.sec{margin-bottom:6px;page-break-inside:avoid}.st{font-size:12px;font-weight:700;letter-spacing:1px;color:#0a2c55;border-bottom:2px solid #d9b25f;padding-bottom:3px;margin-bottom:5px}
.t{width:100%;border-collapse:collapse}.t th{background:#0a2c55;color:#fff;font-size:11px;padding:5px 7px;text-align:left}.t td{border-bottom:1px solid #e3e9f3;padding:5px 7px;font-size:12px}.c{text-align:center}
.sp{padding:6px 10px;background:#fffaf0;border:1px solid #efdcae;border-radius:6px}
.three{display:grid;grid-template-columns:1fr 1.45fr .8fr;gap:8px;margin-bottom:6px}
.box{border:1px solid #cfdaec;border-radius:10px;padding:6px 10px;background:#f4f8fd}.box h4{margin:0 0 6px;font-size:13px;letter-spacing:.5px;color:#0a2c55}
.box ul{margin:0;padding-left:16px;font-size:11.5px}.box li{margin-bottom:3px}.inc ul{list-style:none;padding:0}.inc li:before{content:"✓ ";color:#1b6b5a;font-weight:700}
.safe{display:flex;align-items:center;justify-content:center;text-align:center;font:italic 21px/1.3 Georgia,serif;color:#0a2c55;background:#e6f0fb}
.contact{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;border-radius:10px;background:#eef4fb;padding:5px 12px;margin-bottom:6px}
.sl{font-size:9px;font-weight:700;letter-spacing:.4px;color:#51648a}.sn{background:#fff8e8;border-radius:4px;padding:1px 5px;font-weight:700;color:#0a2c55;white-space:nowrap}.contact .sp{font-size:12px;display:flex;gap:8px;justify-content:space-between;line-height:1.35}.contact .sp i{font-style:normal;font-weight:700;font-size:10px;letter-spacing:.5px;color:#51648a;align-self:center}.contact small{display:block;font-size:10px;letter-spacing:.5px;font-weight:700;color:#0a2c55}.contact b{display:block;font-size:13px}.contact span{display:block;font-size:11px;color:#51648a}
.foot{background:#0a2c55;color:#e3bc66;display:flex;justify-content:space-between;align-items:center;padding:3mm 11mm;border-bottom:5px solid #d9b25f;margin-top:auto}
.foot .l{letter-spacing:3px;font-size:11px}.foot .r{text-align:right;font-size:11px;letter-spacing:1px}.foot .ar{display:block;font-size:18px;direction:rtl;margin-bottom:2px;color:#f3d487}
.stamp.draft{border-color:#6b7a90;color:#6b7a90}.stamp.pending{border-color:#d98a00;color:#d98a00}.pill{display:inline-block;margin-left:6px;padding:1px 9px;border-radius:99px;font-size:11px;font-weight:700;color:#fff;vertical-align:middle}.pill.Approved{background:#1b8a5a}.pill.Pending{background:#d98a00}.pill.Draft{background:#6b7a90}.pill.Cancelled{background:#c62828}.dnote{background:#fff7e0;border:1px solid #efd58a;border-radius:8px;padding:6px 12px;margin-bottom:10px;font-size:12px;color:#6a4b00}.stamp{position:absolute;left:48mm;top:112mm;transform:rotate(-14deg);border:4px solid #c62828;color:#c62828;font-size:34px;font-weight:700;padding:2px 16px;opacity:.7;z-index:5}
.bar{position:fixed;top:0;left:0;right:0;padding:8px;background:#0a2c55;text-align:center;z-index:9}.bar button{background:#d9b25f;border:0;border-radius:20px;padding:7px 22px;font-weight:700;cursor:pointer}
.pg{display:flex;flex-direction:column;min-height:297mm}
@page{size:A4;margin:0}
@media print{.bar,.bar-gap{display:none}html,body{background:#fff;height:296mm;overflow:hidden}.page{margin:0;width:210mm;height:296mm;min-height:0;overflow:hidden;page-break-after:avoid;page-break-inside:avoid}}
.page{height:297mm}.pg{transform-origin:0 0}
CSS;

        $house = '<svg width="38" height="30" viewBox="0 0 38 30" fill="none" stroke="#c99a3f" stroke-width="2.4"><path d="M3 15 19 3l16 12M8 13v15h22V13M15 28V18h8v10"/></svg>';

        return '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><title>Voucher ' . $e($v->get('name')) . '</title><style>' . $css . '</style></head><body>'
            . '<div class="bar"><button onclick="window.print()">Print / Save as PDF</button></div><div style="height:44px" class="bar-gap"></div>'
            . '<div class="page"><div class="pg">' . ($cancelled ? '<div class="stamp">CANCELLED</div>' : (in_array($status, ['Draft', 'Pending'], true) ? '<div class="stamp ' . strtolower($status) . '">' . strtoupper($status) . '</div>' : ''))
            . '<div class="hero"><div class="a">' . ($hkB ? '<img class="alg" src="' . $hkB['logo'] . '" alt="" onerror="this.style.display=\'none\'">' : '') . $e(preg_replace('/\bSKY\s+PASS\b/i', 'SKYPASS', (string) ($v->get('agentName') ?: 'Travel Voucher'))) . '<small>Gateway to Global Journeys</small></div>'
            . '<div class="m"><div class="logo"><img src="?entryPoint=LogoImage&size=large" alt="" onerror="this.style.display=\'none\'">NEBRAS</div></div>'
            . '<div class="p">' . ($package !== '' ? $e(strtoupper(preg_replace('/\s*package$/i', '', $package))) . '<small>PACKAGE</small>' : 'VOUCHER') . '</div></div>'
            . '<div class="band"><div><h1>TRAVEL VOUCHER</h1>' . ($subtitle !== '' ? '<div>' . $e($subtitle) . '</div>' : '') . '</div>'
            . ''
            . '<i>Your Journey<br>Our Priority</i></div>'
            . '<div class="body">'
            . '<div class="strip"><div><small>Voucher No</small><b>' . $e($v->get('name')) . '</b>' . ($status !== '' ? '<span class="pill ' . $e($status) . '">' . $e(strtoupper($status)) . '</span>' : '') . ($v->get('manualNo') ? '<em>Ref ' . $e($v->get('manualNo')) . '</em>' : '') . '</div>'
            . '<div><small>Issue Date</small><b>' . ($v->get('voucherDate') ? date('d M Y', strtotime((string) $v->get('voucherDate'))) : '') . '</b></div>'
            . '<div><small>Package</small><b>' . $e($package ?: '—') . '</b><em>' . ($nights ? $nights . ' Nights' : '') . ($v->get('sector') ? '' : ($cities ? ' (' . $e(implode(' + ', $cities)) . ')' : '')) . '</em>' . ($v->get('sector') ? '<em>' . $e($v->get('sector')) . '</em>' : '') . '</div>'
            . ($qrScript !== '' ? '<div class="qr"><div id="hkqr"></div><small>Scan for Booking Details</small></div>' : '') . '</div>'
            . '<div class="guest"><div class="gl"><div class="gt">GUEST DETAILS</div><div class="rows">'
            . $info('Lead Guest Name', $e($v->get('customName') ?: $v->get('familyHead') ?: ($lead['name'] ?? '')))
            . $info('Passport No', $e($v->get('passportNo') ?: ($lead['passport'] ?? '')))
            . $info('Agent', $e(preg_replace('/\bSKY\s+PASS\b/i', 'SKYPASS', (string) $v->get('agentName'))))
            . ($v->get('iata') ? $info('IATA', $e($v->get('iata'))) : '')
            . $info('No. of Guests', $e($pax ? $pax . ($paxText ? ' (' . $paxText . ')' : '') : ''))
            . $info('Beds', $e((int) $v->get('beds') ?: ''))
            . '</div></div><div class="gr">' . $e($cfg['blessing']) . '</div></div>'
            . (in_array($status, ['Draft', 'Pending'], true) ? '<div class="dnote"><b>' . ($status === 'Draft' ? 'DRAFT VOUCHER' : 'PENDING APPROVAL') . '</b> — this voucher is not confirmed yet and is not posted to the accounts.</div>' : '')
            . ($plan ? '<div class="plan"><div class="pt">STAY PLAN</div><div class="pr">' . implode('<i>→</i>', $plan) . '</div><div class="ps">' . $e(implode('   ·   ', array_map(
                fn($k) => ($k === 'Self' ? 'Own hotel' : $k) . ': ' . $cityNights[$k] . ' night' . ($cityNights[$k] === 1 ? '' : 's') . ($cityCount[$k] > 1 ? ' (' . $cityCount[$k] . ' stays)' : ''),
                array_keys($cityCount)))) . '</div></div>' : '')
            . '<div class="cards">' . ($cards !== '' ? $cards : '<div class="dnote" style="grid-column:1/3"><b>NO HOTEL ADDED</b> — open this voucher and choose the Makkah / Madinah hotels in Accommodation Details.</div>') . '</div>'
            . $guests . $transport . $flights . $acc . $special
            . '<div class="three"><div class="box inc"><h4>INCLUDED SERVICES</h4><ul>' . $incHtml . '</ul></div>'
            . '<div class="box"><h4>IMPORTANT NOTES</h4><ul>' . $noteHtml . '</ul></div>'
            . '<div class="box safe">' . $e($cfg['closing']) . '</div></div>'
            . $contact
            . '</div><div class="foot"><div class="l">NEBRAS · QUALITY STAYS · BETTER JOURNEYS</div><div class="r"><span class="ar">لبيك اللهم لبيك</span>LABBAIK ALLAHUMMA LABBAIK</div></div>'
            . '</div></div>' . $qrScript . '<script>(function(){var H=1117;function fit(){var pg=document.querySelector(\'.pg\');if(!pg)return;var z=1,i,h;for(i=0;i<5;i++){pg.style.transform=\'none\';pg.style.width=(100/z)+\'%\';pg.style.height=\'auto\';pg.style.minHeight=\'0\';h=pg.offsetHeight;var n=Math.min(1,H/h);if(Math.abs(n-z)<0.004){z=n;break}z=n}
pg.style.width=(100/z)+\'%\';pg.style.height=(H/z)+\'px\';pg.style.transform=z<1?\'scale(\'+z+\')\':\'none\'}
window.addEventListener(\'load\',function(){fit();setTimeout(fit,400)});window.addEventListener(\'beforeprint\',fit);if(window.matchMedia){var m=window.matchMedia(\'print\');if(m.addListener)m.addListener(function(e){if(e.matches)fit()})}})();</script></body></html>';
    }
}
