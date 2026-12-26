<?php

namespace Espo\Custom\Classes\Jobs;

use Espo\Custom\Classes\HotelKurki\SeatSync;
use Espo\ORM\EntityManager;

/** Releases every booking whose payment hold has run out: status Expired, seats back on sale. */
class ReleaseHolds
{
    public function __construct(private EntityManager $em, private SeatSync $seats) {}

    public function run(): int
    {
        $n = 0;
        $now = gmdate('Y-m-d H:i:s');

        /* HKTBA271: TBA groups at their deadline: seats without a passenger go back to the flight */
        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['tba' => true, 'tbaClosed' => false, 'status' => 'On Hold', 'stage' => 'UR', 'tbaDeadline<' => $now])->find() as $t) {
            if (\Espo\Custom\Classes\HotelKurki\Tba::release($this->em, $t)) {
                $n++;
                $this->seats->package((string) $t->get('packageId'));
            }
        }

        foreach ([['CPackageBooking', 'packageId', 'package'], ['CGroupBooking', 'groupId', 'group']] as [$scope, $key, $fn]) {
            $touch = [];

            foreach ($this->em->getRDBRepository($scope)->where(['status' => 'On Hold', 'holdExpiry<' => $now])->find() as $b) {
                $b->set('status', 'Expired');

                if ($scope === 'CPackageBooking') {
                    $b->set('flowStatus', 'Expired');
                }

                $this->em->saveEntity($b, ['skipHooks' => true, 'silent' => true]);
                $touch[(string) $b->get($key)] = true;
                $n++;
            }

            foreach (array_keys($touch) as $id) {
                if ($id !== '') {
                    $this->seats->$fn($id);
                }
            }
        }

        /* a hold that already ran out under the old release left its status line on "On Hold": put it right */
        $fix = [];

        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['status' => 'Expired', 'flowStatus' => ['Reserved', 'Awaiting Passenger Details']])->find() as $b) {
            $b->set('flowStatus', 'Expired');
            $this->em->saveEntity($b, ['skipHooks' => true, 'silent' => true]);
            $fix[(string) $b->get('packageId')] = true;
            $n++;
        }

        foreach (array_keys($fix) as $id) {
            if ($id !== '') {
                $this->seats->package($id);
            }
        }

        return $n;
    }
}
