<?php

namespace Espo\Custom\Hooks\CPackageLot;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** Seats that are already booked cannot be closed: open seats may never drop below booked seats. */
class Guard implements BeforeSave, BeforeRemove
{
    public static int $order = 5;

    public function __construct(private EntityManager $em) {}

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        $pid = $e->get('packageId');

        if (!$pid) {
            return;
        }

        $open = 0;

        foreach ($this->em->getRDBRepository('CPackageLot')->where(['packageId' => $pid])->find() as $l) {
            if ($l->getId() !== $e->getId()) {
                $open += (int) $l->get('seatsOpened');
            }
        }

        $open += (int) $e->get('seatsOpened');
        $this->check($pid, $open);
    }

    public function beforeRemove(Entity $e, RemoveOptions $o): void
    {
        $pid = $e->get('packageId');

        if (!$pid) {
            return;
        }

        $open = 0;

        foreach ($this->em->getRDBRepository('CPackageLot')->where(['packageId' => $pid])->find() as $l) {
            if ($l->getId() !== $e->getId()) {
                $open += (int) $l->get('seatsOpened');
            }
        }

        $this->check($pid, $open);
    }

    private function check(string $pid, int $open): void
    {
        $booked = 0;
        $now = time();

        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['packageId' => $pid, 'status' => ['On Hold', 'Confirmed']])->find() as $b) {
            if ($b->get('status') === 'On Hold' && $b->get('holdExpiry') && strtotime($b->get('holdExpiry') . ' UTC') < $now) {
                continue;
            }

            $booked += (int) $b->get('seats');
        }

        if ($open < $booked) {
            throw new BadRequest($booked . ' seat(s) are already booked on this package. Open seats cannot go below that.');
        }
    }
}
