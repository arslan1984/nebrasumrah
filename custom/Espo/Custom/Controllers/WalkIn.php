<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\Custom\Classes\HotelKurki\HotelFallback;
use Espo\Custom\Classes\HotelKurki\HouseHotels;
use Espo\Custom\Classes\HotelKurki\KsaAccess;
use Espo\Custom\Classes\HotelKurki\RoomOccupancy;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Walk-in Booking (hotel direct check-in). One Travel-Voucher-engine voucher per walk-in, own number series HV-00001,
 * paid in SAR in the system. 8 slots (4 Makkah + 4 Madinah); a login is tied to one slot, administrators see all.
 *
 *  GET  WalkIn/Slots                       slots + the ones this login may use
 *  GET  WalkIn/Free  hotelId,in,out,beds   rooms free for the stay
 *  GET  WalkIn/Rate  hotelId,in,out,type,meal   rate card selling rate (SAR per room per night)
 *  POST WalkIn/Create                      makes the HV voucher + hotel line + guests + receipt (+ approval request)
 *  GET  WalkIn/List  date?                 today's walk-ins of the slot
 *  POST WalkIn/Assign {userId, slot}       admin: tie a login to a slot
 */
class WalkIn
{
    /** id => [city, [hotel names, first = primary, others = alternate when the first is full], free choice among similar hotels] */
    public const SLOTS = [
        'mk1' => ['Makkah', ['WEDAM SIX', 'WHITE LION'], false],
        'mk2' => ['Makkah', ['JEDDAH KHALIL', 'MASARAT KHALIL'], false],
        'mk3' => ['Makkah', ['NADA HIJRA', 'MASARAT GOLDEN'], false],
        'mk4' => ['Makkah', ['MASARAT GOLDEN'], false],
        'md1' => ['Madinah', ['QADAT AL DYAFAH', 'HAMOUDA NEBRAS GOLDEN'], false],
        'md2' => ['Madinah', ['HAMOUDA AL MASI'], false],
        'md3' => ['Madinah', ['HAMOUDA NEBRAS 1&2 (OLD BURJ HAKEEM)'], false],
        'md4' => ['Madinah', ['MARKAZIA'], true],
    ];

    public function __construct(
        private EntityManager $em,
        private Acl $acl,
        private User $user,
        private RoomService $rooms,
        private HotelFallback $fallback,
        private AgentLedger $ledger
    ) {}

    private static function file(): string
    {
        return dirname(__DIR__, 4) . '/data/walkin-users.json';
    }

    private static function map(): array
    {
        $j = @file_get_contents(self::file());
        $m = $j ? json_decode($j, true) : [];

        return is_array($m) ? $m : [];
    }

    private static function hfile(): string
    {
        return dirname(__DIR__, 4) . '/data/walkin-slots.json';
    }

    private static function hmap(): array
    {
        $j = @file_get_contents(self::hfile());
        $m = $j ? json_decode($j, true) : [];

        return is_array($m) ? $m : [];
    }

    private function guard(): void
    {
        if ($this->user->isAdmin() || $this->acl->checkScope('CHotelVoucher', 'create')) {
            return;
        }

        /* the KSA team uses it from the staff app when the Walk-in screen is given to the login */
        if (!KsaAccess::may($this->em, $this->user) || !KsaAccess::allows($this->user, ['wlk'])) {
            throw new Forbidden();
        }
    }

    /** Slot ids this login may use. */
    private function mine(): array
    {
        if ($this->user->isAdmin()) {
            return array_keys(self::SLOTS);
        }

        $s = self::map()[$this->user->getId()] ?? '';

        return isset(self::SLOTS[$s]) ? [$s] : [];
    }

    private static function norm(string $s): string
    {
        return preg_replace('/[^A-Z0-9]/', '', strtoupper($s));
    }

    private function hotelByName(string $name): ?array
    {
        $want = self::norm($name);

        foreach ($this->em->getRDBRepository('CHotel')->order('name')->find() as $h) {
            if (self::norm((string) $h->get('name')) === $want) {
                return ['id' => $h->getId(), 'name' => (string) $h->get('name')];
            }
        }

        foreach ($this->em->getRDBRepository('CHotel')->order('name')->find() as $h) {
            $n = self::norm((string) $h->get('name'));

            if ($want !== '' && (str_contains($n, $want) || str_contains($want, $n)) && $n !== '') {
                return ['id' => $h->getId(), 'name' => (string) $h->get('name')];
            }
        }

        return null;
    }

