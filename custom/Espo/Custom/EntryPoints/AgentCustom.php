<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\InjectableFactory;
use Espo\Custom\Classes\HotelKurki\Umrah\CustomRates;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * The website's "Create custom package", for a signed-in agent inside the portal (P127).
 *   GET  ?entryPoint=agentCustom                       open flights and hotels (same as the website)
 *   GET  ?entryPoint=agentCustom&cards=1&gid&s&room    per-person stay prices
 *   GET  ?entryPoint=agentCustom&quote=1&gid&s&room&tr the live price
 *   POST ?entryPoint=agentCustom (JSON)                the booking: a Pending voucher under the agent's own account
 * Prices use the agent's own rates. Portal users are always their own agent; office staff may pass agent=NAME.
 */
class AgentCustom implements EntryPoint
{
    public static bool $authRequired = true;
    public static bool $notStrictAuth = false;

    public function __construct(private InjectableFactory $factory, private EntityManager $em, private User $user) {}

    private function out(Response $r, int $code, array $a, bool $cache = false): void
    {
        $r->setStatus($code);
        $r->setHeader('Content-Type', 'application/json');
        $r->setHeader('Cache-Control', 'private, no-store');
        $r->writeBody(json_encode($a));
    }

    private static function clean(mixed $v, int $max): string
    {
        $v = trim(strip_tags((string) $v));
        $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';

        return mb_substr($v, 0, $max);
    }

    /** @return array{0:string,1:string,2:?string}|null agent name, agent id, account id */
    private function agent(?string $asked): ?array
    {
        $ta = null;

        if ($this->user->isPortal()) {
            $acc = $this->user->get('accountId');

            if (!$acc) {
                $ids = $this->user->getLinkMultipleIdList('accounts');
                $acc = $ids[0] ?? null;
            }

            if ($acc) {
                $ta = $this->em->getRDBRepository('CTravelAgent')->where(['accountId' => $acc])->findOne();
            }
        } elseif ($asked) {
            $ta = $this->em->getRDBRepository('CTravelAgent')->where(['name' => $asked])->findOne();
        }

        return $ta ? [(string) $ta->get('name'), (string) $ta->getId(), $ta->get('accountId') ? (string) $ta->get('accountId') : null] : null;
    }

    public function run(Request $request, Response $response): void
    {
        $g = fn (string $k) => (string) ($request->getQueryParam($k) ?? '');
        $isPost = strtoupper($request->getMethod()) === 'POST';
        $b = [];

        if ($isPost) {
            $b = $request->getParsedBody();
            $b = is_object($b) ? json_decode(json_encode($b), true) : (is_array($b) ? $b : []);
        }

        $ag = $this->agent($isPost ? ($b['agent'] ?? null) : $g('agent'));

        if (!$ag) {
            $this->out($response, 403, ['ok' => false, 'message' => 'Your agent account was not found. Please contact the office.']);

            return;
        }

        try {
            $cr = (new CustomRates($this->em, $this->factory))->forAgent($ag[0], $ag[1], $ag[2]);

            if ($isPost) {
                $this->book($response, $cr, $ag, $b);

                return;
            }

            if ($g('quote') !== '') {
                $out = $cr->quoteForSite(['gid' => $g('gid'), 'segs' => $g('s'), 'room' => $g('room'), 'tr' => $g('tr'), 'tx' => $g('tx'), 'a' => $g('a') ?: 1, 'c' => $g('c'), 'i' => $g('i'), 'gender' => 'M']);
            } elseif ($g('cards') !== '') {
                $out = $cr->cards($g('gid'), $g('s'), $g('room'));
            } else {
                $out = $cr->catalog();
            }
        } catch (\Throwable $e) {
            $out = ['groups' => [], 'mk' => [], 'md' => [], 'ok' => false, 'message' => 'Prices are not available right now. Please try again.'];
        }

        $this->out($response, 200, $out);
    }

