<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Utils\Metadata;
use Espo\ORM\EntityManager;

/**
 * Public customer booking request from the website (B2C).
 * POST api/v1/WebBooking/Submit (JSON); this class holds the logic and Controllers/WebBooking.php is the public route. The price is always worked out here from the package, never taken from the page.
 * Saved as a Lead (source "Web Site") with every detail so the office can hold the seats and confirm after payment;
 * falls back to data/web-bookings.log when Leads are switched off.
 */
class WebBooking implements EntryPoint
{
    public static bool $authRequired = false;
    public static bool $notStrictAuth = true;

    public function __construct(private EntityManager $em, private Metadata $metadata, private \Espo\Core\InjectableFactory $factory) {}

    private static function clean(mixed $v, int $max): string
    {
        $v = trim(strip_tags((string) $v));
        $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';

        return mb_substr($v, 0, $max);
    }

    /** set by the API route (Controllers/WebBooking.php): the answer is returned there instead of being written here */
    public bool $quiet = false;

    public ?array $captured = null;

    private function out(Response $r, int $code, array $a): void
    {
        $this->captured = [$code, $a];
        if ($this->quiet) {
            return;
        }
        $r->setStatus($code);
        $r->setHeader('Content-Type', 'application/json');
        $r->writeBody(json_encode($a));
    }

    /** the marketing details sent by the site: where the visitor came from */
    private function mk(array $b): array
    {
        $m = $b['mk'] ?? [];
        $m = is_object($m) ? (array) $m : (is_array($m) ? $m : []);
        $src = self::clean($m['src'] ?? '', 60);

        return [
            'cMktSource' => $src !== '' ? $src : 'Direct',
            'cMktCampaign' => self::clean($m['camp'] ?? '', 80),
            'cMktCity' => mb_strtoupper(self::clean($m['city'] ?? '', 20)),
            'cMktRef' => self::clean($m['ref'] ?? '', 40),
        ];
    }

    /** a visitor typed their name and phone but did not send the booking: keep them as a lead to call back */
    private function partial(Response $response, array $b): void
    {
        $name = self::clean($b['name'] ?? '', 100);
        $phone = self::clean($b['phone'] ?? '', 40);
        $digits = preg_replace('/\D/', '', $phone) ?? '';
        if ($name === '' || strlen($digits) < 7 || !$this->metadata->get(['scopes', 'Lead', 'entity'])) {
            $this->out($response, 200, ['ok' => true]);

            return;
        }
        $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '0');
        $dir = 'data/tmp';
        if (!is_dir($dir)) { @mkdir($dir, 0775, true); }
        $rl = $dir . '/webpartial-' . md5($ip) . '.json';
        $hits = is_file($rl) ? (json_decode((string) file_get_contents($rl), true) ?: []) : [];
        $hits = array_values(array_filter($hits, fn ($x) => $x > time() - 3600));
        if (count($hits) >= 20) {
            $this->out($response, 200, ['ok' => true]);

            return;
        }
        $hits[] = time();
        @file_put_contents($rl, json_encode($hits));

