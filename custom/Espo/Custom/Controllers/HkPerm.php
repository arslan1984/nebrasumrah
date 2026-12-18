<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Entities\User;
use Espo\ORM\EntityManager;
use Espo\Core\AclManager;
use Espo\Core\Utils\Metadata;

/**
 * Permissions (admin only): a tick list of the whole menu for one person.
 *   GET  /HkPerm/Tree?id=<userId>   -> the full menu as a tree + what the person has now
 *   POST /HkPerm/Save  {id, keys[]} -> the person's menu becomes exactly the ticked items
 *   POST /HkPerm/Reset {id}         -> back to the standard menu
 * The menu is stored per person (Preferences), the same way My Team already does it for office staff.
 */
class HkPerm
{
    private const NAMES = [
        'Home' => 'Home', 'CHotelVoucher' => 'Travel Vouchers', 'CBooking' => 'Bookings', 'CHotel' => 'Hotels', 'CRoom' => 'Rooms',
        'CTravelAgent' => 'Travel Agents', 'CMofaEntry' => 'MOFA', 'CTransport' => 'Transport', 'CFlight' => 'Flights', 'CPayment' => 'Payments',
        'CAgentLedger' => 'Agent Ledger', 'CGroupBooking' => 'Group Bookings', 'CPackageBooking' => 'Package Bookings', 'CGuest' => 'Guests',
    ];

    public function __construct(private User $user, private EntityManager $em, private AclManager $aclManager, private Metadata $metadata) {}

