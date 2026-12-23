<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\PasswordHash;
use Espo\Custom\Classes\HotelKurki\Approval\Rules;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * My Team: every level creates the levels below it and sees only its own people.
 *   Super Admin -> Sub Admin, Agent, Sub Agent   Sub Admin -> Agent, Sub Agent   Agent -> Sub Agent   Sub Agent -> nobody
 *   GET  /MyTeam/Data
 *   POST /MyTeam/Create       {level, firstName, lastName, userName, emailAddress, password, travelAgentId?}
 *   POST /MyTeam/SetActive    {id, active}
 *   POST /MyTeam/SetPassword  {id, password}
 */
class MyTeam
{
    private const CAN = [
        'Super Admin' => ['Sub Admin', 'Agent', 'Sub Agent', 'Office Staff'],
        'Sub Admin' => ['Agent', 'Sub Agent', 'Office Staff'],
        'Agent' => ['Sub Agent'],
        'Sub Agent' => [],
    ];

    public function __construct(private User $user, private EntityManager $em, private PasswordHash $hash) {}

    private function me(): string
    {
        return Rules::levelOf($this->user);
    }

    /** ids of the people this user may see and manage: the Super Admin every other user, everybody else only the people they added themselves */
    private function below(): array
    {
        if ($this->user->isAdmin()) {
            $out = [];

            foreach ($this->em->getRDBRepository('User')->where(['id!=' => $this->user->getId(), 'type' => ['regular', 'portal'], 'isActive' => [true, false]])->find() as $u) {
                $out[] = $u->getId();
            }

            return $out;
        }

        /* HKPRIV82: private teams - only the people YOU added (direct), never their teams. Only the Super Admin sees every level. */
        $out = [];

        foreach ($this->em->getRDBRepository('User')->where(['reportsToId' => $this->user->getId()])->find() as $u) {
            $out[] = $u->getId();
        }

        return $out;
    }

    /** HKAPP83: the sign-up applications that came through THIS person's own link (Sub Admin and Agent only) */
    /* HKSUBAPP220 */
    private function applications(): array
    {
        $lv = $this->me();

        if ($lv !== 'Sub Admin' && $lv !== 'Agent') {
            return [];
        }

        $out = [];

        foreach ($this->em->getRDBRepository('Lead')->where(['source' => 'Web Site', 'description*' => '%Referral owner: ' . $this->user->getId() . '%'])->order('createdAt', 'DESC')->limit(0, 100)->find() as $l) {
            $st = (string) $l->get('status');
            $out[] = ['agency' => strtoupper((string) $l->get('accountName')), 'city' => strtoupper((string) $l->get('addressCity')), 'id' => $l->getId(), 'canAct' => $lv === 'Sub Admin' && $st !== 'Converted' && $st !== 'Dead', 'status' => $st === 'Converted' ? 'APPROVED' : ($st === 'Dead' ? 'REJECTED' : ($lv === 'Sub Admin' ? 'WAITING FOR YOU' : 'WAITING FOR ADMIN')), 'at' => (string) $l->get('createdAt')];
        }

        return $out;
    }

    /** Office staff (Pakistan Office, KSA, Accounts, Transport, Housekeeping) are managed on the Staff page, not here. */
    private function isStaff(User $u): bool
    {
        if ($u->isPortal() || $u->isAdmin()) {
            return false;
        }

        $dept = ['reservations', 'ksa team', 'accounts department', 'transport desk', 'housekeeping'];
        $staff = false;

        foreach ($u->getLinkMultipleIdList('roles') as $rid) {
            $r = $this->em->getEntityById('Role', $rid);
            $n = $r ? strtolower((string) $r->get('name')) : '';

            if ($n === 'sub admin') {
                return false;
            }

            if (in_array($n, $dept, true)) {
                $staff = true;
            }
        }

        return $staff;
    }

    private function accountOf(User $u): ?string
    {
        $ids = $u->getLinkMultipleIdList('accounts');

        return $ids[0] ?? ($u->get('accountId') ?: null);
    }

