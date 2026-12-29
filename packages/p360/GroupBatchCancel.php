<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/* HKCB360 */
/** A booking taken from a group hold is cancelled or expires: its seats go back to the hold while the hold is still open (the deadline has not passed). After that they go back to the package as before. */
class GroupBatchCancel implements AfterSave
{
    public static int $order = 31;

    public function __construct(private EntityManager $em) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->isNew() || $entity->get('tba') || trim((string) $entity->get('tbaLineOf')) === '') {
            return;
        }

        if (!$entity->isAttributeChanged('status') || !in_array((string) $entity->get('status'), ['Cancelled', 'Expired'], true)) {
            return;
        }

        if (in_array((string) $entity->getFetched('status'), ['Cancelled', 'Expired'], true)) {
            return;
        }

        $p = $this->em->getEntityById('CPackageBooking', trim((string) $entity->get('tbaLineOf')));

        if (!$p || !$p->get('tba') || in_array((string) $p->get('status'), ['Cancelled', 'Expired', 'Voided'], true)) {
            return;
        }

        $dl = (string) $p->get('tbaDeadline');

        if ($dl === '' || strtotime($dl . ' UTC') <= time()) {
            return;
        }

        $held = json_decode((string) $p->get('passengers'), true);
        $held = is_array($held) ? array_values($held) : [];
        $back = json_decode((string) $entity->get('passengers'), true);
        $back = is_array($back) ? $back : [];

        foreach ($back as $t) {
            $held[] = ['type' => $t['type'] ?? 'Adult', 'room' => 'Sharing', 'reserved' => true, 'seatHold' => true];
        }

        if (!$back) {
            return;
        }

        $p->set('passengers', json_encode(array_values($held)));
        $p->set('seats', count($held));
        $p->set('tbaClosed', false);
        $p->set('holdExpiry', $dl);

        $this->em->saveEntity($p, ['skipHooks' => true, 'silent' => true]);
    }
}
