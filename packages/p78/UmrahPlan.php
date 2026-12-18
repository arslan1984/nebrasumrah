<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Approval\Rules;
use Espo\Custom\Classes\HotelKurki\Umrah\Pricer;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Umrah packages plan: global rates, hotels, hotel pairs and flight groups. Saving rewrites every Opened / Unopened Umrah package.
 *   GET  /UmrahPlan/Data   -> {plan, airlines, packages}
 *   POST /UmrahPlan/Save   {plan}
 */
class UmrahPlan
{
    public function __construct(private Acl $acl, private EntityManager $em, private User $user) {}

    private function check(string $a): void
    {
        if (!$this->acl->checkScope('CPackage', $a)) {
            throw new Forbidden();
        }
    }

    public function getActionData(Request $request, Response $response): array
    {
        $this->check('read');
        $air = [];

        foreach ($this->em->getRDBRepository('CFlight')->order('name')->find() as $f) {
            $air[] = ['id' => $f->getId(), 'name' => (string) $f->get('name'), 'code' => (string) $f->get('code'), 'logo' => (string) $f->get('logoId')];
        }

        $plan = Pricer::load($this->em);

        foreach ($plan['groups'] ?? [] as $i => $r) {
            if (!empty($r['airGroupId'])) {
                $plan['groups'][$i] = $this->fillTrip($r, $this->em->getEntityById('CAirGroup', (string) $r['airGroupId']));
            }
        }

        return ['plan' => $plan, 'airlines' => $air, 'packages' => $this->counts()];
    }

    private static function cleanBook(array $b): array
    {
        $o = ['rates' => [], 'hotels' => [], 'combos' => []];

        foreach (['visa', 'roe', 'ziarat', 'transport', 'rounding', 'infant'] as $k) {
            $o['rates'][$k] = (float) ($b['rates'][$k] ?? 0);
        }

        $o['rates']['roe'] = $o['rates']['roe'] > 1 ? $o['rates']['roe'] : 75.0;

        foreach ($b['hotels'] ?? [] as $h) {
            if (!in_array($h['city'] ?? '', ['MAK', 'MED'], true)) {
                continue;
            }

            $o['hotels'][] = ['id' => (string) $h['id'], 'city' => $h['city'], 'name' => strtoupper(trim((string) ($h['name'] ?? ''))), 'location' => strtoupper(trim((string) ($h['location'] ?? ''))),
                'distance' => strtoupper(trim((string) ($h['distance'] ?? ''))), 'room' => (float) ($h['room'] ?? 0), 'sharing' => (float) ($h['sharing'] ?? 0)];
        }

        foreach ($b['combos'] ?? [] as $c) {
            $o['combos'][] = ['id' => (string) $c['id'], 'mk' => (string) ($c['mk'] ?? ''), 'md' => (string) ($c['md'] ?? ''), 'active' => !empty($c['active'])];
        }

        return $o;
    }

    private function counts(): array
    {
        $c = ['Opened' => 0, 'Unopened' => 0, 'Sold' => 0];

        foreach ($this->em->getRDBRepository('CPackage')->where(['umrahKey!=' => null])->select(['status'])->find() as $p) {
            $c[$p->get('status')] = ($c[$p->get('status')] ?? 0) + 1;
        }

        return $c;
    }