    public function getActionData(Request $request, Response $response): array
    {
        $ids = $this->below();
        $rows = [];

        foreach ($ids ? $this->em->getRDBRepository('User')->where(['id' => $ids])->order('createdAt', 'DESC')->find() : [] as $u) {
            if ($this->isStaff($u)) {
                continue;
            }

            $acc = $this->accountOf($u);
            $rep = $u->get('reportsToId') ? $this->em->getEntityById('User', (string) $u->get('reportsToId')) : null;
            $rows[] = ['id' => $u->getId(), 'name' => (string) $u->get('name'), 'userName' => (string) $u->get('userName'), 'email' => (string) $u->get('emailAddress'),
                'level' => Rules::levelOf($u), 'active' => (bool) $u->get('isActive'), 'agent' => $acc ? (string) ($this->em->getEntityById('Account', $acc)?->get('name')) : '',
                'reportsTo' => ($rep && $this->user->isAdmin()) ? (string) $rep->get('name') : '', 'parentId' => (string) ($u->get('reportsToId') ?: ''), 'created' => (string) $u->get('createdAt')];
        }

        $agents = [];
        $level = $this->me();

        if ($level === 'Super Admin' || $level === 'Sub Admin') {
            foreach ($this->em->getRDBRepository('CTravelAgent')->where(['accountId!=' => null])->order('name')->find() as $a) {
                $agents[] = ['id' => $a->getId(), 'name' => (string) $a->get('name')];
            }
        }

        return ['me' => $this->user->getId(), 'myName' => (string) ($this->user->get('name') ?: $this->user->get('userName')), 'myUserName' => (string) $this->user->get('userName'), 'level' => $level, 'canCreate' => self::CAN[$level] ?? [], 'team' => $rows, 'apps' => $this->applications(), 'agents' => $agents, 'ownAgent' => $level === 'Agent' ? (string) $this->em->getEntityById('Account', (string) $this->accountOf($this->user))?->get('name') : ''];
    }

    private function body(Request $request): array
    {
        return json_decode(json_encode((array) $request->getParsedBody()), true) ?: [];
    }

    private function roleIds(string $repo, array $names): array
    {
        $out = [];

        foreach ($this->em->getRDBRepository($repo)->where(['name' => $names])->find() as $r) {
            $out[] = $r->getId();
        }

        return $out;
    }

    private function checkPassword(string $p): void
    {
        if (strlen($p) < 8) {
            throw new BadRequest('The password needs at least 8 characters.');
        }
    }

    public function postActionCreate(Request $request, Response $response): array
    {
        $b = $this->body($request);
        $level = (string) ($b['level'] ?? '');

        if (!in_array($level, self::CAN[$this->me()] ?? [], true)) {
            throw new Forbidden('Your level cannot add a ' . $level . '.');
        }

        $first = strtoupper(trim((string) ($b['firstName'] ?? '')));
        $last = strtoupper(trim((string) ($b['lastName'] ?? '')));
        $uname = strtolower(trim((string) ($b['userName'] ?? '')));
        $email = trim((string) ($b['emailAddress'] ?? ''));
        $pass = (string) ($b['password'] ?? '');

        if ($first === '') {
            throw new BadRequest('Enter the first name.');
        }

        if (!preg_match('/^[a-z0-9._-]{3,40}$/', $uname)) {
            throw new BadRequest('The username needs 3 or more letters or numbers (no spaces).');
        }

        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new BadRequest('The e-mail address is not valid.');
        }

        $this->checkPassword($pass);

        if ($this->em->getRDBRepository('User')->where(['userName' => $uname])->findOne()) {
            throw new BadRequest('The username ' . $uname . ' is already taken.');
        }

        $parent = (string) ($b['reportsToId'] ?? '');

        if ($parent !== '' && $parent !== $this->user->getId() && !in_array($parent, $this->below(), true)) {
            throw new Forbidden('Choose someone from your own team.');
        }

        $data = ['userName' => $uname, 'firstName' => $first, 'lastName' => $last !== '' ? $last : '-', 'emailAddress' => $email !== '' ? $email : null, 'password' => $this->hash->hash($pass), 'hkMustChange' => true,
            'isActive' => true, 'reportsToId' => $parent !== '' ? $parent : $this->user->getId(), 'title' => $level];

