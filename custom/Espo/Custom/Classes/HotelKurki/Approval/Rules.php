<?php

namespace Espo\Custom\Classes\HotelKurki\Approval;

use Espo\Entities\User;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Change log + "main changes need the Super Admin" rules.
 * Used by the record hooks (changes made from the screens / API) and by the Umrah sheet.
 * Test switch: put the word on in data/hk-approval-test.flag and the Super Admin is treated like a Sub Admin (delete it afterwards).
 */
class Rules
{
    public const FLAG = 'data/hk-approval-test.flag';

    /** diff + user, kept between the "before" and the "after" hook of one save */
    public static array $stash = [];

    private const SKIP = ['modifiedAt', 'modifiedById', 'modifiedByName', 'createdAt', 'createdById', 'createdByName', 'deleted', 'id', 'isFollowed', 'followersIds', 'followersNames', 'followersColumns', 'versionNumber', 'streamUpdatedAt'];

    /** always needs approval (create, change, delete) */
    private const ALWAYS = ['CRateCard', 'CTransportRate', 'CServiceRate', 'CAgentDiscount', 'CHoldRule'];

    /** change and delete need approval (new records are fine: the system posts them) */
    private const MONEY = ['CPayment', 'CAgentLedger', 'CJournal', 'CLedger', 'CFinance', 'CSupplierPayment', 'CFinAccount', 'CAccount', 'CSupplier', 'CCharge', 'CTravelAgent'];

    /** delete needs approval; a change needs approval when a price / seat field changes */
    private const PRICED = ['CPackage', 'CPackageLot', 'CAirGroup', 'CSeatLot'];

    /** only delete needs approval */
    private const DELETE_ONLY = ['CHotel', 'CRoom', 'CBooking', 'CGroupBooking', 'CPackageBooking', 'CMofaEntry', 'CHotelVoucher'];

    public const PRICE_RE = '/price|fare|rate|seat|amount|ticket|visa|total|discount|commission|currency|roe|infant/i';

    public static function restricted(User $u): bool
    {
        if ($u->isSystem() || $u->isPortal()) {
            return false;
        }

        if ($u->isAdmin()) {
            return self::testOn();
        }

        return true;
    }

    public static function testOn(): bool
    {
        return file_exists(self::FLAG) && trim((string) @file_get_contents(self::FLAG)) === 'on';
    }

    public static function trackedTypes(): array
    {
        return array_merge(self::ALWAYS, self::MONEY, self::PRICED, self::DELETE_ONLY);
    }

    public static function levelOf(User $u): string
    {
        if ($u->isAdmin()) {
            return 'Super Admin';
        }

        $l = (string) $u->get('hkLevel');
        $t = (string) $u->get('title');

        if (!in_array($l, ['Sub Admin', 'Agent', 'Sub Agent', 'Office Staff'], true)) {
            $l = $t; // My Team stores the level in the person's title
        }

        if ($u->isPortal()) {
            return $l === 'Sub Agent' ? 'Sub Agent' : 'Agent';
        }

        if (in_array($l, ['Sub Admin', 'Office Staff'], true)) {
            return $l;
        }

        /* the department logins made on the Staff page (Pakistan Office, KSA, Accounts, Transport, Housekeeping) */
        if (in_array($t, ['Pakistan Office', 'KSA', 'Accounts', 'Transport', 'Housekeeping'], true)) {
            return 'Staff';
        }

        return 'Sub Admin';
    }

    public static function human(string $a): string
    {
        $a = preg_replace('/Id$/', '', $a);

        return ucwords(trim(preg_replace('/(?<!^)[A-Z]/', ' $0', $a)));
    }

    public static function scalar($v): string
    {
        if (is_array($v) || is_object($v)) {
            return json_encode($v, JSON_UNESCAPED_UNICODE);
        }

        if ($v === null || $v === '') {
            return '-';
        }

        if (is_bool($v)) {
            return $v ? 'Yes' : 'No';
        }

        return (string) $v;
    }

    /** @return array<string,array{old:mixed,new:mixed}> */
    public static function diff(Entity $e, bool $new): array
    {
        $out = [];

        foreach ($e->getAttributeList() as $a) {
            if (in_array($a, self::SKIP, true) || (substr($a, -4) === 'Name' && $e->hasAttribute(substr($a, 0, -4) . 'Id'))) {
                continue;
            }

            if ($new) {
                $v = $e->get($a);

                if ($v !== null && $v !== '' && $v !== [] && $v !== false) {
                    $out[$a] = ['old' => null, 'new' => $v];
                }

                continue;
            }

            if ($e->isAttributeChanged($a)) {
                $out[$a] = ['old' => $e->getFetched($a), 'new' => $e->get($a)];
            }
        }

        return $out;
    }

    /** reason text when this change needs the Super Admin, otherwise null */
    public static function needsApproval(string $type, string $action, Entity $e, array $changes): ?string
    {
        $type = trim($type);

        if (in_array($type, self::ALWAYS, true)) {
            return 'Rates and price lists can only be changed by the Super Admin.';
        }

        if ($action === 'Delete' && in_array($type, array_merge(self::MONEY, self::PRICED, self::DELETE_ONLY), true)) {
            return 'Deleting this record needs the Super Admin.';
        }

        if ($action === 'Update') {
            if (in_array($type, self::MONEY, true) && $changes) {
                return 'Accounting records and agent details can only be changed by the Super Admin.';
            }

            if (in_array($type, self::PRICED, true)) {
                foreach (array_keys($changes) as $a) {
                    if (preg_match(self::PRICE_RE, $a)) {
                        return 'Prices and seat counts can only be changed by the Super Admin.';
                    }
                }
            }

            if ($type === 'CHotelVoucher' && $e->getFetched('status') === 'Approved' && isset($changes['status'])) {
                return 'The status of an Approved voucher can only be changed by the Super Admin.';
            }
        }

        return null;
    }