    public function postActionSave(Request $request, Response $response): array
    {
        $this->check('edit');
        $b = json_decode(json_encode((array) $request->getParsedBody()), true);
        $p = $b['plan'] ?? null;

        if (!is_array($p)) {
            throw new BadRequest('Nothing to save.');
        }

        $plan = Pricer::defaults();
        $plan['pkr'] = true;

        foreach (['visa', 'roe', 'ziarat', 'transport', 'rounding', 'infant'] as $k) {
            $plan['rates'][$k] = (float) ($p['rates'][$k] ?? 0);
        }

        $plan['rates']['roe'] = $plan['rates']['roe'] > 1 ? $plan['rates']['roe'] : 75.0;
        $plan['sar'] = true;
        $ids = [];
        $lower = [];

        foreach ($p['hotels'] ?? [] as $i => $h) {
            $name = strtoupper(trim((string) ($h['name'] ?? '')));

            if ($name === '') {
                throw new BadRequest('Hotel row ' . ($i + 1) . ' has no name.');
            }

            if (!in_array($h['city'] ?? '', ['MAK', 'MED'], true)) {
                throw new BadRequest('Hotel ' . $name . ' needs a city.');
            }

            $plan['hotels'][] = ['id' => (string) $h['id'], 'city' => $h['city'], 'name' => $name, 'location' => strtoupper(trim((string) ($h['location'] ?? ''))),
                'distance' => strtoupper(trim((string) ($h['distance'] ?? ''))), 'room' => (float) ($h['room'] ?? 0), 'sharing' => (float) ($h['sharing'] ?? 0), 'types' => self::cleanTypes($h['types'] ?? null)] + self::open($h);
            $ids[$h['id']] = $h['city'];
            $lower[strtolower((string) $h['id'])] = (string) $h['id'];
        }

        foreach ($p['combos'] ?? [] as $c) {
            $c['mk'] = $lower[strtolower((string) ($c['mk'] ?? ''))] ?? '';
            $c['md'] = $lower[strtolower((string) ($c['md'] ?? ''))] ?? '';

            if (($ids[$c['mk'] ?? ''] ?? '') !== 'MAK' || ($ids[$c['md'] ?? ''] ?? '') !== 'MED') {
                throw new BadRequest('A hotel pair needs one Makkah hotel and one Madinah hotel.');
            }

            $plan['combos'][] = ['id' => (string) $c['id'], 'mk' => $c['mk'], 'md' => $c['md'], 'active' => !empty($c['active']), 'nights' => self::cleanNights($c['nights'] ?? null)];
        }

        $airIds = [];

        foreach ($this->em->getRDBRepository('CFlight')->select(['id'])->find() as $f) {
            $airIds[strtolower($f->getId())] = $f->getId();
        }

        foreach ($p['groups'] ?? [] as $i => $g) {
            $g['airlineId'] = $airIds[strtolower((string) ($g['airlineId'] ?? ''))] ?? '';
            $g['status'] = strtolower((string) ($g['status'] ?? '')) === 'opened' ? 'Opened' : 'Unopened';
            $row = 'Flight group row ' . ($i + 1) . ': ';

            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($g['outDate'] ?? '')) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($g['inDate'] ?? ''))) {
                throw new BadRequest($row . 'enter the out-bound and in-bound dates.');
            }

            if ((string) $g['inDate'] <= (string) $g['outDate']) {
                throw new BadRequest($row . 'the in-bound date must be after the out-bound date.');
            }

            if (!empty($g['airGroupId'])) {
                $ag = $this->em->getEntityById('CAirGroup', (string) $g['airGroupId']);
                $g['seats'] = $ag ? (int) $ag->get('umrahSeats') : 0;

                if ($g['seats'] <= 0) {
                    continue;
                }
            }

            if ((float) ($g['fare'] ?? 0) <= 0 || (int) ($g['seats'] ?? 0) <= 0) {
                throw new BadRequest($row . 'enter the seats and the adult fare.');
            }

            if (!preg_match('/^[A-Z]{3}(-[A-Z]{3}){2,}$/', strtoupper((string) ($g['sector'] ?? ''))) || stripos((string) $g['sector'], 'JED') === false) {
                throw new BadRequest($row . 'the sector must look like ISB-JED-ISB.');
            }

            $plan['groups'][] = ['id' => (string) $g['id'], 'airlineId' => (string) ($g['airlineId'] ?? ''), 'pnr' => strtoupper(trim((string) ($g['pnr'] ?? ''))),
                'sector' => strtoupper(trim((string) $g['sector'])), 'outDate' => $g['outDate'], 'inDate' => $g['inDate'], 'seats' => (int) $g['seats'],
                'airGroupId' => (string) ($g['airGroupId'] ?? ''), 'fare' => (float) $g['fare'], 'childFare' => (float) ($g['childFare'] ?? 0), 'infantFare' => (float) ($g['infantFare'] ?? 0),
                'openSeats' => max(0, min((int) $g['seats'], (int) ($g['openSeats'] ?? 0))), 'baggage' => strtoupper(trim((string) ($g['baggage'] ?? ''))), 'mkNights' => (int) ($g['mkNights'] ?? 0), 'mdNights' => (int) ($g['mdNights'] ?? 0),
                'status' => max(0, min((int) $g['seats'], (int) ($g['openSeats'] ?? 0))) > 0 ? 'Opened' : 'Unopened',
                'trip' => self::cleanTrip($g['trip'] ?? null)];
        }

        $plan['periods'] = $this->cleanPeriods($p['periods'] ?? [], $ids);

        if ($plan['periods']) {
            /* the newest period is mirrored on the top level, so every older screen and report keeps working */
            $last = end($plan['periods']);
            $plan['rates'] = array_merge($plan['rates'], $last['rates']);
            $by = [];

            foreach ($last['hotels'] as $ph) {
                $by[$ph['id']] = $ph;
            }

            foreach ($plan['hotels'] as $i => $h) {
                if (isset($by[$h['id']])) {
                    $plan['hotels'][$i] = array_merge($h, array_intersect_key($by[$h['id']], array_flip(['room', 'sharing'])));

                    foreach (['dbl', 'tpl', 'qd', 'qn'] as $k) {
                        unset($plan['hotels'][$i][$k]);

                        if (isset($by[$h['id']][$k])) {
                            $plan['hotels'][$i][$k] = $by[$h['id']][$k];
                        }
                    }
                }
            }

            $p['books'] = [];
            $p['effFrom'] = '0000-00';
        }

        $plan['effFrom'] = preg_match('/^(\d{4}-\d{2}|0000-00)$/', (string) ($p['effFrom'] ?? '')) ? (string) $p['effFrom'] : '0000-00';
        $plan['books'] = [];

        foreach (($p['books'] ?? []) as $k => $bk) {
            if (preg_match('/^(\d{4}-\d{2}|0000-00)$/', (string) $k) && is_array($bk) && (string) $k < $plan['effFrom']) {
                $plan['books'][(string) $k] = self::cleanBook($bk);
            }
        }

        /* rates, hotel prices and fares are main changes: the Sub Admin's version waits for the Super Admin */
        if (Rules::restricted($this->user)) {
            $lines = $this->priceChanges(Pricer::load($this->em), $plan);

            if ($lines) {
                $req = Rules::request($this->em, $this->user, 'UmrahPlan', 'Umrah Rates', 'plan', 'Umrah Packages Sheet', [], 'Rates, hotel prices and fares can only be changed by the Super Admin.',
                    ['summary' => implode("\n", array_slice($lines, 0, 40)), 'payload' => ['plan' => $plan]]);

                return ['pendingApproval' => true, 'requestId' => $req->getId(), 'summary' => $lines];
            }
        }

        Pricer::store($this->em, $plan);
        $n = Pricer::recalc($this->em, $plan);

        return ['plan' => $plan, 'result' => $n, 'packages' => $this->counts()];
    }

    /** @return string[] the rate / price / fare changes between the stored sheet and the submitted one */
    /** Flight numbers / timings and the Makkah - Madinah transport legs of a flight group. They never change the package view: they are copied to the voucher when a booking is confirmed. */
    private static function cleanTrip($t): array
    {
        $t = is_array($t) ? $t : [];
        $tm = fn($v) => preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', (string) $v) ? (string) $v : '';
        $up = fn($v, $n) => mb_substr(strtoupper(trim((string) $v)), 0, $n);
        $legs = [];

        foreach (is_array($t['legs'] ?? null) ? $t['legs'] : [] as $l) {
            if (!is_array($l) || trim((string) ($l['route'] ?? '')) === '') {
                continue;
            }

            $legs[] = ['route' => $up($l['route'], 60), 'vehicle' => $up($l['vehicle'] ?? '', 40), 'day' => max(0, min(60, (int) ($l['day'] ?? 0))), 'time' => $tm($l['time'] ?? '')];
        }

        $pair = function (string $al, string $fn, string $no) use ($up): array {
            $al = $up($al, 24);
            $fn = $up($fn, 40);

            if ($al === '' && $fn === '' && trim($no) !== '') {
                $a = [];
                $f = [];

                foreach (explode('/', strtoupper($no)) as $part) {
                    $part = trim($part);

                    if (preg_match('/^([A-Z0-9]{2})\s*(\d.*)$/', $part, $m)) {
                        $a[] = $m[1];
                        $f[] = $m[2];
                    } elseif ($part !== '') {
                        $a[] = '';
                        $f[] = $part;
                    }
                }

                $al = implode(' / ', array_filter($a, 'strlen'));
                $fn = implode(' / ', $f);
            }

            $ap = array_map('trim', explode('/', $al));
            $fp = array_map('trim', explode('/', $fn));
            $full = [];

            foreach ($fp as $i => $x) {
                $full[] = trim(($ap[$i] ?? ($ap[0] ?? '')) . ' ' . $x);
            }

            return [$al, $fn, $up(implode(' / ', array_filter($full, 'strlen')), 60)];
        };

        [$oal, $ofn, $ono] = $pair((string) ($t['outAl'] ?? ''), (string) ($t['outFn'] ?? ''), (string) ($t['outNo'] ?? ''));
        [$ial, $ifn, $ino] = $pair((string) ($t['inAl'] ?? ''), (string) ($t['inFn'] ?? ''), (string) ($t['inNo'] ?? ''));

        return ['outAl' => $oal, 'outFn' => $ofn, 'outNo' => $ono, 'outDep' => $tm($t['outDep'] ?? ''), 'outArr' => $tm($t['outArr'] ?? ''), 'outArrDay' => max(0, min(2, (int) ($t['outArrDay'] ?? 0))),
            'inAl' => $ial, 'inFn' => $ifn, 'inNo' => $ino, 'inDep' => $tm($t['inDep'] ?? ''), 'inArr' => $tm($t['inArr'] ?? ''), 'inArrDay' => max(0, min(2, (int) ($t['inArrDay'] ?? 0))), 'mkFirst' => max(0, min(60, (int) ($t['mkFirst'] ?? 0))), 'stay' => (string) ($t['stay'] ?? '') === 'MK' ? 'MK' : '', 'legs' => $legs];
    }

    /** Open per-room-type rates of a hotel (typed by hand; empty = room rate divided by the persons). */
    private static function open(array $h): array
    {
        $o = [];

        foreach (['dbl', 'tpl', 'qd', 'qn'] as $k) {
            if ((float) ($h[$k] ?? 0) > 0) {
                $o[$k] = (float) $h[$k];
            }
        }

        return $o;
    }

    /** Room types ticked for a hotel. Missing = Sharing, Double, Triple and Quad. */
    private static function cleanTypes($t): array
    {
        if (!is_array($t)) {
            return Pricer::DEFAULT_TYPES;
        }

        return array_values(array_intersect(['Sharing', 'Double', 'Triple', 'Quad', 'Quint'], $t));
    }

    private static function cleanNights($n): array
    {
        $o = [];

        foreach (is_array($n) ? $n : [] as $x) {
            if (is_array($x) && count($x) >= 2 && (int) $x[0] > 0 && (int) $x[1] > 0 && (int) $x[0] <= 60 && (int) $x[1] <= 60) {
                $o[(int) $x[0] . '+' . (int) $x[1]] = [(int) $x[0], (int) $x[1]];
            }
        }

        return array_values($o);
    }

    /** Price periods: effective (From) and close (To) date by out-bound date, each with its own R.O.E, visa, ziarat, add-on and hotel rates. */
    private function cleanPeriods($list, array $hotelIds): array
    {
        $out = [];

        foreach (is_array($list) ? $list : [] as $i => $p) {
            $n = 'Price period ' . ($i + 1) . ': ';
            $from = (string) ($p['from'] ?? '');
            $to = (string) ($p['to'] ?? '');

            if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $from) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) {
                throw new BadRequest($n . 'enter the effective date and the close date.');
            }

            if ($to < $from) {
                throw new BadRequest($n . 'the close date is before the effective date.');
            }

            $rates = [];

            foreach (['visa', 'roe', 'ziarat', 'transport', 'rounding', 'infant'] as $k) {
                $rates[$k] = (float) ($p['rates'][$k] ?? 0);
            }

            if ($rates['roe'] <= 1) {
                throw new BadRequest($n . 'enter the R.O.E.');
            }

            $hs = [];

            foreach ($p['hotels'] ?? [] as $h) {
                if (!isset($hotelIds[$h['id'] ?? ''])) {
                    continue;
                }

                $hs[] = ['id' => (string) $h['id'], 'room' => (float) ($h['room'] ?? 0), 'sharing' => (float) ($h['sharing'] ?? 0)] + self::open($h);
            }

            $out[] = ['id' => (string) ($p['id'] ?? bin2hex(random_bytes(5))), 'from' => $from, 'to' => $to, 'label' => mb_substr(trim((string) ($p['label'] ?? '')), 0, 60), 'rates' => $rates, 'hotels' => $hs];
        }

        usort($out, fn($a, $b) => strcmp($a['from'], $b['from']));

        for ($i = 1; $i < count($out); $i++) {
            if ($out[$i]['from'] <= $out[$i - 1]['to']) {
                throw new BadRequest('Two price periods overlap: ' . $out[$i - 1]['from'] . ' to ' . $out[$i - 1]['to'] . ' and ' . $out[$i]['from'] . ' to ' . $out[$i]['to'] . '. Change a date so each out-bound date belongs to one period.');
            }
        }

        return $out;
    }

    /** POST /UmrahPlan/ParseRates {fileName, data(base64), plan:{hotels,combos,rates}}: reads a rates workbook. Nothing is saved. */
    public function postActionParseRates(Request $request, Response $response): array
    {
        $this->check('edit');
        $b = json_decode(json_encode((array) $request->getParsedBody()), true) ?: [];
        $raw = base64_decode((string) ($b['data'] ?? ''), true);

        if (!$raw || strlen($raw) < 100) {
            throw new BadRequest('No file received.');
        }

        $tmp = tempnam(sys_get_temp_dir(), 'rts');
        file_put_contents($tmp, $raw);

        try {
            return \Espo\Custom\Classes\HotelKurki\Umrah\RatesParser::parse($tmp, is_array($b['plan'] ?? null) ? $b['plan'] : []);
        } catch (\Throwable $e) {
            throw new BadRequest($e->getMessage());
        } finally {
            @unlink($tmp);
        }
    }

    private function priceChanges(array $old, array $new): array
    {
        $out = [];

        $op = [];

        foreach ($old['periods'] ?? [] as $x) {
            $op[$x['id']] = $x;
        }

        foreach ($new['periods'] ?? [] as $x) {
            $t = 'Period ' . $x['from'] . ' to ' . $x['to'];
            $o = $op[$x['id']] ?? null;

            if (!$o) {
                $out[] = 'New price period ' . $x['from'] . ' to ' . $x['to'] . ' (R.O.E ' . $x['rates']['roe'] . ', add-on ' . $x['rates']['transport'] . ', ' . count($x['hotels']) . ' hotel rates)';
                continue;
            }

            if ($o['from'] !== $x['from'] || $o['to'] !== $x['to']) {
                $out[] = $t . ': dates were ' . $o['from'] . ' to ' . $o['to'];
            }

            foreach ($x['rates'] as $k => $v) {
                if ((float) ($o['rates'][$k] ?? 0) !== (float) $v) {
                    $out[] = $t . ' ' . $k . ': ' . ($o['rates'][$k] ?? 0) . '  →  ' . $v;
                }
            }

            $oh = [];

            foreach ($o['hotels'] ?? [] as $h) {
                $oh[$h['id']] = $h;
            }

            foreach ($x['hotels'] as $h) {
                foreach (['room', 'sharing', 'dbl', 'tpl', 'qd', 'qn'] as $k) {
                    if ((float) ($oh[$h['id']][$k] ?? 0) !== (float) ($h[$k] ?? 0)) {
                        $out[] = $t . ' hotel ' . $h['id'] . ' ' . $k . ': ' . ($oh[$h['id']][$k] ?? 0) . '  →  ' . ($h[$k] ?? 0);
                    }
                }
            }

            unset($op[$x['id']]);
        }

        foreach ($op as $x) {
            $out[] = 'Price period removed: ' . $x['from'] . ' to ' . $x['to'];
        }

        foreach (['roe' => 'R.O.E', 'visa' => 'Visa (SAR)', 'ziarat' => 'Ziarat (SAR)', 'transport' => 'Discount add-on', 'rounding' => 'Rounding', 'infant' => 'Infant'] as $k => $l) {
            $a = (float) ($old['rates'][$k] ?? 0);
            $b = (float) ($new['rates'][$k] ?? 0);

            if ($a !== $b) {
                $out[] = $l . ' rate: ' . $a . '  →  ' . $b;
            }
        }

        $oh = [];

        foreach ($old['hotels'] ?? [] as $h) {
            $oh[$h['id']] = $h;
        }

        foreach ($new['hotels'] ?? [] as $h) {
            $o = $oh[$h['id']] ?? null;

            if (!$o) {
                $out[] = 'New hotel ' . $h['name'] . ' (room ' . $h['room'] . ')';
                continue;
            }

            foreach (['room' => 'room rate', 'sharing' => 'sharing rate'] as $k => $l) {
                if ((float) $o[$k] !== (float) $h[$k]) {
                    $out[] = $h['name'] . ' ' . $l . ': ' . $o[$k] . '  →  ' . $h[$k];
                }
            }

            unset($oh[$h['id']]);
        }

        foreach ($oh as $h) {
            $out[] = 'Hotel removed: ' . $h['name'];
        }

        $og = [];

        foreach ($old['groups'] ?? [] as $g) {
            $og[$g['id']] = $g;
        }

        foreach ($new['groups'] ?? [] as $g) {
            $o = $og[$g['id']] ?? null;
            $t = ($g['sector'] ?? '') . ' ' . ($g['outDate'] ?? '');

            if (!$o) {
                $out[] = 'New flight group ' . $t . ' (fare ' . $g['fare'] . ')';
                continue;
            }

            foreach (['fare' => 'adult fare', 'childFare' => 'child fare', 'infantFare' => 'infant fare', 'seats' => 'seats'] as $k => $l) {
                if ((float) ($o[$k] ?? 0) !== (float) ($g[$k] ?? 0)) {
                    $out[] = 'Group ' . $t . ' ' . $l . ': ' . ($o[$k] ?? 0) . '  →  ' . ($g[$k] ?? 0);
                }
            }

            unset($og[$g['id']]);
        }

        foreach ($og as $g) {
            $out[] = 'Flight group removed: ' . ($g['sector'] ?? '') . ' ' . ($g['outDate'] ?? '');
        }

        return $out;
    }

    /** Flight numbers and timings (24 h) of a Manage Groups flight, one value per direction; connecting flights are joined with " / ". */
    private static function tripFromLegs(array $out, array $in): array
    {
        $side = function (array $legs): array {
            if (!$legs) {
                return ['', '', '', 0, '', ''];
            }

            $no = [];
            $al = [];
            $fn = [];

            foreach ($legs as $l) {
                $c = trim(strtoupper((string) ($l['flightCode'] ?? '')));
                $x = trim(strtoupper((string) ($l['flightNo'] ?? '')));
                $n = trim($c . ' ' . $x);

                if ($n !== '') {
                    $no[] = $n;
                    $al[] = $c;
                    $fn[] = $x;
                }
            }

            $tm = fn($v) => preg_match('/^([01]?\d|2[0-3]):([0-5]\d)/', (string) $v, $m) ? sprintf('%02d:%s', $m[1], $m[2]) : '';
            $f = $legs[0];
            $l = end($legs);
            $day = 0;

            if (!empty($f['depDate']) && !empty($l['arrDate'])) {
                $day = max(0, min(2, (int) round((strtotime((string) $l['arrDate']) - strtotime((string) $f['depDate'])) / 86400)));
            }

            return [implode(' / ', $no), $tm($f['depTime'] ?? ''), $tm($l['arrTime'] ?? ''), $day, implode(' / ', $al), implode(' / ', $fn)];
        };

        [$on, $od, $oa, $ox, $oal, $ofn] = $side($out);
        [$in_, $id, $ia, $ix, $ial, $ifn] = $side($in);

        return ['outAl' => $oal, 'outFn' => $ofn, 'outNo' => $on, 'outDep' => $od, 'outArr' => $oa, 'outArrDay' => $ox, 'inAl' => $ial, 'inFn' => $ifn, 'inNo' => $in_, 'inDep' => $id, 'inArr' => $ia, 'inArrDay' => $ix];
    }

    /** Fills the empty flight fields of a group row from its Manage Groups flight; what was typed by hand is kept. */
    private function fillTrip(array $row, $air): array
    {
        if (!$air) {
            return $row;
        }

        $t = self::cleanTrip($row['trip'] ?? []);

        foreach (self::tripFromLegs(self::legsOf($air->get('outbound')), self::legsOf($air->get('inbound'))) as $k => $v) {
            if (empty($t[$k]) && $v !== '' && $v !== 0) {
                $t[$k] = $v;
            }
        }

        $row['trip'] = $t;

        return $row;
    }

    private static function legsOf($j): array
    {
        $a = is_string($j) ? json_decode($j, true) : $j;
        $o = [];

        foreach (is_array($a) ? $a : [] as $leg) {
            if (is_array($leg) && isset($leg['depCode'])) {
                $o[] = $leg;
            }
        }

        return $o;
    }

    private function openedOf(string $id): int
    {
        $n = 0;

        foreach ($this->em->getRDBRepository('CSeatLot')->where(['groupId' => $id])->find() as $l) {
            $n += (int) $l->get('seatsOpened');
        }

        return $n;
    }

    /** All Manage Groups flights with their seat split: opened for Manage Groups, reserved for Umrah, pending. */
    public function getActionGroups(Request $request, Response $response): array
    {
        $this->check('read');
        $rows = [];

        foreach ($this->em->getRDBRepository('CAirGroup')->order('departureDate')->find() as $g) {
            $out = self::legsOf($g->get('outbound'));
            $in = self::legsOf($g->get('inbound'));
            $codes = [];

            foreach (array_merge($out, $in) as $i => $l) {
                if (!$codes) {
                    $codes[] = $l['depCode'];
                }

                $codes[] = $l['destCode'] ?? '';
            }

            $total = (int) $g->get('totalSeats');
            $open = $this->openedOf($g->getId());
            $umrah = (int) $g->get('umrahSeats');
            $air = $g->get('airlineId') ? $this->em->getEntityById('CFlight', $g->get('airlineId')) : null;
            $last = $in ? end($in) : ($out ? end($out) : []);

            $rows[] = ['id' => $g->getId(), 'groupNo' => (string) $g->get('name'), 'airline' => $air ? (string) $air->get('name') : '', 'pnr' => (string) $g->get('pnr'), 'sector' => implode('-', $codes),
                'outDate' => $out ? (string) ($out[0]['depDate'] ?? '') : (string) $g->get('departureDate'), 'inDate' => (string) ($last['arrDate'] ?? ''), 'total' => $total, 'open' => $open, 'umrah' => $umrah,
                'booked' => (int) $g->get('seatsBooked'), 'pending' => max($total - $open - $umrah, 0), 'status' => (string) $g->get('status')];
        }

        return ['groups' => $rows];
    }

    /** Reserve (or release) seats of a Manage Groups flight for Umrah and mirror them as a row of the Umrah flight groups. */
    public function postActionReserve(Request $request, Response $response): array
    {
        $this->check('edit');
        $b = json_decode(json_encode((array) $request->getParsedBody()), true);
        $g = $this->em->getEntityById('CAirGroup', (string) ($b['id'] ?? ''));

        if (!$g) {
            throw new BadRequest('Group not found.');
        }

        $seats = max(0, (int) ($b['seats'] ?? 0));
        $total = (int) $g->get('totalSeats');
        $open = $this->openedOf($g->getId());

        if ($seats > $total - $open) {
            throw new BadRequest('Only ' . max($total - $open, 0) . ' seat(s) are free to reserve: ' . $open . ' are already open for Manage Groups.');
        }

        $g->set('umrahSeats', $seats);
        $this->em->saveEntity($g, ['skipHooks' => true, 'silent' => true]);

        $plan = Pricer::load($this->em);
        $plan['groups'] = $plan['groups'] ?? [];
        $idx = null;

        foreach ($plan['groups'] as $i => $r) {
            if (($r['airGroupId'] ?? '') === $g->getId()) {
                $idx = $i;
            }
        }

        if ($seats <= 0) {
            if ($idx !== null) {
                array_splice($plan['groups'], $idx, 1);
            }
        } else {
            $out = self::legsOf($g->get('outbound'));
            $in = self::legsOf($g->get('inbound'));
            $codes = [];

            foreach (array_merge($out, $in) as $l) {
                if (!$codes) {
                    $codes[] = $l['depCode'];
                }

                $codes[] = $l['destCode'] ?? '';
            }

            $last = $in ? end($in) : [];
            $old = $idx !== null ? $plan['groups'][$idx] : [];
            $row = array_merge(['id' => bin2hex(random_bytes(5)), 'fare' => (float) $g->get('purchasePrice'), 'childFare' => 0, 'infantFare' => 0, 'openSeats' => 0, 'mkNights' => 0, 'mdNights' => 0, 'trip' => [], 'baggage' => strtoupper((string) ($out[0]['baggage'] ?? ''))], $old);
            $row['airGroupId'] = $g->getId();
            $row['airlineId'] = (string) $g->get('airlineId');
            $row['pnr'] = strtoupper((string) $g->get('pnr'));
            $row['sector'] = strtoupper(implode('-', $codes));
            $row['outDate'] = (string) ($out[0]['depDate'] ?? $g->get('departureDate'));
            $row['inDate'] = (string) ($last['arrDate'] ?? '');
            $row['seats'] = $seats;
            $row['openSeats'] = min((int) $row['openSeats'], $seats);
            $row['status'] = $row['openSeats'] > 0 ? 'Opened' : 'Unopened';
            $row = $this->fillTrip($row, $g);

            if ($idx !== null) {
                $plan['groups'][$idx] = $row;
            } else {
                $plan['groups'][] = $row;
            }
        }

        Pricer::store($this->em, $plan);
        Pricer::recalc($this->em, $plan);
        (new \Espo\Custom\Classes\HotelKurki\SeatSync($this->em))->group($g->getId());

        return ['ok' => true];
    }

    /** Re-counts the seats and the Opened / Unopened status of every Manage Groups flight. */
    public function getActionResync(Request $request, Response $response): array
    {
        $this->check('edit');
        $sync = new \Espo\Custom\Classes\HotelKurki\SeatSync($this->em);
        $n = 0;

        foreach ($this->em->getRDBRepository('CAirGroup')->select(['id'])->find() as $g) {
            $sync->group($g->getId());
            $n++;
        }

        return ['groups' => $n];
    }

    /** Permanently deletes the Umrah packages of one flight group (id) or of all groups (all=true). Packages that already have a booking are kept. */
    public function postActionDeletePackages(Request $request, Response $response): array
    {
        $this->check('delete');
        $b = json_decode(json_encode((array) $request->getParsedBody()), true);
        $all = !empty($b['all']);
        $gid = (string) ($b['id'] ?? '');

        if (!$all && $gid === '') {
            throw new BadRequest('Nothing selected.');
        }

        $plan = Pricer::load($this->em);
        $repo = $this->em->getRDBRepository('CPackage');
        $deleted = 0;
        $kept = 0;
        $keepGroups = [];
        $dropIds = [];

        foreach ($repo->where(['umrahKey!=' => null])->find() as $p) {
            $key = (string) $p->get('umrahKey');
            $g = explode('|', $key)[0];

            if ($key === '' || (!$all && $g !== $gid)) {
                continue;
            }

            $booked = $this->em->getRDBRepository('CPackageBooking')->where(['packageId' => $p->getId()])->count() > 0;

            if ($booked || $p->get('status') === 'Sold') {
                $kept++;
                $keepGroups[$g] = 1;
                continue;
            }

            foreach ($this->em->getRDBRepository('CPackageLot')->where(['packageId' => $p->getId()])->find() as $l) {
                $this->em->getRDBRepository('CPackageLot')->deleteFromDb($l->getId());
            }

            $repo->deleteFromDb($p->getId());
            $deleted++;
        }

        $rows = [];
        $sync = new \Espo\Custom\Classes\HotelKurki\SeatSync($this->em);

        foreach ($plan['groups'] ?? [] as $r) {
            $mine = $all || (string) ($r['id'] ?? '') === $gid;

            if (!$mine || isset($keepGroups[(string) ($r['id'] ?? '')])) {
                $rows[] = $r;
                continue;
            }

            if (!empty($r['airGroupId'])) {
                $ag = $this->em->getEntityById('CAirGroup', (string) $r['airGroupId']);

                if ($ag) {
                    $ag->set('umrahSeats', 0);
                    $this->em->saveEntity($ag, ['skipHooks' => true, 'silent' => true]);
                    $sync->group($ag->getId());
                }
            }
        }

        $plan['groups'] = $rows;
        Pricer::store($this->em, $plan);

        return ['deleted' => $deleted, 'kept' => $kept, 'packages' => $this->counts(), 'plan' => $plan];
    }

    /** HKMON75: live API flights month by month. One flight = one airline + one outbound + one return; its seats are counted once, however many hotel options it has. */
    public function getActionApiMonths(Request $request, Response $response): array
    {
        $this->check('read');
        $tz = new \DateTimeZone('Asia/Karachi');
        $fl = [];

        foreach ($this->em->getRDBRepository('CPackage')->select(['departureDate', 'totalSeats', 'seatsBooked', 'airlineId', 'outbound', 'inbound', 'modifiedAt'])->where(['umrahKey*' => 'API|%'])->find() as $p) {
            $k = $p->get('airlineId') . '|' . $p->get('outbound') . '|' . $p->get('inbound');
            $o = $fl[$k] ?? ['month' => substr((string) $p->get('departureDate'), 0, 7), 'seats' => 0, 'sold' => 0, 'changed' => ''];
            $o['seats'] = max($o['seats'], (int) $p->get('totalSeats'));
            $o['sold'] = max($o['sold'], (int) $p->get('seatsBooked'));
            $t = (string) $p->get('modifiedAt');
            if ($t > $o['changed']) { $o['changed'] = $t; }
            $fl[$k] = $o;
        }

        $m = [];

        foreach ($fl as $f) {
            if ($f['month'] === '') { continue; }

            $o = $m[$f['month']] ?? ['month' => $f['month'], 'flights' => 0, 'seats' => 0, 'sold' => 0, 'left' => 0, 'changed' => ''];
            $o['flights']++;
            $o['seats'] += $f['seats'];
            $o['sold'] += $f['sold'];
            $o['left'] += max(0, $f['seats'] - $f['sold']);
            if ($f['changed'] > $o['changed']) { $o['changed'] = $f['changed']; }
            $m[$f['month']] = $o;
        }

        ksort($m);

        foreach ($m as &$o) {
            $o['changed'] = $o['changed'] ? (new \DateTime($o['changed'], new \DateTimeZone('UTC')))->setTimezone($tz)->format('Y-m-d H:i') : '';
        }

        return ['months' => array_values($m)];
    }

    public function getActionApiStatus(Request $request, Response $response): array
    {
        $this->check('read');

        return \Espo\Custom\Classes\HotelKurki\Umrah\ApiSync::status();
    }

    /** Sync now. dry=true only shows what would change. */
    public function postActionApiSync(Request $request, Response $response): array
    {
        $this->check('edit');
        $b = json_decode(json_encode((array) $request->getParsedBody()), true);

        try {
            $r = \Espo\Custom\Classes\HotelKurki\Umrah\ApiSync::run($this->em, !empty($b['dry']));
        } catch (\Throwable $e) {
            throw new BadRequest($e->getMessage());
        }

        return ['result' => $r, 'status' => \Espo\Custom\Classes\HotelKurki\Umrah\ApiSync::status(), 'packages' => $this->counts()];
    }

    /** Switch the package source: live API (on) or the sheet (off). */
    public function postActionApiMode(Request $request, Response $response): array
    {
        $this->check('edit');
        $b = json_decode(json_encode((array) $request->getParsedBody()), true);

        try {
            \Espo\Custom\Classes\HotelKurki\Umrah\ApiSync::mode($this->em, !empty($b['on']));
        } catch (\Throwable $e) {
            throw new BadRequest($e->getMessage());
        }

        return ['status' => \Espo\Custom\Classes\HotelKurki\Umrah\ApiSync::status(), 'packages' => $this->counts()];
    }
}