    public function getActionSlots(Request $request, Response $response): array
    {
        $this->guard();

        $mine = $this->mine();
        $slots = [];

        $over = self::hmap();

        foreach (self::SLOTS as $id => [$city, $names, $any]) {
            $hotels = [];

            if (!empty($over[$id]) && is_array($over[$id])) {
                foreach ($over[$id] as $hid) {
                    $h = $this->em->getEntityById('CHotel', (string) $hid);

                    if ($h) {
                        $hotels[] = ['label' => (string) $h->get('name'), 'id' => $h->getId(), 'name' => (string) $h->get('name')];
                    }
                }
            } else {
                $seen = [];

                foreach ($names as $n) {
                    $h = $this->hotelByName($n);

                    if ($h && isset($seen[$h['id']])) {
                        continue; // two names of the same hotel record
                    }

                    if ($h) {
                        $seen[$h['id']] = 1;
                    }

                    $hotels[] = ['label' => $n, 'id' => $h['id'] ?? '', 'name' => $h['name'] ?? ''];
                }
            }

            $slots[] = ['id' => $id, 'city' => $city, 'any' => $any, 'hotels' => $hotels, 'mine' => in_array($id, $mine, true), 'custom' => !empty($over[$id]), 'wanted' => implode(' / ', $names)];
        }

        $users = [];

        if ($this->user->isAdmin()) {
            $map = self::map();

            foreach ($this->em->getRDBRepository('User')->where(['isActive' => true, 'type' => ['regular', 'admin']])->order('userName')->find() as $u) {
                $users[] = ['id' => $u->getId(), 'name' => (string) ($u->get('name') ?: $u->get('userName')), 'slot' => $map[$u->getId()] ?? ''];
            }
        }

        $all = [];

        if ($this->user->isAdmin()) {
            foreach ($this->em->getRDBRepository('CHotel')->order('name')->find() as $h) {
                $all[] = ['id' => $h->getId(), 'name' => (string) $h->get('name')];
            }
        }

        return ['slots' => $slots, 'admin' => $this->user->isAdmin(), 'users' => $users, 'allHotels' => $all];
    }

    /** Hotels of the same city that are not in the slot (for the SIMILAR choice). */
    public function getActionSimilar(Request $request, Response $response): array
    {
        $this->guard();

        $slot = self::SLOTS[(string) $request->getQueryParam('slot')] ?? null;
        $out = [];

        if ($slot) {
            foreach ($this->em->getRDBRepository('CHotel')->order('name')->find() as $h) {
                if (RoomOccupancy::cityOf((string) $h->get('city'), (string) $h->get('name')) === $slot[0] && HouseHotels::isHouse($this->em, $h->getId())) {
                    $out[] = ['id' => $h->getId(), 'name' => (string) $h->get('name')];
                }
            }
        }

        return ['hotels' => $out];
    }

    public function getActionFree(Request $request, Response $response): array
    {
        $this->guard();

        [$hotelId, $in, $out, $beds] = [(string) $request->getQueryParam('hotelId'), (string) $request->getQueryParam('in'), (string) $request->getQueryParam('out'), max(1, (int) $request->getQueryParam('beds'))];
        $free = $hotelId !== '' ? $this->rooms->suggest($hotelId, $in, $out, $beds) : [];

        return ['free' => count($free) > 0, 'rooms' => array_map(fn($r) => (string) $r->get('roomNumber'), $free)];
    }

    public function getActionRate(Request $request, Response $response): array
    {
        $this->guard();

        $v = $this->em->getNewEntity('CHotelVoucher');
        $v->set(['agentName' => AgentLedger::DIRECT, 'sellCurrency' => 'SAR', 'packageName' => 'Only Accommodation']);
        $rate = $this->fallback->sellingRate($v, (string) $request->getQueryParam('hotelId'), (string) $request->getQueryParam('in'), (string) $request->getQueryParam('out'), (string) $request->getQueryParam('type'), (string) $request->getQueryParam('meal'), 'SAR');

        return ['rate' => $rate];
    }