    public static function describe(array $changes, int $max = 12): string
    {
        $lines = [];

        foreach ($changes as $a => $c) {
            $lines[] = self::human($a) . ': ' . self::scalar($c['old'] ?? null) . '  →  ' . self::scalar($c['new'] ?? null);

            if (count($lines) >= $max) {
                $lines[] = '… and ' . (count($changes) - $max) . ' more';
                break;
            }
        }

        return implode("\n", $lines);
    }

    public static function label(string $type): string
    {
        $map = ['CRateCard' => 'Rate Sheet', 'CTransportRate' => 'Transport Rate', 'CServiceRate' => 'Service Rate', 'CAgentDiscount' => 'Agent Discount', 'CHoldRule' => 'Hold Rule',
            'CPayment' => 'Payment', 'CAgentLedger' => 'Agent Ledger', 'CJournal' => 'Journal', 'CLedger' => 'Ledger', 'CFinance' => 'Finance', 'CSupplierPayment' => 'Supplier Payment',
            'CFinAccount' => 'Finance Account', 'CAccount' => 'Account', 'CSupplier' => 'Supplier', 'CCharge' => 'Charge', 'CTravelAgent' => 'Travel Agent', 'CPackage' => 'Package',
            'CPackageLot' => 'Package Seats', 'CAirGroup' => 'Group', 'CSeatLot' => 'Group Seats', 'CHotel' => 'Hotel', 'CRoom' => 'Room', 'CBooking' => 'Booking', 'CGroupBooking' => 'Group Booking',
            'CPackageBooking' => 'Package Booking', 'CMofaEntry' => 'MOFA Entry', 'CHotelVoucher' => 'Travel Voucher', 'UmrahPlan' => 'Umrah Packages Sheet'];

        return $map[$type] ?? $type;
    }

    public static function targetName(Entity $e): string
    {
        foreach (['name', 'voucherNo', 'bookingNumber'] as $f) {
            if ($e->hasAttribute($f) && $e->get($f)) {
                return (string) $e->get($f);
            }
        }

        return (string) $e->getId();
    }

    private static function notifyAdmins(EntityManager $em, string $text, ?string $relType, ?string $relId, string $exceptId): void
    {
        foreach ($em->getRDBRepository('User')->where(['type' => 'admin', 'isActive' => true])->find() as $a) {
            if ($a->getId() === $exceptId && !self::testOn()) {
                continue;
            }

            $em->createEntity('Notification', ['type' => 'Message', 'message' => $text, 'userId' => $a->getId(), 'relatedType' => $relType, 'relatedId' => $relId]);
        }
    }

    /** write one change-log row; the Super Admin is notified when somebody else made the change */
    public static function log(EntityManager $em, User $u, string $action, string $type, string $id, string $name, array $changes): void
    {
        if ($action === 'Updated' && !$changes) {
            return;
        }

        $who = (string) ($u->get('name') ?: $u->get('userName'));
        $label = self::label($type);
        $details = $action === 'Deleted' ? 'Record deleted.' : self::describe($changes);
        $log = $em->createEntity('CChangeLog', [
            'name' => $label . ' ' . $name . ' - ' . $action,
            'actor' => $who, 'actorId' => $u->getId(), 'level' => self::levelOf($u),
            'action' => $action, 'targetType' => $label, 'targetId' => $id, 'targetName' => $name,
            'details' => $details, 'changes' => json_encode($changes, JSON_UNESCAPED_UNICODE),
        ]);

        if (!$u->isAdmin() || self::testOn()) {
            $parts = array_map(fn($a) => self::human($a), array_slice(array_keys($changes), 0, 4));
            self::notifyAdmins($em, $who . ' (' . self::levelOf($u) . ') ' . strtolower($action) . ' ' . $label . ' ' . $name . ($parts ? ' - changed: ' . implode(', ', $parts) : ''), 'CChangeLog', $log->getId(), $u->getId());
        }
    }

    /** put a change on hold for the Super Admin */
    public static function request(EntityManager $em, User $u, string $type, string $action, string $id, string $name, array $changes, string $reason, ?array $extra = null): Entity
    {
        $who = (string) ($u->get('name') ?: $u->get('userName'));
        $label = self::label($type);
        $req = $em->createEntity('CChangeRequest', [
            'name' => $label . ' ' . $name . ' - ' . $action,
            'requester' => $who, 'requesterId' => $u->getId(), 'level' => self::levelOf($u),
            'targetType' => $type, 'targetLabel' => $label, 'targetId' => $id, 'targetName' => $name, 'action' => $action,
            'reason' => $reason, 'details' => $action === 'Delete' ? 'Delete this record.' : ($extra['summary'] ?? self::describe($changes)),
            'payload' => json_encode($extra['payload'] ?? $changes, JSON_UNESCAPED_UNICODE), 'status' => 'Pending',
        ]);

        self::notifyAdmins($em, $who . ' (' . self::levelOf($u) . ') needs your approval: ' . $action . ' ' . $label . ' ' . $name, 'CChangeRequest', $req->getId(), $u->getId());

        return $req;
    }
}
