<?php

namespace Espo\Custom\Hooks\CBooking;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Accounting\RateBook;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Prices a hotel booking from the Hotel Rates (selling price lists): every night uses the rate of the period its date
 * falls in, for every room of the booking (a Per Person rate x the beds of the room). It runs after the booking formula
 * (which only knows the first room and one flat rate) and replaces its amounts. A booking whose guests were moved
 * between rooms, or a night with no rate, keeps the formula's result.
 */
class PeriodRate implements BeforeSave
{
    public static int $order = 60;

    private const TYPES = [2 => 'Double', 3 => 'Triple', 4 => 'Quad', 5 => 'Quint', 6 => 'Six'];

    public function __construct(private EntityManager $em, private RoomService $rooms, private RateBook $rates) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($options->get('skipHooks') || (string) $entity->get('bookingStatus') === 'Cancelled') {
            return;
        }

        $in = (string) $entity->get('checkIn');
        $out = (string) $entity->get('checkOut');

        if ($in === '' || $out === '' || $out <= $in) {
            return;
        }

        $ids = $this->rooms->roomIdsOf($entity);

        if (!$ids) {
            return;
        }

        if (!$entity->isNew() && $this->em->getRDBRepository('CRoomMove')->where(['bookingId' => $entity->getId()])->count() > 0) {
            return;
        }

        $rooms = [];

        foreach ($ids as $id) {
            $room = $this->em->getEntityById('CRoom', $id);

            if (!$room || !$room->get('hotelId')) {
                return;
            }

            $rooms[] = $room;
        }

        $total = 0.0;
        $first = 0.0;
        $nights = 0;

        for ($d = new \DateTime($in), $end = new \DateTime($out); $d < $end; $d->modify('+1 day')) {
            $night = 0.0;

            foreach ($rooms as $room) {
                $v = $this->roomNight((string) $room->get('hotelId'), $d->format('Y-m-d'), (int) $room->get('bedCapacity'));

                if ($v === null) {
                    return;
                }

                $night += $v;
            }

            if ($nights === 0) {
                $first = $night;
            }

            $total += $night;
            $nights++;
        }

        if ($nights === 0) {
            return;
        }

        $entity->set('roomRate', round($first, 2));
        $entity->set('moveAdjustment', round($total - $first * $nights, 2));
        $entity->set('totalAmount', round($total, 2));
        $entity->set('balance', max(0, round($total - (float) $entity->get('amountPaid'), 2)));

        foreach (['roomRate', 'moveAdjustment', 'totalAmount', 'balance'] as $f) {
            $entity->set($f . 'Currency', 'SAR');
        }
    }

    /** Selling rate of one room for one night, or null when the hotel has no rate for it that day. */
    private function roomNight(string $hotelId, string $date, int $beds): ?float
    {
        if ($beds < 1) {
            return null;
        }

        $ctx = ['agentId' => null, 'customerType' => 'All', 'package' => '', 'meal' => ''];
        $type = self::TYPES[$beds] ?? 'Sharing';
        $n = $type === 'Sharing' ? null : $this->rates->night($hotelId, 'Selling', $date, $type, $ctx);

        if ($n) {
            return (float) $n['rate'];
        }

        if ($beds >= 5) {
            $n = $this->rates->night($hotelId, 'Selling', $date, 'Sharing', $ctx);

            if ($n) {
                return (float) $n['rate'] * $beds;
            }
        }

        return null;
    }
}
