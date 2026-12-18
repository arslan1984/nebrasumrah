<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Entities\User;
use Espo\ORM\EntityManager;

/** Who may change rooms: administrators and users with the "KSA Team" role (directly or through a team). */
class KsaAccess
{
    public const ROLE = 'KSA Team';

    /** Screens of the KSA staff app. */
    public const SCREENS = ['home' => 'Home', 'cio' => 'In / Out', 'kb' => 'Kurki', 'hk' => 'Cleaning', 'trn' => 'Transport', 'vou' => 'Vouchers', 'wlk' => 'Walk-in'];

    private static function file(): string
    {
        return dirname(__DIR__, 5) . '/data/ksa-screens.json';
    }

    /** @return array<string, array<int, string>> user id => screens */
    private static function map(): array
    {
        $j = @file_get_contents(self::file());
        $m = $j ? json_decode($j, true) : [];

        return is_array($m) ? $m : [];
    }

    /** Screens saved for one login (empty = all). */
    public static function tabsOf(string $userId): array
    {
        $t = self::map()[$userId] ?? [];

        return is_array($t) ? array_values(array_intersect(array_keys(self::SCREENS), $t)) : [];
    }

    public static function saveTabs(string $userId, array $tabs): array
    {
        $m = self::map();
        $tabs = array_values(array_intersect(array_keys(self::SCREENS), $tabs));

        if ($tabs) {
            $m[$userId] = $tabs;
        } else {
            unset($m[$userId]);
        }

        file_put_contents(self::file(), json_encode($m), LOCK_EX);

        return $tabs;
    }

    /** Screens given to this person: null means all of them (nothing chosen yet, or an administrator). */
    public static function screens(User $user): ?array
    {
        if ($user->isAdmin() || $user->isSystem()) {
            return null;
        }

        $t = self::tabsOf($user->getId());

        return $t ? $t : null;
    }

    /** True when the person may use at least one of these screens. */
    public static function allows(User $user, array $any): bool
    {
        $s = self::screens($user);

        return $s === null || count(array_intersect($s, $any)) > 0;
    }

    public static function may(EntityManager $em, User $user): bool
    {
        if ($user->isAdmin() || $user->isSystem()) {
            return true;
        }

        try {
            foreach ($em->getRDBRepository('User')->getRelation($user, 'roles')->find() as $r) {
                if (strcasecmp((string) $r->get('name'), self::ROLE) === 0) {
                    return true;
                }
            }

            foreach ($em->getRDBRepository('User')->getRelation($user, 'teams')->find() as $t) {
                foreach ($em->getRDBRepository('Team')->getRelation($t, 'roles')->find() as $r) {
                    if (strcasecmp((string) $r->get('name'), self::ROLE) === 0) {
                        return true;
                    }
                }
            }
        } catch (\Throwable $e) {
            return false;
        }

        return false;
    }
}