    public function postActionCreate(Request $request, Response $response): array
    {
        $this->guard();

        $d = json_decode(json_encode((array) $request->getParsedBody()), true) ?: [];
        $slotId = (string) ($d['slot'] ?? '');

        if (!isset(self::SLOTS[$slotId]) || !in_array($slotId, $this->mine(), true)) {
            throw new Forbidden('This login is not allowed to book for this hotel.');
        }

        $in = (string) ($d['checkIn'] ?? date('Y-m-d'));
        $out = (string) ($d['checkOut'] ?? '');
        $guests = array_values(array_filter((array) ($d['guests'] ?? []), fn($g) => is_array($g) && trim((string) ($g['name'] ?? '')) !== ''));
        $hotelId = (string) ($d['hotelId'] ?? '');
        $hotel = $this->em->getEntityById('CHotel', $hotelId);

        if (!$hotel) {
            throw new BadRequest('Choose the hotel.');
        }

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $in) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $out) || $out <= $in) {
            throw new BadRequest('Check-out must be after check-in.');
        }

        if (!$guests) {
            throw new BadRequest('Add at least one guest (name and passport).');
        }

        $beds = count($guests);
        $free = $this->rooms->suggest($hotelId, $in, $out, $beds);

        if (!$free) {
            throw new BadRequest('NO SPACE (HOTEL FULL): no free room for ' . $beds . ' guest(s) in ' . $hotel->get('name') . ' on these dates.');
        }

        $nights = (int) round((strtotime($out) - strtotime($in)) / 86400);
        $rooms = max(1, (int) ($d['rooms'] ?? count($free)));
        $meal = in_array(($d['meal'] ?? ''), ['RO', 'BB', 'HB', 'FB'], true) ? $d['meal'] : 'RO';
        $type = (string) ($d['roomType'] ?? '');

        $probe = $this->em->getNewEntity('CHotelVoucher');
        $probe->set(['agentName' => AgentLedger::DIRECT, 'sellCurrency' => 'SAR', 'packageName' => 'Only Accommodation']);
        $cardRate = $this->fallback->sellingRate($probe, $hotelId, $in, $out, $type, $meal, 'SAR');

        $mode = ($d['priceMode'] ?? 'rate') === 'special' ? 'special' : 'rate';
        $asked = (float) ($d['price'] ?? 0);
        $discount = max(0.0, (float) ($d['discount'] ?? 0));
        $needApproval = false;
        $rate = (float) ($cardRate ?? 0);

        if ($mode === 'special' || $discount > 0 || $cardRate === null) {
            $needApproval = true;
            $asked = $mode === 'special' && $asked > 0 ? $asked : max(0.0, $rate - $discount);

            if ($asked <= 0) {
                throw new BadRequest('Enter the price per room per night (no rate card price was found).');
            }
        }

        $row = [
            'hotelId' => $hotelId, 'hotelName' => (string) $hotel->get('name'), 'city' => RoomOccupancy::cityOf((string) $hotel->get('city'), (string) $hotel->get('name')),
            'meal' => $meal, 'roomType' => $type, 'rooms' => $rooms, 'beds' => $beds, 'checkIn' => $in, 'checkOut' => $out,
            // a price waiting for approval is charged as asked (so the invoice matches the cash taken); rejected = back to the rate card
            'rateSelling' => $needApproval ? $asked : ($rate > 0 ? $rate : ''), 'rateBuying' => '',
        ];

        $mut = [];

        foreach ($guests as $i => $g) {
            $mut[] = [
                'name' => strtoupper(trim((string) $g['name'])), 'passport' => strtoupper(trim((string) ($g['passport'] ?? ''))),
                'paxType' => in_array(($g['paxType'] ?? ''), ['Adult', 'Child', 'Infant'], true) ? $g['paxType'] : 'Adult',
                'bed' => 'Yes', 'head' => $i === 0, 'nationality' => strtoupper((string) ($g['nationality'] ?? '')),
                'dob' => (string) ($g['dob'] ?? ''), 'gender' => strtoupper((string) ($g['gender'] ?? '')), 'expiry' => (string) ($g['expiry'] ?? ''),
            ];
        }

        $note = ((string) ($d['alternate'] ?? '') === '1') ? 'NO SPACE (HOTEL FULL) IN ' . strtoupper((string) ($d['fromHotel'] ?? '')) . ' - MOVED TO ' . strtoupper((string) $hotel->get('name')) . '. ' : '';

        $v = $this->em->getNewEntity('CHotelVoucher');
        $v->set([
            'name' => $this->nextHv(), 'walkIn' => true, 'walkInSlot' => $slotId,
            'agentName' => AgentLedger::DIRECT, 'packageName' => 'Only Accommodation', 'sellCurrency' => 'SAR', 'buyCurrency' => 'SAR',
            'voucherDate' => date('Y-m-d'), 'status' => 'Approved',
            'accommodation' => json_encode([$row], JSON_UNESCAPED_UNICODE), 'mutamers' => json_encode($mut, JSON_UNESCAPED_UNICODE),
            'walkInVisaNo' => trim((string) ($d['visaNo'] ?? '')), 'walkInEntryDate' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) ($d['entryDate'] ?? '')) ? $d['entryDate'] : null,
            'walkInPhone' => trim((string) ($d['phone'] ?? '')),
            'walkInPriceStatus' => $needApproval ? 'Pending' : 'Rate Card',
            'specialInstructions' => strtoupper($note . trim((string) ($d['remarks'] ?? ''))),
        ]);
        $this->em->saveEntity($v);

        $v = $this->em->getEntityById('CHotelVoucher', $v->getId());

        if ($needApproval) {
            $this->em->createEntity('CChangeRequest', [
                'name' => 'WALK-IN PRICE ' . $v->get('name') . ' - ' . $hotel->get('name'),
                'status' => 'Pending', 'requester' => (string) ($this->user->get('name') ?: $this->user->get('userName')), 'requesterId' => $this->user->getId(),
                'level' => 'Sub Admin', 'action' => 'Update', 'targetType' => 'WalkInPrice', 'targetLabel' => 'Walk-in Price', 'targetId' => $v->getId(), 'targetName' => (string) $v->get('name'),
                'reason' => $discount > 0 ? 'DISCOUNT ' . $discount . ' SAR / ROOM / NIGHT' : ($mode === 'special' ? 'SPECIAL PRICE' : 'NO RATE CARD PRICE'),
                'details' => 'RATE CARD: ' . ($cardRate === null ? 'NONE' : $cardRate) . ' SAR | ASKED: ' . $asked . ' SAR PER ROOM PER NIGHT | ' . $rooms . ' ROOM(S) x ' . $nights . ' NIGHT(S)',
                'payload' => json_encode(['voucherId' => $v->getId(), 'rate' => $asked, 'cardRate' => $cardRate]),
            ]);

            foreach ($this->em->getRDBRepository('User')->where(['type' => 'admin', 'isActive' => true])->find() as $a) {
                $this->em->createEntity('Notification', ['type' => 'Message', 'userId' => $a->getId(), 'message' => 'WALK-IN PRICE APPROVAL NEEDED: ' . $v->get('name') . ' - ' . $hotel->get('name') . ' - ASKED ' . $asked . ' SAR']);
            }
        }

        $cash = max(0.0, (float) ($d['cash'] ?? 0));
        $card = max(0.0, (float) ($d['card'] ?? 0));

        foreach ([['Cash', $cash], ['Card', $card]] as [$method, $amt]) {
            if ($amt > 0) {
                $this->em->createEntity('CPayment', [
                    'paymentType' => 'Receipt', 'paymentDate' => date('Y-m-d'), 'voucherId' => $v->getId(), 'amount' => $amt, 'currency' => 'SAR',
                    'method' => $method, 'description' => 'Walk-in ' . $v->get('name') . ' (' . $this->user->get('userName') . ')',
                ]);
            }
        }

        $v = $this->em->getEntityById('CHotelVoucher', $v->getId());

        \Espo\Custom\Hooks\CHotelVoucher\WalkInMoney::sync($this->em, (string) $v->getId());

        /* direct check-in: a stay that starts today (or earlier) is checked in at once */
        if ($in <= date('Y-m-d')) {
            foreach ($this->em->getRDBRepository('CBooking')->where(['voucherNo' => (string) $v->get('name')])->find() as $bk) {
                if (in_array((string) $bk->get('bookingStatus'), ['Confirmed', 'Pending'], true)) {
                    $bk->set('bookingStatus', 'Checked In');
                    $this->em->saveEntity($bk);
                }
            }
        }

        return [
            'id' => $v->getId(), 'voucherNo' => (string) $v->get('name'), 'status' => (string) $v->get('status'), 'priceStatus' => $this->effPrice($v),
            'total' => (float) $v->get('totalSelling'), 'paid' => (float) $v->get('amountPaid'), 'balance' => (float) $v->get('balance'),
            'rooms' => (string) $v->get('hkRooms'), 'confirmation' => (string) $v->get('hkConfirmation'), 'nights' => $nights, 'rate' => $needApproval ? $asked : $rate, 'asked' => $needApproval ? $asked : null,
        ];
    }

    public function getActionList(Request $request, Response $response): array
    {
        $this->guard();

        $mine = $this->mine();
        $where = ['walkIn' => true, 'walkInSlot' => $mine ?: ['none'], 'status!=' => 'Cancelled'];
        $date = (string) $request->getQueryParam('date');

        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
            $where['voucherDate'] = $date;
        }

        $out = [];

        foreach ($this->em->getRDBRepository('CHotelVoucher')->where($where)->order('createdAt', true)->limit(0, 200)->find() as $v) {
            $out[] = [
                'id' => $v->getId(), 'no' => (string) $v->get('name'), 'head' => (string) $v->get('familyHead'), 'pax' => (int) $v->get('pax'), 'slot' => (string) $v->get('walkInSlot'),
                'sector' => (string) $v->get('hotelsSummary'), 'total' => (float) $v->get('totalSelling'), 'paid' => (float) $v->get('amountPaid'), 'balance' => (float) $v->get('balance'),
                'price' => $this->effPrice($v), 'status' => (string) $v->get('status'), 'rooms' => (string) $v->get('hkRooms'),
            ];
        }

        return ['list' => $out];
    }

    public function postActionAssign(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $d = json_decode(json_encode((array) $request->getParsedBody()), true) ?: [];
        $uid = (string) ($d['userId'] ?? '');
        $slot = (string) ($d['slot'] ?? '');
        $m = self::map();

        if ($slot !== '' && isset(self::SLOTS[$slot])) {
            $m[$uid] = $slot;
        } else {
            unset($m[$uid]);
        }

        file_put_contents(self::file(), json_encode($m), LOCK_EX);

        return ['ok' => true];
    }

    /** Admin: which CRM hotel records a slot uses (first = main, others = alternate when the main is full). */
    public function postActionSetHotels(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $d = json_decode(json_encode((array) $request->getParsedBody()), true) ?: [];
        $slot = (string) ($d['slot'] ?? '');

        if (!isset(self::SLOTS[$slot])) {
            throw new BadRequest('Unknown slot.');
        }

        $m = self::hmap();
        $ids = array_values(array_unique(array_filter(array_map('strval', (array) ($d['hotels'] ?? [])))));

        if ($ids) {
            $m[$slot] = $ids;
        } else {
            unset($m[$slot]);
        }

        file_put_contents(self::hfile(), json_encode($m), LOCK_EX);

        return ['ok' => true];
    }

    /** HV-00001, HV-00002 ... never reused (cancelled or deleted vouchers keep their number). */
    private function nextHv(): string
    {
        return 'HV-' . str_pad((string) \Espo\Custom\Classes\HotelKurki\Series::next($this->em, 'hv'), 5, '0', STR_PAD_LEFT);
    }

    /* price status: if still Pending, follow the approval request (it may have been decided from the Approvals screen) */
    private function effPrice($v): string
    {
        $st = (string) $v->get('walkInPriceStatus');

        if ($st !== 'Pending') {
            return $st;
        }

        $r = $this->em->getRDBRepository('CChangeRequest')->where(['targetType' => 'WalkInPrice', 'targetId' => $v->getId()])->order('createdAt', 'DESC')->findOne();
        $rs = $r ? (string) $r->get('status') : '';

        if ($rs === 'Approved' || $rs === 'Rejected') {
            $v->set('walkInPriceStatus', $rs);
            $this->em->saveEntity($v, ['skipHooks' => true]);

            return $rs;
        }

        return $st;
    }
}
