<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/* HKGS315 */
/** Passengers booked from a group hold: the seats leave the hold (the package keeps the same total). When no seat is left the hold is closed. */
class GroupBatch implements AfterSave
{
    public static int $order = 30;

    public function __construct(private EntityManager $em) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if (!$entity->isNew() || $entity->get('tba') || trim((string) $entity->get('tbaLineOf')) === '') {
            return;
        }

        $p = $this->em->getEntityById('CPackageBooking', trim((string) $entity->get('tbaLineOf')));

        if (!$p || !$p->get('tba')) {
            return;
        }

        $held = json_decode((string) $p->get('passengers'), true);
        $held = is_array($held) ? array_values($held) : [];
        $take = json_decode((string) $entity->get('passengers'), true);
        $take = is_array($take) ? $take : [];

        foreach ($take as $t) {
            $at = null;

            foreach ($held as $i => $h) {
                if (($h['type'] ?? '') === ($t['type'] ?? '')) {
                    $at = $i;
                    break;
                }
            }

            if ($at === null && ($t['type'] ?? '') !== 'Infant') { /* HKNS388: an infant booked without a held infant takes no adult's seat */
                $at = -1;

                foreach ($held as $i => $h) {
                    if (($h['type'] ?? '') !== 'Infant') {
                        $at = $i;
                    }
                }
            }

            if ($at === null) {
                $at = -1;
            }

            if ($at >= 0) {
                array_splice($held, $at, 1);
            }
        }

        $seatsLeft = count(array_filter($held, fn($h) => ($h['type'] ?? '') !== 'Infant')); /* HKNS388 */

        if ($seatsLeft === 0) {
            $held = [];
        }

        $p->set('passengers', json_encode(array_values($held)));
        $p->set('seats', $seatsLeft);

        if (!$held) {
            $p->set('tbaClosed', true);
            $p->set('holdExpiry', null);
        }

        $this->em->saveEntity($p, ['skipHooks' => true, 'silent' => true]);
    }
}

// HKNS388
