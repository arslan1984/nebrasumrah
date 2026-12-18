<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Keeps the MOFA Register in step with a Travel Voucher: every mutamer row that carries a MOFA code
 * is linked to this voucher (moved off any other voucher), rows taken out are set free again.
 * Each mutamer keeps his own group number, so one voucher can hold people of several MOFA groups.
 */
class MofaLink implements AfterSave
{
    public static int $order = 30;

    public function __construct(private EntityManager $em) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if ($options->get('hkMofaLink')) {
            return;
        }

        $rows = json_decode((string) $entity->get('mutamers'), true);
        $rows = is_array($rows) ? $rows : [];
        $codes = [];

        foreach ($rows as $r) {
            if (!empty($r['code'])) {
                $codes[(string) $r['code']] = true;
            }
        }

        $id = $entity->getId();
        $repo = $this->em->getRDBRepository('CMofaEntry');

        foreach ($repo->where(['hotelVoucherId' => $id])->find() as $e) {
            if (!isset($codes[(string) $e->get('mutamerCode')])) {
                $e->set('hotelVoucherId', null);
                $this->em->saveEntity($e, ['hkMofaLink' => true]);
            }
        }

        if (!$codes) {
            return;
        }

        $off = [];

        foreach ($repo->where(['mutamerCode' => array_keys($codes)])->find() as $e) {
            $old = (string) $e->get('hotelVoucherId');

            if ($old === $id) {
                continue;
            }

            if ($old !== '') {
                $off[$old][] = (string) $e->get('mutamerCode');
            }

            $e->set('hotelVoucherId', $id);
            $this->em->saveEntity($e, ['hkMofaLink' => true]);
        }

        foreach ($off as $oid => $list) {
            $o = $this->em->getEntityById('CHotelVoucher', (string) $oid);
            $rs = $o ? json_decode((string) $o->get('mutamers'), true) : null;

            if (!$o || !is_array($rs)) {
                continue;
            }

            $rs = array_values(array_filter($rs, fn($r) => !in_array((string) ($r['code'] ?? ''), $list, true)));
            $n = count($rs);
            $o->set('mutamers', json_encode($rs, JSON_UNESCAPED_UNICODE));
            $o->set('guestNames', implode(', ', array_map(fn($r) => $r['name'] ?? '', $rs)));
            $o->set('pax', $n);
            $o->set('adults', $n);
            $o->set('beds', $n);
            $this->em->saveEntity($o, ['hkMofaLink' => true]);
        }
    }
}
