<?php

namespace Espo\Custom\Classes\HotelKurki\Office;

use Espo\ORM\EntityManager;

/** Which office a voucher belongs to (creator -> up the reports-to chain to a Sub Admin) and that office's print branding. */
class Brand
{
    private const OFFICES = [
        'skypass' => ['file' => 'skypass-logo.png', 'name' => 'SKYPASS TRAVEL & TOUR'],
        'skypass123' => ['file' => 'skypass-logo.png', 'name' => 'SKYPASS TRAVEL & TOUR'],
    ];

    /** @return array{logo:string,name:string}|null null = Nebras own voucher */
    public static function of(EntityManager $em, $voucher): ?array
    {
        $uid = $voucher->get('createdById');

        for ($i = 0; $uid && $i < 8; $i++) {
            $u = $em->getEntityById('User', $uid);

            if (!$u) {
                return null;
            }

            if ($u->get('title') === 'Sub Admin') {
                $o = self::OFFICES[strtolower((string) $u->get('userName'))] ?? null;

                return $o ? ['logo' => 'client/custom/res/offices/' . $o['file'], 'name' => $o['name']] : null;
            }

            $uid = $u->get('reportsToId');
        }

        return null;
    }
}