        if ($level === 'Office Staff') {
            $boss = $this->officeBoss($b);
            $roles = $this->roleIds('Role', ['Sub Admin']);

            if (!$roles) {
                throw new BadRequest('The Sub Admin role is missing.');
            }

            $data['reportsToId'] = $boss->getId();
            $data += ['type' => 'regular', 'rolesIds' => $roles];
            $u = $this->em->createEntity('User', $data);
            $this->officeSetup($u, $boss, is_array($b['screens'] ?? null) ? $b['screens'] : []);
        } elseif ($level === 'Sub Admin') {
            $roles = $this->roleIds('Role', ['Sub Admin']);

            if (!$roles) {
                throw new BadRequest('The Sub Admin role is missing.');
            }

            $data += ['type' => 'regular', 'rolesIds' => $roles];
            $u = $this->em->createEntity('User', $data);
        } else {
            $account = $this->me() === 'Agent' ? $this->accountOf($this->user) : null;

            if (!$account) {
                $ta = $this->em->getEntityById('CTravelAgent', (string) ($b['travelAgentId'] ?? ''));
                $account = $ta ? (string) $ta->get('accountId') : null;
            }

            if (!$account) {
                throw new BadRequest('Choose the travel agent this login belongs to.');
            }

            $portals = $this->roleIds('Portal', ['Agent Portal']);
            $roles = $this->roleIds('PortalRole', $level === 'Agent'
                ? ['Agent Base', 'Agent Booking', 'Agent Groups', 'Agent Packages', 'Agent Vouchers']
                : ['Sub Agent Base', 'Sub Agent Booking', 'Sub Agent Groups', 'Sub Agent Packages', 'Sub Agent Vouchers']);

            if (!$portals || count($roles) < 5) {
                throw new BadRequest('The agent portal or its roles are missing.');
            }

            $contact = $this->em->createEntity('Contact', ['firstName' => $first, 'lastName' => $last !== '' ? $last : '-', 'accountId' => $account]);
            $data += ['type' => 'portal', 'portalsIds' => $portals, 'portalRolesIds' => $roles, 'accountsIds' => [$account], 'contactId' => $contact->getId()];
            $u = $this->em->createEntity('User', $data);
        }

        Rules::log($this->em, $this->user, 'Created', 'User', $u->getId(), $first . ' ' . $last . ' (' . $level . ')', ['level' => ['old' => null, 'new' => $level], 'userName' => ['old' => null, 'new' => $uname]]);

        $this->giveDashboard($u, $level);

