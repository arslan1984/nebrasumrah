<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\Config;
use Espo\Core\Utils\Metadata;
use Espo\Core\Utils\PasswordHash;
use Espo\ORM\EntityManager;

/**
 * Public "Register as Agent" form of the sign-in landing page.
 * POST ?entryPoint=agentApply  (JSON). Saves the application as a Lead (source "Web Site") for the office to review,
 * or into data/agent-applications.log when Leads are switched off. Never creates a login by itself.
 */
class AgentApply
{
    public function __construct(private EntityManager $em, private Metadata $metadata, private \Espo\Entities\User $user, private PasswordHash $hash, private Config $config, private \Espo\Core\InjectableFactory $factory) {}

    /* HKREF83: who a referral link belongs to (a Sub Admin or an Agent) and who gets told */
    private function ownerByRef(string $ref): ?\Espo\ORM\Entity
    {
        $ref = strtolower(trim($ref));

        if ($ref === '') {
            return null;
        }

        return $this->em->getRDBRepository('User')->where(['userName' => $ref, 'title' => ['Sub Admin', 'Agent'], 'isActive' => true])->findOne();
    }

    private function adminIds(): array
    {
        $out = [];

        foreach ($this->em->getRDBRepository('User')->where(['type' => 'admin', 'isActive' => true])->find() as $u) {
            $out[] = $u->getId();
        }

        return $out;
    }

    private function notify(array $ids, string $text): void
    {
        foreach (array_unique($ids) as $id) {
            try {
                $this->em->createEntity('Notification', ['type' => 'Message', 'userId' => $id, 'message' => $text]);
            } catch (\Throwable $e) {
                /* a missed bell never blocks a sign-up */
            }
        }
    }

    private static function clean(mixed $v, int $max): string
    {
        $v = trim(strip_tags((string) $v));
        $v = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '';

        return mb_substr($v, 0, $max);
    }

    public function postActionApply(Request $request, Response $response): array
    {
        $b = $request->getParsedBody();
        $b = is_object($b) ? (array) $b : (is_array($b) ? $b : []);

        /* spam: hidden field must be empty, form must have been open at least 4 seconds */
        if (!empty($b['website']) || (int) ($b['t'] ?? 0) < 4) {
            return ['ok' => true];
        }

        $ip = (string) ($_SERVER['REMOTE_ADDR'] ?? '0');
        $dir = 'data/tmp';
        if (!is_dir($dir)) { @mkdir($dir, 0775, true); }
        $rl = $dir . '/agentapply-' . md5($ip) . '.json';
        $hits = is_file($rl) ? (json_decode((string) file_get_contents($rl), true) ?: []) : [];
        $hits = array_values(array_filter($hits, fn ($x) => $x > time() - 3600));
        if (count($hits) >= 3) {
            return ['ok' => false, 'message' => 'Too many requests. Please try again later.'];
        }

        $agency = self::clean($b['agency'] ?? '', 120);
        $name = self::clean($b['name'] ?? '', 100);
        $phone = self::clean($b['phone'] ?? '', 40);
        $email = self::clean($b['email'] ?? '', 120);
        $city = self::clean($b['city'] ?? '', 80);
        $user = preg_replace('/[^a-z0-9._-]/i', '', (string) ($b['username'] ?? '')) ?? '';
        $user = substr($user, 0, 40);
        $ref = preg_replace('/[^a-z0-9._-]/i', '', (string) ($b['ref'] ?? '')) ?? '';
        $ref = substr($ref, 0, 40);
        $told = self::clean($b['told'] ?? '', 60);
        $owner = $ref !== '' ? $this->ownerByRef($ref) : null;

        if ($agency === '' || $name === '' || strlen(preg_replace('/\D/', '', $phone) ?? '') < 7 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            return ['ok' => false, 'message' => 'Please fill agency name, your name, a valid mobile and a valid email.'];
        }

        $hits[] = time();
        @file_put_contents($rl, json_encode($hits));

        $desc = "AGENT REGISTRATION (landing page)\nAgency: $agency\nPreferred portal username: $user\nCity: $city\nReferral: $ref\nTold us: $told\nReferral owner: " . ($owner ? $owner->getId() : '') . "\nIP: $ip\nReceived: " . date('Y-m-d H:i:s');

        $done = false;
        if ($this->metadata->get(['scopes', 'Lead', 'entity'])) {
            try {
                $parts = preg_split('/\s+/', $name, 2) ?: [$name];
                $this->em->createEntity('Lead', [
                    'firstName' => $parts[0],
                    'lastName' => $parts[1] ?? $parts[0],
                    'accountName' => $agency,
                    'phoneNumber' => $phone,
                    'emailAddress' => $email,
                    'addressCity' => $city,
                    'source' => 'Web Site',
                    'status' => 'New',
                    'description' => $desc,
                ], ['skipHooks' => false]);
                $done = true;
                $this->hkNotify($agency, $name, $phone, $city);
                $came = $owner ? ' (FROM ' . strtoupper((string) $owner->get('name')) . "'S LINK)" : ($told !== '' ? ' (TOLD US: ' . strtoupper($told) . ')' : '');
                $this->notify($this->adminIds(), 'NEW AGENT APPLICATION: ' . strtoupper($agency) . ($city !== '' ? ', ' . strtoupper($city) : '') . $came);

                if ($owner) {
                    $this->notify([$owner->getId()], strtoupper($agency) . ' APPLIED THROUGH YOUR LINK. WAITING FOR ADMIN.');
                }
            } catch (\Throwable $e) {
                $done = false;
            }
        }
        if (!$done) {
            @file_put_contents('data/agent-applications.log', json_encode(['agency' => $agency, 'name' => $name, 'phone' => $phone, 'email' => $email, 'city' => $city, 'username' => $user, 'ref' => $ref, 'at' => date('c')]) . "\n", FILE_APPEND);
        }

        return ['ok' => true];
    }

