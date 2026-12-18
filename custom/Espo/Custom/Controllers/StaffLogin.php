<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\PasswordHash;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Staff: office people (not agents). Pick a department and the matching role is applied. Admin only.
 *   GET  /StaffLogin/Data
 *   POST /StaffLogin/Create        {department, firstName, lastName, userName, emailAddress, password}
 *   POST /StaffLogin/SetDepartment {id, department}
 * Active/inactive and password use /MyTeam/SetActive and /MyTeam/SetPassword.
 */
class StaffLogin
{
    private const DEPT = [
        'Pakistan Office' => 'Reservations',
        'KSA' => 'KSA Team',
        'Accounts' => 'Accounts Department',
        'Transport' => 'Transport Desk',
        'Housekeeping' => 'Housekeeping',
    ];

    public function __construct(private User $user, private EntityManager $em, private PasswordHash $hash) {}

    private function guard(): void
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden('Only the admin can manage staff.');
        }
    }

    private function body(Request $r): array
    {
        return json_decode(json_encode((array) $r->getParsedBody()), true) ?: [];
    }

    private function roleOf(string $dept): string
    {
        if (!isset(self::DEPT[$dept])) {
            throw new BadRequest('Choose a department.');
        }

        $role = $this->em->getRDBRepository('Role')->where(['name' => self::DEPT[$dept]])->findOne();

        if (!$role) {
            throw new BadRequest('The role "' . self::DEPT[$dept] . '" does not exist yet. Create it in Administration > Roles first.');
        }

        return $role->getId();
    }

    public function getActionData(Request $request, Response $response): array
    {
        $this->guard();
        $names = array_change_key_case(array_flip(self::DEPT), CASE_LOWER);
        $rows = [];

        foreach ($this->em->getRDBRepository('User')->where(['type' => 'regular', 'isActive' => [true, false]])->order('createdAt', 'DESC')->find() as $u) {
            /* this page is for the main office's own staff: Sub Admins and everybody who works under a Sub Admin live in My Team */
            $hop = $u;

            for ($i = 0; $hop && $i < 8; $i++) {
                if ($hop->get('title') === 'Sub Admin') {
                    continue 2;
                }

                $up = $hop->get('reportsToId');
                $hop = $up ? $this->em->getEntityById('User', $up) : null;
            }

            $dept = '';

            foreach ($u->getLinkMultipleIdList('roles') as $rid) {
                $r = $this->em->getEntityById('Role', $rid);

                if ($r && isset($names[strtolower((string) $r->get('name'))])) {
                    $dept = $names[strtolower((string) $r->get('name'))];
                    break;
                }
            }

            $roleNames = [];

            foreach ($u->getLinkMultipleIdList('roles') as $rid) {
                $r = $this->em->getEntityById('Role', $rid);
                if ($r) $roleNames[] = (string) $r->get('name');
            }

            $rows[] = ['id' => $u->getId(), 'name' => (string) $u->get('name'), 'userName' => (string) $u->get('userName'), 'email' => (string) $u->get('emailAddress'),
                'phone' => (string) $u->get('phoneNumber'), 'role' => implode(', ', $roleNames), 'admin' => (bool) $u->isAdmin(),
                'created' => (string) $u->get('createdAt'), 'lastAccess' => (string) ($u->get('lastAccess') ?: ''),
                'tabs' => \Espo\Custom\Classes\HotelKurki\KsaAccess::tabsOf($u->getId()), 'department' => $dept, 'active' => (bool) $u->get('isActive'), 'self' => $u->getId() === $this->user->getId()];
        }

        $missing = [];

        foreach (self::DEPT as $d => $role) {
            if (!$this->em->getRDBRepository('Role')->where(['name' => $role])->findOne()) {
                $missing[] = $role;
            }
        }

        return ['departments' => array_keys(self::DEPT), 'roles' => self::DEPT, 'missing' => $missing, 'staff' => $rows, 'screens' => \Espo\Custom\Classes\HotelKurki\KsaAccess::SCREENS];
    }

    /** Which screens of the staff app this person sees (empty = all). Admin only. */
    public function postActionSetTabs(Request $request, Response $response): array
    {
        $this->guard();
        $b = $this->body($request);
        $u = $this->em->getEntityById('User', (string) ($b['id'] ?? ''));

        if (!$u || $u->get('type') !== 'regular') throw new BadRequest('Person not found.');

        $tabs = \Espo\Custom\Classes\HotelKurki\KsaAccess::saveTabs($u->getId(), (array) ($b['tabs'] ?? []));

        return ['ok' => true, 'tabs' => $tabs];
    }

    /** The signed-in person's own screens (used by the staff app after sign-in). */
    public function getActionMine(Request $request, Response $response): array
    {
        return ['tabs' => \Espo\Custom\Classes\HotelKurki\KsaAccess::screens($this->user)];
    }

    public function postActionCreate(Request $request, Response $response): array
    {
        $this->guard();
        $b = $this->body($request);
        $roleId = $this->roleOf((string) ($b['department'] ?? ''));
        $first = strtoupper(trim((string) ($b['firstName'] ?? '')));
        $last = strtoupper(trim((string) ($b['lastName'] ?? '')));
        $uname = strtolower(trim((string) ($b['userName'] ?? '')));
        $email = trim((string) ($b['emailAddress'] ?? ''));
        $pass = (string) ($b['password'] ?? '');

        if ($first === '') throw new BadRequest('Enter the first name.');
        if (!preg_match('/^[a-z0-9._-]{3,40}$/', $uname)) throw new BadRequest('The username needs 3 or more letters or numbers (no spaces).');
        if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) throw new BadRequest('The e-mail address is not valid.');
        if (strlen($pass) < 8) throw new BadRequest('The password needs at least 8 characters.');
        if ($this->em->getRDBRepository('User')->where(['userName' => $uname])->findOne()) throw new BadRequest('The username ' . $uname . ' is already taken.');

        $u = $this->em->createEntity('User', ['userName' => $uname, 'firstName' => $first, 'lastName' => $last !== '' ? $last : '-',
            'emailAddress' => $email !== '' ? $email : null, 'password' => $this->hash->hash($pass), 'isActive' => true, 'type' => 'regular',
            'title' => (string) $b['department'], 'rolesIds' => [$roleId]]);

        \Espo\Custom\Controllers\StaffDash::applyMenu($this->em, $u->getId(), ['Pakistan Office' => 'pk', 'Accounts' => 'accounts', 'Transport' => 'transport', 'Housekeeping' => 'hk'][(string) $b['department']] ?? '');

        return ['id' => $u->getId()];
    }

    public function postActionSetDepartment(Request $request, Response $response): array
    {
        $this->guard();
        $b = $this->body($request);
        $u = $this->em->getEntityById('User', (string) ($b['id'] ?? ''));

        if (!$u || $u->get('type') !== 'regular') throw new BadRequest('Person not found.');
        if ($u->isAdmin() || $u->getId() === $this->user->getId()) throw new Forbidden('This login cannot be changed here.');

        foreach ($u->getLinkMultipleIdList('roles') as $rid) {
            $r = $this->em->getEntityById('Role', $rid);

            if ($r && strtolower((string) $r->get('name')) === 'sub admin') {
                throw new Forbidden('This person is a Sub Admin. Use My Team > Change level for them.');
            }
        }

        $u->set(['rolesIds' => [$this->roleOf((string) ($b['department'] ?? ''))], 'title' => (string) $b['department']]);
        $this->em->saveEntity($u);
        \Espo\Custom\Controllers\StaffDash::applyMenu($this->em, $u->getId(), ['Pakistan Office' => 'pk', 'Accounts' => 'accounts', 'Transport' => 'transport', 'Housekeeping' => 'hk'][(string) $b['department']] ?? '');

        return ['ok' => true];
    }
}
