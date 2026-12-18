<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\UbHold;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * HKHOLD190: a UB holds space in the Kurki (no confirmation number) and the Hotel line of the review turns Done by itself.
 * The space is released when the booking is cancelled or expires, and when the hotel or rooms change it is held again for the new plan.
 * At UV the hold ends and the Travel Voucher takes the space and makes the confirmation number.
 */
class Hold implements BeforeSave
{
    public static int $order = 22;

    private const HOTEL = 3;

    public function __construct(private EntityManager $em, private UbHold $hold) {}

    private function log(Entity $b, string $act, string $note): void
    {
        $l = json_decode((string) $b->get('reviewLog'), true);
        $l = is_array($l) ? $l : [];
        $l[] = ['at' => gmdate('Y-m-d H:i:s'), 'by' => 'KURKI (AUTO)', 'act' => $act, 'note' => $note];
        $b->set('reviewLog', json_encode($l));
    }

    private function line(Entity $b, int $state, string $by): void
    {
        $d = json_decode((string) $b->get('departments'), true);
        $d = is_array($d) ? $d : [];
        $d[self::HOTEL] = ['s' => $state, 'by' => $by, 'at' => gmdate('Y-m-d H:i:s')];
        $b->set('departments', json_encode($d));
    }

    private function notify(Entity $b, string $text): void
    {
        try {
            foreach ($this->em->getRDBRepository('User')->where(['type' => ['admin', 'regular'], 'isActive' => true])->find() as $u) {
                $d = $u->get('cDepartments');

                if (!$u->isAdmin() && !(is_array($d) && in_array('hotel', $d, true))) {
                    continue;
                }

                try {
                    $this->em->createEntity('Notification', ['type' => 'Message', 'userId' => $u->getId(), 'message' => $text, 'relatedType' => 'CPackageBooking', 'relatedId' => $b->getId()]);
                } catch (\Throwable $x) {
                }
            }
        } catch (\Throwable $x) {
        }
    }

    public function beforeSave(Entity $b, SaveOptions $options): void
    {
        $had = trim((string) $b->getFetched('spaceHold')) !== '' || trim((string) $b->get('spaceHold')) !== '';

        try {
            if (!UbHold::live($b)) {
                if ($had) {
                    $why = (string) $b->get('stage') === 'TV' ? 'UV issued: the space goes to the Travel Voucher, which makes the confirmation number'
                        : 'Booking ' . strtolower((string) ($b->get('flowStatus') ?: $b->get('status'))) . ': space released back to the Kurki';
                    $b->set('spaceHold', '');
                    $this->log($b, 'hold', $why);
                }

                return;
            }

            $r = $this->hold->apply($b, (bool) $options->get('hkHoldRecheck'));

            if (!$r['notes']) {
                return;
            }

            $this->log($b, 'hold', ($had ? 'Space checked again. ' : 'Space held at UB. ') . implode('; ', $r['notes']));

            $d = json_decode((string) $b->get('departments'), true);
            $cur = is_array($d) ? ($d[self::HOTEL] ?? []) : [];
            $auto = (string) ($cur['by'] ?? '') === 'KURKI (AUTO)';

            if ($r['state'] === 'held') {
                $this->line($b, 2, 'KURKI (AUTO)');
            } elseif ($auto || (int) ($cur['s'] ?? 0) === 0) {
                $this->line($b, 0, '');
            }

            if ($r['full']) {
                $this->notify($b, 'NO SPACE for UB# ' . $b->get('name') . ': ' . implode(', ', $r['full']) . '. Open the review and choose what to do.');
            }
        } catch (\Throwable $x) {
            /* the hold never blocks a booking */
        }
    }
}