    /** Optional WhatsApp heads-up to the owner. Does nothing unless data/whatsapp-notify.json exists. Never blocks a sign-up. */
    private function hkNotify(string $agency, string $name, string $phone, string $city): void
    {
        try {
            $f = 'data/whatsapp-notify.json';
            if (!is_file($f)) { return; }
            $c = json_decode((string) file_get_contents($f), true);
            $p = preg_replace('/\D/', '', (string) ($c['phone'] ?? '')) ?? '';
            $k = (string) ($c['apikey'] ?? '');
            if ($p === '' || $k === '') { return; }
            $t = "New agent application on Nebras: $agency - $name, $phone" . ($city !== '' ? ", $city" : '') . ". Open Agent Applications in the CRM to review.";
            $u = 'https://api.textmebot.com/send.php?recipient=%2B' . $p . '&text=' . rawurlencode($t) . '&apikey=' . rawurlencode($k);
            $ch = curl_init($u);
            curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_CONNECTTIMEOUT => 4]);
            curl_exec($ch);
            curl_close($ch);
        } catch (\Throwable $e) {
        }
    }

    /* ---------------- office side (admin only) ---------------- */

    private function lead(Request $request): \Espo\ORM\Entity
    {
        $b = $request->getParsedBody();
        $id = is_object($b) ? (string) ($b->leadId ?? '') : (string) ($b['leadId'] ?? '');
        $lead = $this->em->getEntityById('Lead', $id);
        if (!$lead) {
            throw new BadRequest('Application not found.');
        }

        /* HKSUBAPP220: the admin for every application; a Sub Admin only for the ones that came through his own link */
        if (!$this->user->isAdmin() && !($this->subAdminOwns($lead))) {
            throw new Forbidden('You can approve only the applications that came through your own link.');
        }

        return $lead;
    }

    private function subAdminOwns(\Espo\ORM\Entity $lead): bool
    {
        return \Espo\Custom\Classes\HotelKurki\Approval\Rules::levelOf($this->user) === 'Sub Admin'
            && trim(self::line((string) $lead->get('description'), 'Referral owner')) === $this->user->getId();
    }

    /** a Sub Admin's approval or rejection is told to the admin and written to the change log */
    private function audit(\Espo\ORM\Entity $lead, string $what): void
    {
        if ($this->user->isAdmin()) {
            return;
        }

        $who = (string) ($this->user->get('name') ?: $this->user->get('userName'));
        $ag = strtoupper((string) $lead->get('accountName'));

        try {
            $this->em->createEntity('CChangeLog', ['name' => 'Agent application ' . $ag . ' - ' . $what, 'actor' => $who, 'actorId' => $this->user->getId(), 'level' => 'Sub Admin',
                'action' => 'Updated', 'targetType' => 'Agent application', 'targetId' => $lead->getId(), 'targetName' => $ag, 'details' => $who . ' ' . $what . ' the application of ' . $ag, 'changes' => '[]']);
        } catch (\Throwable $x) {
        }

        $this->notify($this->adminIds(), strtoupper($who) . ' ' . strtoupper($what) . ' THE APPLICATION OF ' . $ag . '.');
    }

    private static function line(string $d, string $label): string
    {
        return preg_match('/^' . preg_quote($label, '/') . ':\s*(.*)$/mi', $d, $m) ? trim($m[1]) : '';
    }

    private function roleIds(string $repo, array $names): array
    {
        $out = [];
        foreach ($this->em->getRDBRepository($repo)->where(['name' => $names])->find() as $r) {
            $out[] = $r->getId();
        }

        return $out;
    }

    /** Admin: who an application can go under - the admin, the Sub Admins and the Agents - and who the referral link points to. */
    public function getActionOwners(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden('Only the admin can do this.');
        }

        $out = [['id' => $this->user->getId(), 'name' => 'ADMIN (ME)', 'level' => 'Admin']];

        foreach ($this->em->getRDBRepository('User')->where(['title' => ['Sub Admin', 'Agent'], 'isActive' => true])->order('title')->order('userName')->find() as $u) {
            $out[] = ['id' => $u->getId(), 'name' => strtoupper((string) ($u->get('name') ?: $u->get('userName'))), 'level' => (string) $u->get('title')];
        }

        $def = $this->user->getId();
        $lead = $this->em->getEntityById('Lead', (string) $request->getQueryParam('leadId'));

        if ($lead) {
            $d = (string) $lead->get('description');
            $o = self::line($d, 'Referral owner');
            $w = $o !== '' ? $this->em->getEntityById('User', $o) : $this->ownerByRef(self::line($d, 'Referral'));

            if (!$w && self::line($d, 'Told us') !== '') {
                $t = strtolower(self::line($d, 'Told us'));

                foreach ($out as $x) {
                    if (strtolower($x['name']) === $t || strtolower(preg_replace('/ \(.*$/', '', $x['name']) ?? '') === $t) { $def = $x['id']; break; }
                }
            }

            if ($w) {
                $def = $w->getId();
            }

            $came = $w ? 'LINK OF ' . strtoupper((string) $w->get('name')) : (self::line($d, 'Told us') !== '' ? 'TOLD US: ' . strtoupper(self::line($d, 'Told us')) : 'WEBSITE (NO LINK)');
        }

        return ['owners' => $out, 'default' => $def, 'came' => $came ?? ''];
    }

    public function postActionReject(Request $request, Response $response): array
    {
        $lead = $this->lead($request);
        $lead->set('status', 'Dead');
        $this->em->saveEntity($lead);
        $this->audit($lead, 'rejected');

        return ['ok' => true];
    }

    public function postActionApprove(Request $request, Response $response): array
    {
        $lead = $this->lead($request);
        if ($lead->get('status') === 'Converted') {
            throw new BadRequest('This application is already approved.');
        }
        $d = (string) $lead->get('description');
        $agency = strtoupper(trim((string) $lead->get('accountName')));
        $first = strtoupper(trim((string) $lead->get('firstName')));
        $last = strtoupper(trim((string) $lead->get('lastName')));
        $full = trim($first . ' ' . ($last !== $first ? $last : ''));
        $email = (string) $lead->get('emailAddress');
        $phone = (string) $lead->get('phoneNumber');
        if ($agency === '') {
            throw new BadRequest('The application has no agency name.');
        }

        /* username: the one asked for, else made from the agency name; always unique */
        $want = strtolower(preg_replace('/[^a-z0-9._-]/i', '', self::line($d, 'Preferred portal username')) ?? '');
        if (strlen($want) < 3) {
            $want = strtolower(substr(preg_replace('/[^a-z0-9]/i', '', $agency) ?? '', 0, 14));
        }
        if (strlen($want) < 3) {
            $want = 'agent' . random_int(100, 999);
        }
        $uname = $want;
        $n = 1;
        while ($this->em->getRDBRepository('User')->where(['userName' => $uname])->findOne()) {
            $uname = $want . (++$n);
        }

        $portals = $this->roleIds('Portal', ['Agent Portal']);
        $roles = $this->roleIds('PortalRole', ['Agent Base', 'Agent Booking', 'Agent Groups', 'Agent Packages', 'Agent Vouchers']);
        if (!$portals || count($roles) < 5) {
            throw new BadRequest('The agent portal or its roles are missing.');
        }

        /* HKREF83: the owner is the one the admin picked, else the owner of the referral link, else the admin */
        $parent = $this->user->getId();
        $own = null;
        $body = $request->getParsedBody();
        $pick = is_object($body) ? (string) ($body->parentId ?? '') : (string) ($body['parentId'] ?? '');

        if (!$this->user->isAdmin()) {
            $pick = $this->user->getId(); /* a Sub Admin's approval always lands in his own team */
        }

        if ($pick !== '' && $pick !== $this->user->getId()) {
            $own = $this->em->getEntityById('User', $pick);

            if (!$own || !in_array((string) $own->get('title'), ['Sub Admin', 'Agent'], true) || !$own->get('isActive')) {
                throw new BadRequest('Choose a Sub Admin or an Agent, or yourself.');
            }
        } elseif ($pick === '') {
            $own = $this->ownerByRef(self::line($d, 'Referral'));
        }

        if ($own) {
            $parent = $own->getId();
        }

        if (!$this->user->isAdmin()) {
            $own = null;
            $parent = $this->user->getId();
        }

        $sub = $own && (string) $own->get('title') === 'Agent';
        $subAcc = null;
        $subAgentId = null;

        if ($sub) {
            $subAcc = (string) ($own->getLinkMultipleIdList('accounts')[0] ?? '');
            $ta = $subAcc !== '' ? $this->em->getRDBRepository('CTravelAgent')->where(['accountId' => $subAcc])->findOne() : null;
            $subAgentId = $ta ? $ta->getId() : null;

            if ($subAcc === '' || !$subAgentId) {
                throw new BadRequest('That agent has no company record yet.');
            }

            $roles = $this->roleIds('PortalRole', ['Sub Agent Base', 'Sub Agent Booking', 'Sub Agent Groups', 'Sub Agent Packages', 'Sub Agent Vouchers']);

            if (count($roles) < 5) {
                throw new BadRequest('The Sub Agent roles are missing.');
            }
        }

        $chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $pass = '';
        for ($i = 0; $i < 10; $i++) {
            $pass .= $chars[random_int(0, strlen($chars) - 1)];
        }

        $account = $sub ? $this->em->getEntityById('Account', $subAcc) : $this->em->createEntity('Account', ['name' => $agency, 'type' => 'Customer']);
        $agent = $sub ? $this->em->getEntityById('CTravelAgent', $subAgentId) : $this->em->createEntity('CTravelAgent', [
            'name' => $agency, 'companyName' => $agency, 'contactPerson' => $full, 'phone' => $phone, 'email' => $email,
            'agentStatus' => 'Active', 'accountId' => $account->getId(),
            'portalGroups' => true, 'portalPackages' => true, 'portalVouchers' => true, 'portalBooking' => true,
        ]);
        $contact = $this->em->createEntity('Contact', ['firstName' => $first, 'lastName' => $last !== '' ? $last : '-', 'accountId' => $account->getId()]);
        $u = $this->em->createEntity('User', [
            'userName' => $uname, 'firstName' => $first, 'lastName' => $last !== '' ? $last : '-', 'emailAddress' => $email !== '' ? $email : null,
            'password' => $this->hash->hash($pass), 'hkMustChange' => true, 'isActive' => true, 'reportsToId' => $parent, 'title' => $sub ? 'Sub Agent' : 'Agent',
            'type' => 'portal', 'portalsIds' => $portals, 'portalRolesIds' => $roles, 'accountsIds' => [$account->getId()], 'contactId' => $contact->getId(),
        ]);
        if (!$sub) {
            $agent->set('portalUserId', $u->getId());
            $this->em->saveEntity($agent, ['skipPortalSync' => true]);
        }

        $lead->set('status', 'Converted');
        try { $lead->set('createdAccountId', $account->getId()); } catch (\Throwable $e) {}
        $this->em->saveEntity($lead);
        $this->audit($lead, 'approved');

        if ($own) {
            $this->notify([$own->getId()], strtoupper($full) . ' IS NOW IN YOUR MY TEAM' . ($sub ? ' AS A SUB AGENT.' : '.'));
        }

        $site = 'https://crm.nebrasumrah.com/portal/';
        $msg = "Assalam o Alaikum $full,\n\nYour agent account for $agency is approved.\n\nPortal: $site\nUsername: $uname\nTemporary password: $pass\n\nPlease sign in and change your password right away (Profile > Change Password).\n\nNebras Travel";

        /* e-mail goes out only when the CRM has a mail server entered */
        $mailed = false;
        if ($email !== '' && $this->config->get('smtpServer') && $this->config->get('outboundEmailFromAddress')) {
            try {
                $mail = $this->em->getNewEntity('Email');
                $mail->set(['subject' => 'Your Nebras agent account', 'body' => $msg, 'isHtml' => false, 'to' => $email]);
                $this->factory->create(\Espo\Core\Mail\EmailSender::class)->send($mail);
                $mailed = true;
            } catch (\Throwable $e) {
                $mailed = false;
            }
        }

        return ['ok' => true, 'userName' => $uname, 'password' => $pass, 'message' => $msg, 'mailed' => $mailed, 'phone' => $phone, 'email' => $email, 'agentId' => $sub ? '' : $agent->getId(), 'underSubAdmin' => $parent !== $this->user->getId(), 'level' => $sub ? 'Sub Agent' : 'Agent', 'underName' => $own ? (string) $own->get('name') : ''];
    }

    /** Admin: gives the agent's portal login a NEW temporary password (the old one cannot be read back) and returns the message to send. */
    public function postActionCredentials(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden('Only the admin can do this.');
        }
        $b = $request->getParsedBody();
        $id = is_object($b) ? (string) ($b->agentId ?? '') : (string) ($b['agentId'] ?? '');
        $agent = $this->em->getEntityById('CTravelAgent', $id);
        $u = $agent && $agent->get('portalUserId') ? $this->em->getEntityById('User', (string) $agent->get('portalUserId')) : null;
        if (!$agent || !$u) {
            throw new BadRequest('This agent has no portal login yet.');
        }
        $chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        $pass = '';
        for ($i = 0; $i < 10; $i++) {
            $pass .= $chars[random_int(0, strlen($chars) - 1)];
        }
        $u->set('password', $this->hash->hash($pass));
        $u->set('hkMustChange', true);
        $this->em->saveEntity($u);

        $name = (string) $agent->get('contactPerson') ?: (string) $u->get('name');
        $uname = (string) $u->get('userName');
        $site = 'https://crm.nebrasumrah.com/portal/';
        $msg = "Assalam o Alaikum $name,\n\nYour login for " . $agent->get('companyName') . " on the Nebras agent portal:\n\nPortal: $site\nUsername: $uname\nTemporary password: $pass\n\nPlease sign in and change your password right away (Profile > Change Password).\n\nNebras Travel";

        return ['ok' => true, 'userName' => $uname, 'password' => $pass, 'message' => $msg, 'phone' => (string) $agent->get('phone'), 'email' => (string) $agent->get('email'), 'mailed' => false];
    }
}