    private function admin(): void
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden('Only the Super Admin can change permissions.');
        }
    }

    private function target(string $id): User
    {
        $u = $this->em->getEntityById('User', $id);

        if (!$u || $u->isAdmin() || $u->isSystem()) {
            throw new BadRequest('Choose a Sub Admin, staff member or agent.');
        }

        return $u;
    }

    private static function arr($v)
    {
        return json_decode(json_encode($v), true);
    }

    /** the standard (full) menu for this kind of person */
    private function baseTabs(User $u): array
    {
        if ($u->isPortal()) {
            $pid = ($u->getLinkMultipleIdList('portals')[0] ?? null);
            $portal = $pid ? $this->em->getEntityById('Portal', $pid) : null;
            $t = $portal ? $portal->get('tabList') : null;

            return is_array($t) ? $t : [];
        }

        $cfg = @include dirname(__DIR__, 4) . '/data/config.php';

        return is_array($cfg) ? ($cfg['tabList'] ?? []) : [];
    }

    private static function keyOf($t): string
    {
        $a = self::arr($t);

        if (is_string($a)) {
            return $a;
        }

        if (is_array($a) && ($a['type'] ?? '') === 'divider') {
            return '';
        }

        return is_array($a) ? (string) ($a['id'] ?? $a['text'] ?? '') : '';
    }

    private static function labelOf($t): string
    {
        $a = self::arr($t);

        if (is_string($a)) {
            return self::NAMES[$a] ?? trim(preg_replace('/(?<!^)[A-Z]/', ' $0', preg_replace('/^C(?=[A-Z])/', '', $a)));
        }

        return is_array($a) ? (string) ($a['text'] ?? '') : '';
    }

    private function nodes(array $list, array $have, bool $custom, ?User $u = null): array
    {
        $out = [];

        foreach ($list as $t) {
            $a = self::arr($t);
            $key = self::keyOf($t);

            if ($key === '' || $key === 'Home') {
                continue;
            }

            if (is_array($a) && ($a['type'] ?? '') === 'group') {
                $kids = $this->nodes($a['itemList'] ?? [], $have, $custom, $u);
                $out[] = ['key' => $key, 'label' => self::labelOf($t), 'group' => true, 'kids' => $kids];
            } else {
                $locked = $u && !$this->openable($u, $t);
                $out[] = ['key' => $key, 'label' => self::labelOf($t), 'on' => !$locked && (!$custom || isset($have[$key])), 'locked' => $locked];
            }
        }

        return $out;
    }

    private function keysIn(array $list, array &$into): void
    {
        foreach ($list as $t) {
            $a = self::arr($t);
            $key = self::keyOf($t);

            if (is_array($a) && ($a['type'] ?? '') === 'group') {
                $this->keysIn($a['itemList'] ?? [], $into);
            } elseif ($key !== '') {
                $into[$key] = true;
            }
        }
    }


    /** the record type behind a menu item: the item itself, or the #Scope of its link */
    private function scopeOf($t): string
    {
        $a = self::arr($t);
        $k = self::keyOf($t);

        if (is_string($a) && $this->metadata->get(['scopes', $a])) {
            return $a;
        }

        $url = is_array($a) ? (string) ($a['url'] ?? '') : '';

        if (preg_match('/^#([A-Za-z0-9]+)/', $url, $m)) {
            $map = ['WalkIn' => 'CBooking', 'TransportBoard' => 'CTransport', 'AvailabilityBoard' => 'CHotel'];
            $sc = $map[$m[1]] ?? $m[1];

            return $this->metadata->get(['scopes', $sc]) ? $sc : '';
        }

        return '';
    }


    /** every record type a menu screen needs behind the scenes (the screen itself plus what it loads) */
    private function needs($t): array
    {
        $out = [];
        $sc = $this->scopeOf($t);

        if ($sc !== '') {
            $out[] = $sc;
        }

        $a = self::arr($t);
        $url = is_array($a) ? (string) ($a['url'] ?? '') : '';

        if (preg_match('~^#CPackage/(live|umrah)~', $url)) {
            $out[] = 'CPackageLot';
        }

        if (preg_match('~^#CAirGroup~', $url)) {
            $out[] = 'CSeatLot';
        }

        return $out;
    }

    /** screens the system keeps for the Super Admin (and, for a Sub Admin, a few office screens): never given by a tick */
    private function adminOnly($t, ?User $u = null): bool
    {
        $a = self::arr($t);
        $url = is_array($a) ? (string) ($a['url'] ?? '') : '';

        if (preg_match('~^#(StaffLogin|Lead)\b~', $url)) {
            return true;
        }

        if ($u && preg_match('~^(#CRoom/kurki|#AvailabilityBoard|#TransportBoard)~', $url)) {
            foreach ($this->em->getRDBRepository('User')->getRelation($u, 'roles')->find() as $r) {
                if (strtolower((string) $r->get('name')) === 'sub admin') {
                    return true;
                }
            }
        }

        return false;
    }

    private function openable(User $u, $t): bool
    {
        if ($this->adminOnly($t, $u)) {
            return false;
        }

        foreach ($this->needs($t) as $sc) {
            if (!$this->canRead($u, $sc)) {
                return false;
            }
        }

        return true;
    }

    private function hasAcl(string $scope): bool
    {
        return $scope !== '' && (bool) $this->metadata->get(['scopes', $scope, 'acl']);
    }

    /** can this person open the record type right now (their roles + the extra access given here) */
    private function canRead(User $u, string $scope): bool
    {
        if (!$this->hasAcl($scope) || $u->isPortal()) {
            return true;
        }

        try {
            return (bool) $this->aclManager->check($u, $scope, $this->metadata->get(['scopes', $scope, 'entity']) ? 'read' : null);
        } catch (\Throwable $e) {
            return true;
        }
    }

    private function extraRole(User $u)
    {
        foreach ($this->em->getRDBRepository('User')->getRelation($u, 'roles')->find() as $r) {
            if (strpos((string) $r->get('name'), 'EXTRA ACCESS') === 0) {
                return $r;
            }
        }

        return null;
    }

    private function dropCache(User $u): void
    {
        foreach (glob(dirname(__DIR__, 4) . '/data/cache/application/acl*/' . $u->getId() . '.php') ?: [] as $f) {
            @unlink($f);
        }
    }

    public function getActionTree(Request $request, Response $response): array
    {
        $this->admin();
        $u = $this->target((string) $request->getQueryParam('id'));
        $base = $this->baseTabs($u);
        $p = $this->em->getEntityById('Preferences', $u->getId());
        $custom = $p && $p->get('useCustomTabList') && is_array($p->get('tabList'));
        $have = [];

        if ($custom) {
            $this->keysIn($p->get('tabList'), $have);
        }

        return [
            'name' => (string) ($u->get('name') ?: $u->get('userName')),
            'custom' => $custom,
            'tree' => $this->nodes($base, $have, $custom, $u),
        ];
    }

    private function filter(array $list, array $keep): array
    {
        $out = [];

        foreach ($list as $t) {
            $a = self::arr($t);
            $key = self::keyOf($t);

            if (is_array($a) && ($a['type'] ?? '') === 'divider') {
                $out[] = $t;
                continue;
            }

            if ($key === 'Home') {
                $out[] = $t;
                continue;
            }

            if (is_array($a) && ($a['type'] ?? '') === 'group') {
                $kids = $this->filter($a['itemList'] ?? [], $keep);
                $real = array_filter($kids, fn ($k) => (self::arr($k)['type'] ?? '') !== 'divider');

                if ($real) {
                    $a['itemList'] = array_values($kids);
                    $out[] = (object) $a;
                }

                continue;
            }

            if (isset($keep[$key])) {
                $out[] = $t;
            }
        }

        return $out;
    }

    private function prefs(User $u)
    {
        $p = $this->em->getEntityById('Preferences', $u->getId());

        if (!$p) {
            $p = $this->em->getNewEntity('Preferences');
            $p->set('id', $u->getId());
        }

        return $p;
    }


    /** every ticked screen the person's roles do not open gets read access, for this person only */
    private function grant(User $u, array $base, array $keep): void
    {
        if ($u->isPortal()) {
            return;
        }

        $role = $this->extraRole($u);
        $old = $role ? self::arr($role->get('data')) : [];
        $old = is_array($old) ? $old : [];
        $want = [];
        $walk = function (array $list) use (&$walk, &$want, $keep, $old, $u) {
            foreach ($list as $t) {
                $a = self::arr($t);

                if (is_array($a) && ($a['type'] ?? '') === 'group') {
                    $walk($a['itemList'] ?? []);
                    continue;
                }

                $k = self::keyOf($t);

                if ($k === '' || !isset($keep[$k]) || $this->adminOnly($t, $u)) {
                    continue;
                }

                foreach ($this->needs($t) as $sc) {
                    if (!$this->hasAcl($sc)) {
                        continue;
                    }

                    if (isset($old[$sc]) || !$this->canRead($u, $sc)) {
                        $want[$sc] = $this->metadata->get(['scopes', $sc, 'entity'])
                            ? (object) ['create' => 'yes', 'read' => 'all', 'edit' => 'all', 'delete' => 'no', 'stream' => 'no']
                            : true;
                    }
                }
            }
        };
        $walk($base);

        if (!$want) {
            $this->dropRole($u, $role);

            return;
        }

        if (!$role) {
            $role = $this->em->createEntity('Role', ['name' => 'EXTRA ACCESS - ' . mb_strtoupper((string) ($u->get('userName') ?: $u->getId())), 'data' => (object) $want]);
            $this->em->getRDBRepository('User')->getRelation($u, 'roles')->relateById($role->getId());
        } else {
            $role->set('data', (object) $want);
            $this->em->saveEntity($role);
        }

        $this->dropCache($u);
    }

    private function dropRole(User $u, $role): void
    {
        if ($role) {
            $this->em->getRDBRepository('User')->getRelation($u, 'roles')->unrelateById($role->getId());
            $this->em->removeEntity($role);
        }

        $this->dropCache($u);
    }

    public function postActionSave(Request $request, Response $response): array
    {
        $this->admin();
        $b = $request->getParsedBody();
        $b = is_object($b) ? json_decode(json_encode($b), true) : (array) $b;
        $u = $this->target((string) ($b['id'] ?? ''));
        $keys = array_map('strval', (array) ($b['keys'] ?? []));
        $keep = array_flip($keys);
        $base = $this->baseTabs($u);
        $tabs = $this->filter($base, $keep);
        $this->grant($u, $base, $keep);
        $p = $this->prefs($u);
        $p->set('useCustomTabList', true);
        $p->set('tabList', $tabs);
        $this->em->saveEntity($p);

        return ['ok' => true, 'count' => count($keys)];
    }

    public function postActionReset(Request $request, Response $response): array
    {
        $this->admin();
        $b = $request->getParsedBody();
        $b = is_object($b) ? json_decode(json_encode($b), true) : (array) $b;
        $u = $this->target((string) ($b['id'] ?? ''));
        $p = $this->prefs($u);
        $this->dropRole($u, $this->extraRole($u));
        $base = $this->baseTabs($u);
        $keep = [];
        $walk = function (array $list) use (&$walk, &$keep, $u) {
            foreach ($list as $t) {
                $a = self::arr($t);

                if (is_array($a) && ($a['type'] ?? '') === 'group') {
                    $walk($a['itemList'] ?? []);
                    continue;
                }

                $k = self::keyOf($t);

                if ($k !== '' && $this->openable($u, $t)) {
                    $keep[$k] = true;
                }
            }
        };
        $walk($base);
        $p->set('useCustomTabList', true);
        $p->set('tabList', $this->filter($base, $keep));
        $this->em->saveEntity($p);

        return ['ok' => true];
    }

    /* ---------- Voucher settings (admin only): data/hotel-kurki-voucher.json, read by the voucher print ---------- */
    private const VKEYS = [
        'checkInTime' => 20, 'checkOutTime' => 20, 'supportPhone' => 40, 'supportMakkah' => 40, 'supportMadinah' => 40, 'supportTransport' => 40, 'email' => 120, 'website' => 120,
        'office' => 200, 'blessing' => 200, 'closing' => 120,
    ];

    private function vfile(): string
    {
        return dirname(__DIR__, 4) . '/data/hotel-kurki-voucher.json';
    }

    private function vread(): array
    {
        $f = $this->vfile();
        $d = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;

        return is_array($d) ? $d : [];
    }

    public function getActionVoucher(Request $request, Response $response): array
    {
        $this->admin();
        $d = $this->vread();
        $out = [];

        foreach (array_keys(self::VKEYS) as $k) {
            $out[$k] = (string) ($d[$k] ?? '');
        }

        return $out;
    }

    public function postActionVoucherSave(Request $request, Response $response): array
    {
        $this->admin();
        $b = $request->getParsedBody();
        $b = is_object($b) ? json_decode(json_encode($b), true) : (array) $b;
        $d = $this->vread();

        foreach (self::VKEYS as $k => $max) {
            if (array_key_exists($k, $b)) {
                $d[$k] = mb_substr(trim(strip_tags((string) $b[$k])), 0, $max);
            }
        }

        if (($d['checkInTime'] ?? '') === '' || ($d['checkOutTime'] ?? '') === '') {
            throw new BadRequest('Check-in and check-out time are required.');
        }

        if (@file_put_contents($this->vfile(), json_encode($d, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) === false) {
            throw new BadRequest('Could not save the settings file.');
        }

        return ['ok' => true];
    }
}
