<?php

namespace Espo\Custom\Hooks\CBooking;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * When the room of an existing booking is changed by editing the booking (not with Move Room),
 * do the same work as Move Room: log it, split the bill by nights, and send the old room to cleaning.
 */
class RoomChange implements AfterSave
{
    public static int $order = 40;
    public static bool $skip = false;

    public function __construct(private EntityManager $em, private RoomService $rooms) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if (self::$skip || $entity->isNew() || !$entity->isAttributeChanged('roomId')) return;

        $oldId = (string) $entity->getFetched('roomId');
        $newId = (string) $entity->get('roomId');
        $status = (string) $entity->get('bookingStatus');
        if ($oldId === '' || $newId === '' || $oldId === $newId) return;
        if (!in_array($status, ['Pending', 'Confirmed', 'Checked In'], true)) return;

        $in = (string) $entity->get('checkIn');
        $out = (string) $entity->get('checkOut');
        if (!$in || !$out) return;

        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $last = (new \DateTime($out))->modify('-1 day')->format('Y-m-d');
        $date = min(max($today, $in), $last);

        $oldRoom = $this->em->getEntityById('CRoom', $oldId);
        $newRoom = $this->em->getEntityById('CRoom', $newId);
        if (!$oldRoom || !$newRoom) return;

        $days = fn(string $a, string $b) => (int) (new \DateTime($a))->diff(new \DateTime($b))->days;
        $nights = $days($in, $out);
        $after = $days($date, $out);
        $oldRate = (float) $entity->getFetched('roomRate') ?: (float) $oldRoom->get('roomRate');
        $newRate = (float) $entity->get('roomRate') ?: (float) $newRoom->get('roomRate');
        $cur = (string) ($entity->get('totalAmountCurrency') ?: 'PKR');

        $diff = round(($newRate - $oldRate) * $after, 2);
        $prevTotal = (float) $entity->getFetched('totalAmount');

        // keep the printed Room No in step
        $oldNo = trim((string) $oldRoom->get('roomNumber'));
        $newNo = (string) $newRoom->get('roomNumber');
        $nums = array_values(array_filter(array_map('trim', explode(',', (string) $entity->get('roomNumbers')))));
        $nums = array_map(fn($n) => $n === $oldNo ? $newNo : $n, $nums);
        if (!in_array($newNo, $nums, true)) $nums[] = $newNo;

        $entity->set('moveAdjustment', round($prevTotal + $diff - $newRate * $nights, 2));
        $entity->set('moveAdjustmentCurrency', $cur);
        $entity->set('roomNumbers', implode(', ', array_unique($nums)));
        self::$skip = true;
        $this->em->saveEntity($entity);
        self::$skip = false;

        $m = $this->em->getNewEntity('CRoomMove');
        $m->set([
            'name' => sprintf('%s: %s to %s', $entity->get('bookingNumber'), $oldNo, $newNo),
            'bookingId' => $entity->getId(), 'fromRoomId' => $oldId, 'toRoomId' => $newId,
            'moveDate' => $date, 'reason' => 'Other', 'notes' => 'Room changed by editing the booking.',
            'nightsBefore' => $days($in, $date), 'nightsAfter' => $after,
            'rateBefore' => $oldRate, 'rateBeforeCurrency' => $cur,
            'rateAfter' => $newRate, 'rateAfterCurrency' => $cur,
            'difference' => $diff, 'differenceCurrency' => $cur,
        ]);
        $this->em->saveEntity($m);

        if ($status === 'Checked In' && $date <= $today) {
            $fresh = $this->em->getEntityById('CRoom', $oldId);
            if (in_array((string) $fresh->get('roomStatus'), ['', 'Available', 'Occupied', 'Reserved'], true)) {
                $fresh->set('roomStatus', 'Needs Cleaning');
                $this->em->saveEntity($fresh);
            }
        }
        $this->rooms->refresh([$newId]);
    }
}
