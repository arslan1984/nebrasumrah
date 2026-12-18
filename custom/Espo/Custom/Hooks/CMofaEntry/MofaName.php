<?php

namespace Espo\Custom\Hooks\CMofaEntry;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * "Mutamer Name" = the person's own name without the father's name.
 * Order of trust: name typed by us (shortName) > the part of the MOFA name before the father's name (givenName) > full MOFA name.
 * When the sheet gives no split, nameCheck is set so the row can be fixed on the Fix Names page. Voucher rows follow the name.
 */
class MofaName implements BeforeSave, AfterSave
{
    public static int $order = 12;

    public function __construct(private EntityManager $em) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        $short = trim((string) $entity->get('shortName'));
        $given = trim((string) $entity->get('givenName'));
        $full = trim((string) $entity->get('name'));

        if ($short !== '') {
            $short = mb_strtoupper($short);
            $entity->set('shortName', $short);
        }

        $entity->set('mutamerName', $short !== '' ? $short : ($given !== '' ? $given : $full));
        $entity->set('nameCheck', $short === '' && $given === '');
    }

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $vid = (string) $entity->get('hotelVoucherId');
        $code = (string) $entity->get('mutamerCode');

        if ($entity->isNew() || $vid === '' || $code === '' || !$entity->isAttributeChanged('mutamerName')) {
            return;
        }

        $v = $this->em->getEntityById('CHotelVoucher', $vid);
        $rows = $v ? json_decode((string) $v->get('mutamers'), true) : null;

        if (!$v || !is_array($rows)) {
            return;
        }

        $old = (string) $entity->getFetched('mutamerName');
        $new = (string) $entity->get('mutamerName');
        $changed = false;

        foreach ($rows as &$r) {
            if (($r['code'] ?? '') === $code && ($r['name'] ?? '') !== $new) {
                $r['name'] = $new;
                $changed = true;
            }
        }

        unset($r);

        if (!$changed) {
            return;
        }

        $v->set('mutamers', json_encode($rows, JSON_UNESCAPED_UNICODE));
        $v->set('guestNames', implode(', ', array_map(fn($r) => $r['name'] ?? '', $rows)));

        if ($old !== '' && (string) $v->get('familyHead') === $old) {
            $v->set('familyHead', $new);
        }

        $this->em->saveEntity($v, ['hkMofaLink' => true]);
    }
}