    private function book(Response $response, CustomRates $cr, array $ag, array $b): void
    {
        $room = (string) ($b['room'] ?? '');
        $a = max(0, min(30, (int) ($b['a'] ?? 0)));
        $c = max(0, min(30, (int) ($b['c'] ?? 0)));
        $i = max(0, min(30, (int) ($b['i'] ?? 0)));
        $pax = is_array($b['pax'] ?? null) ? array_values($b['pax']) : [];
        $cu = is_array($b['custom'] ?? null) ? $b['custom'] : null;
        $notes = self::clean($b['notes'] ?? '', 400);
        $contact = self::clean($b['name'] ?? '', 100) . ' | ' . self::clean($b['phone'] ?? '', 40) . ' | ' . self::clean($b['email'] ?? '', 120);

        if (!$cu || $a < 1 || $i > $a || !in_array($room, ['Sharing', 'Quad', 'Triple', 'Double', 'Quint'], true) || count($pax) !== $a + $c + $i) {
            $this->out($response, 400, ['ok' => false, 'message' => 'Please fill every traveller detail.']);

            return;
        }

        $f0 = is_array($pax[0] ?? null) ? $pax[0] : [];
        $cq = $cr->price(['gid' => $cu['gid'] ?? '', 'segs' => $cu['segs'] ?? '', 'room' => $room, 'tr' => (string) ($cu['tr'] ?? ''), 'tx' => (string) ($cu['tx'] ?? ''), 'a' => $a, 'c' => $c, 'i' => $i, 'gender' => ($f0['sex'] ?? 'M') === 'F' ? 'F' : 'M']);

        if (empty($cq['ok'])) {
            $this->out($response, 400, ['ok' => false, 'message' => (string) ($cq['message'] ?? 'Please check your package.')]);

            return;
        }

        $left = $cq['group']['openSeats'] ?? null;

        if ($left !== null && $a + $c > (int) $left) {
            $this->out($response, 400, ['ok' => false, 'message' => 'Only ' . (int) $left . ' seats are left on this flight.']);

            return;
        }

        $dep = date_create((string) $cq['group']['outDate']);
        $minExp = (clone $dep)->modify('+6 months');
        $rows = [];

        foreach ($pax as $k => $v) {
            $v = is_array($v) ? $v : [];
            $kind = $k < $a ? 'Adult' : ($k < $a + $c ? 'Child' : 'Infant');
            $gn = strtoupper(self::clean($v['gn'] ?? '', 60));
            $sn = strtoupper(self::clean($v['sn'] ?? '', 60));
            $pp = strtoupper(preg_replace('/\s+/', '', self::clean($v['pp'] ?? '', 20)) ?? '');
            $sx = (string) ($v['sex'] ?? '');
            $db = date_create_from_format('!Y-m-d', (string) ($v['dob'] ?? ''));
            $ex = date_create_from_format('!Y-m-d', (string) ($v['ex'] ?? ''));
            $err = null;

            if (!preg_match("/^[A-Z][A-Z '\-]*$/", $gn) || !preg_match("/^[A-Z][A-Z '\-]*$/", $sn)) {
                $err = 'given name and surname';
            } elseif ($sx !== 'M' && $sx !== 'F') {
                $err = 'gender';
            } elseif (!preg_match('/^[A-Z0-9]{6,12}$/', $pp)) {
                $err = 'passport number';
            } elseif (!$db || $db > date_create('now')) {
                $err = 'date of birth';
            } elseif (!$ex) {
                $err = 'passport expiry';
            } elseif ($ex < $minExp) {
                $err = 'passport expiry (must be valid at least 6 months after travel)';
            } else {
                $age = $db->diff($dep)->y;

                if (($kind === 'Adult' && $age < 12) || ($kind === 'Child' && ($age < 2 || $age > 11)) || ($kind === 'Infant' && $age > 1)) {
                    $err = 'date of birth (does not match ' . strtolower($kind) . ')';
                }
            }

            if ($err) {
                $this->out($response, 400, ['ok' => false, 'message' => 'Traveller ' . ($k + 1) . ': please check the ' . $err . '.']);

                return;
            }

            $rows[] = ['type' => $kind, 'gn' => $gn, 'sn' => $sn, 'sex' => $sx, 'pp' => $pp];
        }

        $ref = 'PC-' . date('ymd') . '-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 5));
        $vid = '';

        try {
            [$vid, $vno] = $cr->createVoucher($cq, $rows, $ref, 'Agent: ' . $ag[0] . ' | ' . $contact . "\nNotes: " . $notes);
            $cr->flightCharges($vid, $cq);
        } catch (\Throwable $e) {
            $this->out($response, 500, ['ok' => false, 'message' => $vid !== '' ? 'The voucher was created (' . $vno . ') but the flight charge could not be added. Please tell the office.' : 'The voucher could not be created. Please try again or tell the office.']);

            return;
        }

        $this->out($response, 200, ['ok' => true, 'ref' => $ref, 'voucherId' => $vid, 'voucherNo' => $vno, 'total' => (float) $cq['total']]);
    }
}