        $email = self::clean($b['email'] ?? '', 120);
        $city = self::clean($b['city'] ?? '', 80);
        $pkg = self::clean($b['pkgName'] ?? '', 120);
        $mk = $this->mk($b);
        $desc = "UNFINISHED WEBSITE BOOKING\nThe visitor typed these details but did not press Confirm. Call or WhatsApp them.\n"
            . "Package: $pkg\nContact: $name | $phone | $email | $city\nCame from: " . $mk['cMktSource'] . ($mk['cMktCampaign'] !== '' ? ' / ' . $mk['cMktCampaign'] : '')
            . ($mk['cMktRef'] !== '' ? ' / referral ' . $mk['cMktRef'] : '') . "\nUpdated: " . date('Y-m-d H:i:s');
        try {
            $old = $this->em->getRDBRepository('Lead')->where(['cMktPhone' => $digits, 'cMktStage' => 'Unfinished'])->order('createdAt', 'DESC')->findOne();
            $data = array_merge($mk, ['cMktPackage' => $pkg, 'cMktPhone' => $digits, 'cMktStage' => 'Unfinished', 'description' => $desc]);
            if ($email !== '' && filter_var($email, FILTER_VALIDATE_EMAIL)) {
                $data['emailAddress'] = $email;
            }
            if ($old) {
                $old->set($data);
                $this->em->saveEntity($old);
            } else {
                $parts = preg_split('/\s+/', $name, 2) ?: [$name];
                $this->em->createEntity('Lead', array_merge($data, [
                    'firstName' => $parts[0],
                    'lastName' => $parts[1] ?? $parts[0],
                    'accountName' => 'WEBSITE UNFINISHED',
                    'phoneNumber' => $phone,
                    'addressCity' => $city,
                    'source' => 'Web Site',
                    'status' => 'New',
                ]));
            }
        } catch (\Throwable $e) {
        }
        $this->out($response, 200, ['ok' => true]);
    }

    public function run(Request $request, Response $response): void
    {
        if (strtoupper($request->getMethod()) !== 'POST') {
            $this->out($response, 405, ['ok' => false, 'message' => 'POST only']);

            return;
        }
        $b = $request->getParsedBody();
        $b = is_object($b) ? (array) $b : (is_array($b) ? $b : []);

        if (!empty($b['website']) || (int) ($b['t'] ?? 0) < 8) {
            $this->out($response, 200, ['ok' => true, 'ref' => 'WB-' . date('ymd') . '-0000', 'total' => 0]);

            return;
        }

        if (!empty($b['partial'])) {
            $this->partial($response, $b);

            return;
        }

        $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '0');
        $dir = 'data/tmp';
        if (!is_dir($dir)) { @mkdir($dir, 0775, true); }
        $rl = $dir . '/webbooking-' . md5($ip) . '.json';
        $hits = is_file($rl) ? (json_decode((string) file_get_contents($rl), true) ?: []) : [];
        $hits = array_values(array_filter($hits, fn ($x) => $x > time() - 3600));
        if (count($hits) >= 5) {
            $this->out($response, 429, ['ok' => false, 'message' => 'Too many requests. Please try again later.']);

            return;
        }

        $room = (string) ($b['room'] ?? '');
        $rooms = ['Sharing', 'Quad', 'Triple', 'Double', 'Quint'];
        $a = max(0, min(30, (int) ($b['a'] ?? 0)));
        $c = max(0, min(30, (int) ($b['c'] ?? 0)));
        $i = max(0, min(30, (int) ($b['i'] ?? 0)));
        $pax = is_array($b['pax'] ?? null) ? array_values($b['pax']) : [];
        $name = self::clean($b['name'] ?? '', 100);
        $phone = self::clean($b['phone'] ?? '', 40);
        $email = self::clean($b['email'] ?? '', 120);
        $city = self::clean($b['city'] ?? '', 80);
        $notes = self::clean($b['notes'] ?? '', 400);

        if ($a < 1 || $i > $a || !in_array($room, $rooms, true) || count($pax) !== $a + $c + $i
            || $name === '' || strlen(preg_replace('/\D/', '', $phone) ?? '') < 7 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->out($response, 400, ['ok' => false, 'message' => 'Please fill every traveller detail and your contact details.']);

            return;
        }

        $p = null;
        $cu = $b['custom'] ?? null;
        $cu = is_object($cu) ? (array) $cu : (is_array($cu) ? $cu : null);
        $cq = null;
        if ($cu) {
            try {
                $cr = new \Espo\Custom\Classes\HotelKurki\Umrah\CustomRates($this->em, $this->factory);
                $f0 = is_array($pax[0] ?? null) ? $pax[0] : (is_object($pax[0] ?? null) ? (array) $pax[0] : []);
                $cq = $cr->price(['gid' => $cu['gid'] ?? '', 'segs' => $cu['segs'] ?? '', 'room' => $room, 'tr' => (string) ($cu['tr'] ?? ''), 'tx' => (string) ($cu['tx'] ?? ''), 'a' => $a, 'c' => $c, 'i' => $i, 'gender' => ($f0['sex'] ?? 'M') === 'F' ? 'F' : 'M']);
            } catch (\Throwable $e) {
                $cq = ['ok' => false, 'message' => 'The custom package prices are not available right now. Please try again or contact us.'];
            }
            if (empty($cq['ok'])) {
                $this->out($response, 400, ['ok' => false, 'message' => (string) ($cq['message'] ?? 'Please check your package.')]);

                return;
            }
            $g0 = $cq['group'];
            $p = $this->em->getNewEntity('CPackage');
            $p->set(['status' => 'Opened', 'departureDate' => (string) $g0['outDate'], 'seatsLeft' => (int) $g0['openSeats'], 'route' => (string) $g0['sector'], 'name' => 'CUSTOM PACKAGE',
                'description' => implode(' + ', array_map(fn ($x) => $x['hotelName'] . ' (' . $x['city'] . ') ' . (int) round((strtotime($x['checkOut']) - strtotime($x['checkIn'])) / 86400) . ' nights', $cq['stays'])) . (!empty($cu['tr']) ? ' + transport ' . self::clean($cu['tr'], 40) : '')]);
        } else {
            try {
                $p = $this->em->getEntityById('CPackage', preg_replace('/[^A-Za-z0-9]/', '', (string) ($b['pkg'] ?? '')) ?: '0');
            } catch (\Throwable $e) {
                $p = null;
            }
            if (!$p || $p->get('status') !== 'Opened' || (string) $p->get('departureDate') < date('Y-m-d')) {
                $this->out($response, 400, ['ok' => false, 'message' => 'This package is no longer open. Please choose another.']);

                return;
            }
        }
        $left = $p->get('seatsLeft');
        if ($left !== null && $a + $c > (int) $left) {
            $this->out($response, 400, ['ok' => false, 'message' => 'Only ' . (int) $left . ' seats are left on this package.']);

            return;
        }
        /* every traveller must give full passport details; age at travel must match the adult / child / infant count */
        $dep = date_create((string) $p->get('departureDate'));
        $minExp = (clone $dep)->modify('+6 months');
        $rows = [];
        foreach ($pax as $k => $v) {
            $v = is_object($v) ? (array) $v : (is_array($v) ? $v : []);
            $kind = $k < $a ? 'Adult' : ($k < $a + $c ? 'Child' : 'Infant');
            $gn = strtoupper(self::clean($v['gn'] ?? '', 60));
            $sn = strtoupper(self::clean($v['sn'] ?? '', 60));
            $pp = strtoupper(preg_replace('/\s+/', '', self::clean($v['pp'] ?? '', 20)) ?? '');
            $sx = (string) ($v['sex'] ?? '');
            $db = date_create_from_format('!Y-m-d', (string) ($v['dob'] ?? ''));
            $ex = date_create_from_format('!Y-m-d', (string) ($v['ex'] ?? ''));
            $err = null;
            if (!preg_match("/^[A-Z][A-Z '\-]*$/", $gn) || !preg_match("/^[A-Z][A-Z '\-]*$/", $sn)) { $err = 'given name and surname'; }
            elseif ($sx !== 'M' && $sx !== 'F') { $err = 'gender'; }
            elseif (!preg_match('/^[A-Z0-9]{6,12}$/', $pp)) { $err = 'passport number'; }
            elseif (!$db || $db > date_create('now')) { $err = 'date of birth'; }
            elseif (!$ex) { $err = 'passport expiry'; }
            elseif ($ex < $minExp) { $err = 'passport expiry (must be valid at least 6 months after travel)'; }
            else {
                $age = $db->diff($dep)->y;
                if (($kind === 'Adult' && $age < 12) || ($kind === 'Child' && ($age < 2 || $age > 11)) || ($kind === 'Infant' && $age > 1)) { $err = 'date of birth (does not match ' . strtolower($kind) . ')'; }
            }
            if ($err) {
                $this->out($response, 400, ['ok' => false, 'message' => 'Traveller ' . ($k + 1) . ': please check the ' . $err . '.']);

                return;
            }
            $rows[] = [$kind, $gn, $sn, $sx, $pp, $db->format('d-m-Y'), $ex->format('d-m-Y')];
        }
        if ($cq) {
            $oV = $oS = $oF = true;
            $total = (float) $cq['total'];
            $common = ($cq['visa'] + $cq['hotel'] + $cq['transport'] + $cq['other']) / max(1, $a + $c);
            $adult = round($common + $cq['fares'][0]);
            $child = round($common + $cq['fares'][1]);
            $inf = (float) $cq['fares'][2];
            $optTxt = 'Custom package: visa + accommodation (per person) + flight + airport transfer' . (!empty($cu['tx']) ? ' + extra transfers' : '');
        } else {
            $ob = $b['opt'] ?? null;
            $ob = is_object($ob) ? (array) $ob : (is_array($ob) ? $ob : []);
            $oV = !$ob || !empty($ob['v']);
            $oS = !$ob || !empty($ob['s']);
            $oF = !$ob || !empty($ob['f']);
            if (!$oV && !$oS && !$oF) {
                $this->out($response, 400, ['ok' => false, 'message' => 'Please choose at least one option.']);

                return;
            }
            /* the package totals are split into visa, flight and accommodation (the rest of the total, ziarat included) */
            $split = function (float $t, float $v, float $f) {
                $v = min($v, $t);
                $f = min($f, $t - $v);

                return ['v' => $v, 'f' => $f, 's' => max(0, $t - $v - $f)];
            };
            $pick = fn (array $c) => ($oV ? $c['v'] : 0) + ($oS ? $c['s'] : 0) + ($oF ? $c['f'] : 0);
            $aT = (float) $p->get('adultTotal' . $room);
            $cT = (float) $p->get('childTotal' . $room);
            $aC = $split($aT, (float) $p->get('adultVisa'), (float) $p->get('adultTicket'));
            $cC = $cT > 0 ? $split($cT, (float) $p->get('childVisa'), (float) $p->get('childTicket')) : $aC;
            $adult = $pick($aC);
            $child = $pick($cC);
            $inf = $oF ? (float) $p->get('infantTicket') : 0.0;
            if ($aT <= 0) {
                $this->out($response, 400, ['ok' => false, 'message' => 'This room type is not available. Please choose another.']);

                return;
            }
            $total = $a * $adult + $c * $child + $i * $inf;
            $optTxt = implode(' + ', array_filter([$oV ? 'Visa' : '', $oS ? 'Accommodation' : '', $oF ? 'Flight' : '']));
        }
        $promoTxt = '';
        $promoIn = trim((string) ($b['promo'] ?? ''));
        if ($promoIn !== '') {
            $pc = \Espo\Custom\Classes\HotelKurki\Umrah\PromoCodes::check($promoIn, (float) $total, $a + $c + $i);
            if (empty($pc['ok'])) {
                $this->out($response, 400, ['ok' => false, 'message' => (string) $pc['message']]);

                return;
            }
            $total -= $pc['discount'];
            $promoTxt = "\nPROMO CODE " . $pc['code'] . ': -PKR ' . $pc['discount'] . ' (already taken off the total below)';
            \Espo\Custom\Classes\HotelKurki\Umrah\PromoCodes::markUsed($pc['code']);
        }
        $hits[] = time();
        @file_put_contents($rl, json_encode($hits));

        $ref = 'WB-' . date('ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
        $vTxt = '';
        if ($cq) {
            $paxRows = [];
            foreach ($rows as $r) {
                $paxRows[] = ['type' => $r[0], 'gn' => $r[1], 'sn' => $r[2], 'sex' => $r[3], 'pp' => $r[4]];
            }
            $vid = '';
            try {
                [$vid, $vno] = $cr->createVoucher($cq, $paxRows, $ref, "Contact: $name | $phone | $email | $city\nNotes: $notes" . $promoTxt . (!empty($cq['save']) ? "\nHOTEL OFFER: " . $cq['offerNames'] . ' - saving PKR ' . $cq['save'] . ' (already taken off the hotel rates)' : ''));
                $vTxt = "\nCRM VOUCHER: $vno (Pending, Direct Customers). Approve it in Travel Vouchers to post the accounts and add the visa.";
                $cr->flightCharges($vid, $cq);
            } catch (\Throwable $e) {
                $vTxt = $vid !== '' ? "\nCRM VOUCHER created but the flight charge was NOT added: " . $e->getMessage() : "\nCRM VOUCHER NOT CREATED (" . $e->getMessage() . "). Create it by hand from this request.";
            }
        }
        $pn = trim(((string) $p->get('route')) . ' ' . (string) $p->get('departureDate'));
        $desc = ($cu ? "WEBSITE CUSTOM PACKAGE REQUEST - $ref\nCUSTOM: " . $p->get('description') . "\nPackage: $pn (" : "WEBSITE BOOKING REQUEST - $ref\nPackage: $pn (") . $p->get('name') . ")\nPackage ID: " . ($cu ? 'CUSTOM' : $p->getId()) . "\nRoom: $room\nOptions chosen: $optTxt\nTravellers: $a adult, $c child, $i infant\n"
            . "Prices per person: adult " . round($adult) . ', child ' . round($child) . ', infant ' . round($inf) . $promoTxt . "\nTOTAL TO PAY (full payment): PKR " . round($total) . "\n\nTravellers:\n";
        $desc .= "No. | Type | Given name | Surname | Gender | Passport no | Date of birth | Passport expiry\n";
        foreach ($rows as $k => $r) {
            $desc .= ($k + 1) . ' | ' . $r[0] . ' | ' . $r[1] . ' | ' . $r[2] . ' | ' . ($r[3] === 'M' ? 'Male' : 'Female') . ' | ' . $r[4] . ' | ' . $r[5] . ' | ' . $r[6] . "\n";
        }
        $desc .= $vTxt . "\nContact: $name | $phone | $email | $city\nNotes: $notes\nIP: $ip\nReceived: " . date('Y-m-d H:i:s') . "\nNEXT: hold the seats in Package Bookings, then confirm when the full payment is received.";

        $done = false;
        if ($this->metadata->get(['scopes', 'Lead', 'entity'])) {
            try {
                $parts = preg_split('/\s+/', $name, 2) ?: [$name];
                $digits = preg_replace('/\D/', '', $phone) ?? '';
                $data = array_merge($this->mk($b), [
                    'cMktPackage' => mb_substr($pn, 0, 120),
                    'cMktPhone' => $digits,
                    'cMktStage' => 'Booked',
                    'cMktValue' => round($total),
                    'accountName' => 'WEBSITE ' . $ref,
                    'phoneNumber' => $phone,
                    'emailAddress' => $email,
                    'addressCity' => $city,
                    'source' => 'Web Site',
                    'status' => 'New',
                    'description' => $desc,
                ]);
                $old = null;
                try {
                    $old = $this->em->getRDBRepository('Lead')->where(['cMktPhone' => $digits, 'cMktStage' => 'Unfinished'])->order('createdAt', 'DESC')->findOne();
                } catch (\Throwable $e) {
                    $old = null;
                }
                if ($old) {
                    $old->set($data);
                    $this->em->saveEntity($old);
                } else {
                    $this->em->createEntity('Lead', array_merge($data, ['firstName' => $parts[0], 'lastName' => $parts[1] ?? $parts[0]]), ['skipHooks' => false]);
                }
                $done = true;
            } catch (\Throwable $e) {
                $done = false;
            }
        }
        if (!$done) {
            @file_put_contents('data/web-bookings.log', json_encode(['ref' => $ref, 'desc' => $desc, 'at' => date('c')]) . "\n", FILE_APPEND);
        }

        $this->out($response, 200, ['ok' => true, 'ref' => $ref, 'total' => round($total)]);
    }
}
