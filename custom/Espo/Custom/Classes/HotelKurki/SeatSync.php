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

    private function tally(string $scope, string $key, string|array $id): array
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

    /**
     * The packages that share one set of seats. A flight (airline + outbound + return + departure date) is sold with
     * several hotel options; each option is its own package, but they all draw on the same seats of the flight.
     * A package that is not an Umrah hotel option stands alone.
     */
    public function siblings(\Espo\ORM\Entity $p): array
    {
        if ((string) $p->get('umrahKey') === '') {
            return [$p];
        }

        $list = [];

        foreach ($this->em->getRDBRepository('CPackage')->where([
            'umrahKey!=' => null,
            'airlineId' => $p->get('airlineId'),
            'outbound' => $p->get('outbound'),
            'inbound' => $p->get('inbound'),
            'departureDate' => $p->get('departureDate'),
        ])->find() as $s) {
            if ((string) $s->get('umrahKey') !== '') {
                $list[] = $s;
            }
        }

        return $list ?: [$p];
    }

    /** seats held or sold on the flight of this package by every booking except $exceptId (an expired hold gives its seats back) */
    public function flightBooked(\Espo\ORM\Entity $p, string $exceptId = ''): int
    {
        $ids = array_map(fn ($s) => $s->getId(), $this->siblings($p));
        $now = time();
        $n = 0;

        foreach ($this->em->getRDBRepository('CPackageBooking')->where(['packageId' => $ids, 'status' => ['On Hold', 'Confirmed']])->find() as $b) {
            if ($exceptId !== '' && $b->getId() === $exceptId) {
                continue;
            }

            if ($b->get('status') === 'On Hold' && $b->get('holdExpiry') && strtotime($b->get('holdExpiry') . ' UTC') < $now) {
                continue;
            }

            $n += (int) $b->get('seats');
        }

        return $n;
    }

    public function package(string $id): void
    {
        $p = $this->em->getEntityById('CPackage', $id);

        if (!$p) {
            return;
        }

        $sibs = $this->siblings($p);
        $ids = array_map(fn ($s) => $s->getId(), $sibs);
        [$booked, $held] = $this->tally('CPackageBooking', 'packageId', $ids);

        foreach ($sibs as $s) {
            [, , $paid, $due] = $this->tally('CPackageBooking', 'packageId', $s->getId());
            $this->apply($s, 'CPackageLot', 'packageId', $booked, $held, $paid, $due);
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
