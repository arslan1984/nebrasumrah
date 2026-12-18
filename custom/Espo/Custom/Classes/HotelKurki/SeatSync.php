<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\EntityManager;

/**
 * Keeps the seat and money figures of a package / group in step with its bookings:
 * seatsBooked (confirmed + held), seatsHeld (waiting for payment), seatsLeft, amountPaid, amountDue,
 * and the Sold / Opened status. Held seats whose time has run out are not counted.
 */
class SeatSync
{
    public function __construct(private EntityManager $em) {}

    private function tally(string $scope, string $key, string $id): array
    {
        $now = time();
        $booked = 0;
        $held = 0;
        $paid = 0.0;
        $total = 0.0;

        foreach ($this->em->getRDBRepository($scope)->where([$key => $id, 'status' => ['On Hold', 'Confirmed']])->find() as $b) {
            $hold = $b->get('status') === 'On Hold';

            if ($hold && $b->get('holdExpiry') && strtotime($b->get('holdExpiry') . ' UTC') < $now) {
                continue;
            }

            $s = (int) $b->get('seats');
            $booked += $s;
            $held += $hold ? $s : 0;
            $total += (float) $b->get('totalAmount');
            $paid += (float) $b->get('paidAmount');
        }

        return [$booked, $held, $paid, max($total - $paid, 0.0)];
    }

    private function apply($e, string $lotScope, string $key, int $booked, int $held, float $paid, float $due): void
    {
        $open = 0;

        foreach ($this->em->getRDBRepository($lotScope)->where([$key => $e->getId()])->find() as $lot) {
            $open += (int) $lot->get('seatsOpened');
        }

        $total = (int) $e->get('totalSeats');
        $status = $e->get('status');
        $new = $status;

        /* what can really be sold: the seats opened to agents (never more than the package has); nothing opened yet = all seats */
        $umrah = $lotScope === 'CSeatLot' ? (int) $e->get('umrahSeats') : 0;
        $avail = max($total - $umrah, 0);
        $sellable = $open > 0 ? ($total > 0 ? min($open, $avail) : $open) : $avail;

        if ($sellable > 0 && $booked >= $sellable) {
            $new = 'Sold';
        } elseif ($status === 'Sold') {
            $new = $open > 0 ? 'Opened' : 'Unopened';
        } elseif ($status === 'Opened' && $open <= 0) {
            $new = 'Unopened';
        } elseif ($status === 'Unopened' && $open > 0) {
            $new = 'Opened';
        }

        $e->set([
            'seatsBooked' => $booked,
            'seatsHeld' => $held,
            'seatsLeft' => max($sellable - $booked, 0),
            'amountPaid' => round($paid, 2),
            'amountDue' => round($due, 2),
            'status' => $new,
        ]);

        $this->em->saveEntity($e, ['skipHooks' => true, 'silent' => true]);
    }

    public function package(string $id): void
    {
        $p = $this->em->getEntityById('CPackage', $id);

        if ($p) {
            [$b, $h, $paid, $due] = $this->tally('CPackageBooking', 'packageId', $id);
            $this->apply($p, 'CPackageLot', 'packageId', $b, $h, $paid, $due);
        }
    }

    public function group(string $id): void
    {
        $g = $this->em->getEntityById('CAirGroup', $id);

        if ($g) {
            [$b, $h, $paid, $due] = $this->tally('CGroupBooking', 'groupId', $id);
            $this->apply($g, 'CSeatLot', 'groupId', $b, $h, $paid, $due);
        }
    }
}