        return ['id' => $u->getId()];
    }

    /** the Sub Admin (office) a new staff member belongs to: me, or the one the Super Admin picked */
    private function officeBoss(array $b): User
    {
        if ($this->me() === 'Sub Admin') {
            return $this->user;
        }

        $boss = $this->em->getEntityById('User', (string) ($b['bossId'] ?? $b['reportsToId'] ?? ''));

        if (!$boss || Rules::levelOf($boss) !== 'Sub Admin') {
            throw new BadRequest('Choose the office (Sub Admin) this staff member works for.');
        }

        return $boss;
    }

    private const SCREEN_NAMES = [
        'Home' => 'Home', 'CHotelVoucher' => 'Travel Vouchers', 'CBooking' => 'Bookings', 'CHotel' => 'Hotels', 'CRoom' => 'Rooms',
        'CTravelAgent' => 'Travel Agents', 'CMofaEntry' => 'MOFA', 'CTransport' => 'Transport', 'CFlight' => 'Flights', 'CPayment' => 'Payments',
        'CAgentLedger' => 'Agent Ledger', 'CGroupBooking' => 'Group Bookings', 'CPackageBooking' => 'Package Bookings', 'CGuest' => 'Guests',
    ];

    /** the menu entries of an office, as a flat list the Sub Admin can tick: [{key, label}] */
    private function menuOf(User $boss): array
    {
        $tabs = null;
        $p = $this->em->getEntityById('Preferences', $boss->getId());

        if ($p && $p->get('useCustomTabList') && is_array($p->get('tabList'))) {
            $tabs = $p->get('tabList');
        } else {
            $cfg = @include dirname(__DIR__, 4) . '/data/config.php';
            $tabs = is_array($cfg) ? ($cfg['tabList'] ?? []) : [];
        }

        $out = [];

        foreach ($tabs as $t) {
            $t = json_decode(json_encode($t), true);

            if (is_string($t)) {
                $out[] = ['key' => $t, 'label' => self::SCREEN_NAMES[$t] ?? trim(preg_replace('/(?<!^)[A-Z]/', ' $0', preg_replace('/^C(?=[A-Z])/', '', $t)))];
            } elseif (is_array($t) && in_array($t['type'] ?? '', ['group', 'url'], true) && ($t['text'] ?? '') !== '') {
                $out[] = ['key' => (string) $t['text'], 'label' => (string) $t['text']];
            }
        }

        return $out;
    }

    public function getActionScreens(Request $request, Response $response): array
    {
        $bossId = (string) $request->getQueryParam('bossId');
        $boss = $this->me() === 'Sub Admin' ? $this->user : $this->em->getEntityById('User', $bossId);

        if (!$boss) {
            throw new BadRequest('Screens: the office was not found.');
        }

        if (!$this->user->isAdmin() && $boss->getId() !== $this->user->getId()) {
            throw new Forbidden('Screens: not your office.');
        }

        try {
            return ['screens' => $this->menuOf($boss)];
        } catch (\Throwable $x) {
            throw new BadRequest('Screens: ' . substr($x->getMessage(), 0, 120));
        }
    }

    /** new office staff: same home dashboard and menu as the office, minus the screens that were not ticked */
    private function officeSetup(User $u, User $boss, array $screens): void
    {
        try {
            $allowed = array_map('strval', $screens);
            $menu = [];

            foreach ($this->menuOf($boss) as $m) {
                if ($m['key'] === 'Home' || in_array($m['key'], $allowed, true)) {
                    $menu[$m['key']] = true;
                }
            }

            $bp = $this->em->getEntityById('Preferences', $boss->getId());
            $tabs = [];
            $src = null;

            if ($bp && $bp->get('useCustomTabList') && is_array($bp->get('tabList'))) {
                $src = $bp->get('tabList');
            } else {
                $cfg = @include dirname(__DIR__, 4) . '/data/config.php';
                $src = is_array($cfg) ? ($cfg['tabList'] ?? []) : [];
            }

            foreach ($src as $t) {
                $a = json_decode(json_encode($t), true);
                $k = is_string($a) ? $a : (string) ($a['text'] ?? '');

                if ($k !== '' && isset($menu[$k])) {
                    $tabs[] = $t;
                }
            }

            $p = $this->em->getEntityById('Preferences', $u->getId());

            if (!$p) {
                $p = $this->em->getNewEntity('Preferences');
                $p->set('id', $u->getId());
            }

            if ($bp) {
                $p->set('dashboardLayout', $bp->get('dashboardLayout'));
                $p->set('dashletsOptions', $bp->get('dashletsOptions'));
            }

            $p->set('useCustomTabList', true);
            $p->set('tabList', $tabs);
            $this->em->saveEntity($p);
        } catch (\Throwable $e) {
        }
    }

    /** which office the signed-in person works for (for the office logo): a Sub Admin is his own office, office staff belong to theirs */
    public function getActionOffice(Request $request, Response $response): array
    {
        $level = $this->me();
        $boss = null;

        if ($level === 'Sub Admin') {
            $boss = $this->user;
        } elseif ($level === 'Office Staff' && $this->user->get('reportsToId')) {
            $boss = $this->em->getEntityById('User', (string) $this->user->get('reportsToId'));
        }

        return $boss ? ['office' => (string) $boss->get('userName'), 'name' => (string) ($boss->get('name') ?: $boss->get('userName'))] : ['office' => '', 'name' => ''];
    }

    /** a Sub Admin gets the Sub Admin dashboard as his home page */
    private function giveDashboard(User $u, string $level): void
    {
        if ($level !== 'Sub Admin') {
            return;
        }

        try {
            $p = $this->em->getEntityById('Preferences', $u->getId());

            if (!$p) {
                $p = $this->em->getNewEntity('Preferences');
                $p->set('id', $u->getId());
            }

            $p->set('dashboardLayout', [['name' => 'My Espo', 'layout' => [['id' => 'sad1', 'name' => 'SubAdminDashboard', 'x' => 0, 'y' => 0, 'width' => 4, 'height' => 24]]]]);
            $p->set('dashletsOptions', (object) ['sad1' => (object) ['title' => 'Sub Admin Dashboard']]);

            /* Manage Groups / Manage Packages show only the live lists (and the bookings) to a Sub Admin */
            $cfg = @include dirname(__DIR__, 4) . '/data/config.php';
            $tabs = is_array($cfg) ? ($cfg['tabList'] ?? null) : null;

            if (is_array($tabs)) {
                $keep = ['Manage Groups' => ['Live Groups', 'Group Bookings'], 'Manage Packages' => ['Umrah Packages (Live)', 'Package Bookings'], 'Ticket Groups' => ['Live Groups', 'Group Bookings'], 'Umrah Packages' => ['Umrah Packages (Live)', 'Package Bookings']];

                $tabs = array_values(array_filter($tabs, fn ($t) => !(is_array($t = json_decode(json_encode($t), true)) && ($t['type'] ?? '') === 'group' && in_array($t['text'] ?? '', ['Transport', 'Flights', 'Agents & Partners'], true))));

                foreach ($tabs as $i => $t) {
                    $t = json_decode(json_encode($t), true);

                    if (is_array($t) && ($t['type'] ?? '') === 'group' && isset($keep[$t['text'] ?? ''])) {
                        $t['itemList'] = array_values(array_filter($t['itemList'] ?? [], fn ($x) => is_array($x) && in_array($x['text'] ?? '', $keep[$t['text']], true)));
                    }

                    if (is_array($t) && isset($t['itemList'])) {
                        $t['itemList'] = array_values(array_filter($t['itemList'], fn ($x) => !in_array(is_array($x) ? ($x['text'] ?? '') : $x, ['KSA Kurki Board', 'Hotel Availability', 'Walk-in (HV) Bookings', 'Walk-in Booking', 'Walk-in (HV) Bookings Report', 'MOFA Import', 'Merge Groups', 'Assign Mutamers', 'Fix Mutamer Names', 'Flight Report', 'Arrival Intimation', 'Transport Report', 'Transport Movement', 'Transport Board', 'Cleaning Page', 'CRoom', 'CHousekeeping', 'CRoomMove'], true)));
                    }

                    $tabs[$i] = $t;
                }

                $p->set('useCustomTabList', true);
                $p->set('tabList', $tabs);
            }
            $this->em->saveEntity($p);
        } catch (\Throwable $e) {
        }
    }

    private function mine(string $id): User
    {
        if (!in_array($id, $this->below(), true)) {
            throw new Forbidden('This person is not in your team.');
        }

        return $this->em->getEntityById('User', $id);
    }

    public function postActionSetActive(Request $request, Response $response): array
    {
        $b = $this->body($request);
        $u = $this->mine((string) ($b['id'] ?? ''));
        $u->set('isActive', !empty($b['active']));
        $this->em->saveEntity($u);

        Rules::log($this->em, $this->user, 'Updated', 'User', $u->getId(), (string) $u->get('name'), ['isActive' => ['old' => !empty($b['active']) ? false : true, 'new' => !empty($b['active'])]]);

        return ['ok' => true];
    }

    public function postActionSetPassword(Request $request, Response $response): array
    {
        $b = $this->body($request);
        $u = $this->mine((string) ($b['id'] ?? ''));
        $this->checkPassword((string) ($b['password'] ?? ''));
        $u->set('password', $this->hash->hash((string) $b['password']));
        $u->set('hkMustChange', true);
        $this->em->saveEntity($u);

        Rules::log($this->em, $this->user, 'Updated', 'User', $u->getId(), (string) $u->get('name'), ['password' => ['old' => '-', 'new' => 'changed']]);

        return ['ok' => true];
    }

    public function postActionSetLevel(Request $request, Response $response): array
    {
        $b = $this->body($request);
        $u = $this->mine((string) ($b['id'] ?? ''));
        $level = (string) ($b['level'] ?? '');
        $from = Rules::levelOf($u);

        if (!in_array($level, self::CAN[$this->me()] ?? [], true)) {
            throw new Forbidden('Your level cannot make someone a ' . $level . '.');
        }

        if ($level === 'Office Staff' || $from === 'Office Staff') {
            throw new BadRequest('Office staff keep their level. To move someone, remove the login and add it again.');
        }

        if ($level === $from) {
            throw new BadRequest('This person is already a ' . $level . '.');
        }

        $below = $this->below();
        $parent = (string) ($b['reportsToId'] ?? '');

        if ($parent !== '' && $parent !== $this->user->getId() && !in_array($parent, $below, true)) {
            throw new Forbidden('Choose someone from your own team.');
        }

        if ($level === 'Sub Admin') {
            $roles = $this->roleIds('Role', ['Sub Admin']);

            if (!$roles) {
                throw new BadRequest('The Sub Admin role is missing.');
            }

            $u->set(['type' => 'regular', 'rolesIds' => $roles, 'portalsIds' => [], 'portalRolesIds' => [], 'accountsIds' => [], 'contactId' => null]);
        } else {
            $roles = $this->roleIds('PortalRole', $level === 'Agent'
                ? ['Agent Base', 'Agent Booking', 'Agent Groups', 'Agent Packages', 'Agent Vouchers']
                : ['Sub Agent Base', 'Sub Agent Booking', 'Sub Agent Groups', 'Sub Agent Packages', 'Sub Agent Vouchers']);

            if (count($roles) < 5) {
                throw new BadRequest('The agent portal roles are missing.');
            }

            if ($u->get('type') === 'portal') {
                $u->set(['portalRolesIds' => $roles]);
            } else {
                $account = $this->me() === 'Agent' ? $this->accountOf($this->user) : null;

                if (!$account) {
                    $ta = $this->em->getEntityById('CTravelAgent', (string) ($b['travelAgentId'] ?? ''));
                    $account = $ta ? (string) $ta->get('accountId') : null;
                }

                if (!$account) {
                    throw new BadRequest('Choose the travel agent this login belongs to.');
                }

                $portals = $this->roleIds('Portal', ['Agent Portal']);
                $contact = $this->em->createEntity('Contact', ['firstName' => (string) $u->get('firstName'), 'lastName' => (string) ($u->get('lastName') ?: '-'), 'accountId' => $account]);
                $u->set(['type' => 'portal', 'rolesIds' => [], 'portalsIds' => $portals, 'portalRolesIds' => $roles, 'accountsIds' => [$account], 'contactId' => $contact->getId()]);
            }
        }

        $u->set('title', $level);

        if ($parent !== '') {
            $u->set('reportsToId', $parent);
        } elseif ($level === 'Sub Agent' && $this->me() === 'Agent') {
            $u->set('reportsToId', $this->user->getId());
        }

        $this->em->saveEntity($u);
        $this->giveDashboard($u, $level);

        Rules::log($this->em, $this->user, 'Updated', 'User', $u->getId(), (string) $u->get('name'), ['level' => ['old' => $from, 'new' => $level]]);

        return ['ok' => true, 'level' => $level];
    }

    /** removes a login that was added by mistake (kept in the system trash, not wiped) */
    public function postActionRemove(Request $request, Response $response): array
    {
        $b = $this->body($request);
        $u = $this->mine((string) ($b['id'] ?? ''));

        if ($u->getId() === $this->user->getId()) {
            throw new Forbidden('You cannot remove yourself.');
        }

        if ($this->em->getRDBRepository('User')->where(['reportsToId' => $u->getId()])->findOne()) {
            throw new BadRequest('This person has people under them. Move or remove those first.');
        }

        $name = (string) $u->get('name');
        $level = Rules::levelOf($u);
        $this->em->removeEntity($u);

        Rules::log($this->em, $this->user, 'Deleted', 'User', (string) $b['id'], $name . ' (' . $level . ')', ['removed' => ['old' => $name, 'new' => null]]);

        return ['ok' => true];
    }
}
