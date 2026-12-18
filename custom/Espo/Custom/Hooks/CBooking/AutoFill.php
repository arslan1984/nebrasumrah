<?php

namespace Espo\Custom\Hooks\CBooking;

use Espo\Core\Exceptions\Conflict;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\Custom\Classes\HotelKurki\Sequence;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Runs on every CBooking save.
 *
 * - Default check-in and check-out times
 * - Confirmation number sequence
 * - Nights, room details, totals and balance
 * - Room conflict validation
 * - One-time active booking renumbering when the marker file exists
 * - Room status refresh
 * - Automatic housekeeping task creation after checkout
 */
class AutoFill implements BeforeSave, AfterSave
{
    public static int $order = 9;

    private const DEFAULT_CHECK_IN_TIME = '14:00';
    private const DEFAULT_CHECK_OUT_TIME = '12:00';

    /** @var array<string, bool> */
    private static array $created = [];

    public function __construct(
        private EntityManager $entityManager,
        private Sequence $sequence,
        private RoomService $rooms
    ) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->isNew()) {
            self::$created[$entity->getId()] = true;
        }

        if (!$entity->get('checkInTime')) {
            $entity->set('checkInTime', self::DEFAULT_CHECK_IN_TIME);
        }

        if (!$entity->get('checkOutTime')) {
            $entity->set('checkOutTime', self::DEFAULT_CHECK_OUT_TIME);
        }

        /* Confirmation number */
        $confirmation = trim((string) $entity->get('confirmationNumber'));

        if ($confirmation === '') {
            $entity->set(
                'confirmationNumber',
                $this->sequence->prepareConfirmation(null, $entity->getId())
            );
        } elseif ($entity->isNew()) {
            $entity->set(
                'confirmationNumber',
                $this->sequence->prepareConfirmation(
                    $confirmation,
                    $entity->getId()
                )
            );
        }

        /* Search text */
        if ($entity->hasAttribute('searchKeys')) {
            $keys = (string) $entity->get('searchKeys');

            $guest = $entity->get('guestId')
                ? $this->entityManager->getEntityById(
                    'CGuest',
                    (string) $entity->get('guestId')
                )
                : null;

            $hotelRecord = $entity->get('hotelId')
                ? $this->entityManager->getEntityById(
                    'CHotel',
                    (string) $entity->get('hotelId')
                )
                : null;

            $add = [
                $guest ? (string) $guest->get('name') : '',
                $hotelRecord ? (string) $hotelRecord->get('name') : '',
                (string) $entity->get('roomNumbers'),
                (string) $entity->get('voucherNo'),
                (string) $entity->get('confirmationNumber'),
            ];

            foreach ($add as $word) {
                $word = trim($word);

                if ($word !== '' && !str_contains($keys, $word)) {
                    $keys .= ($keys === '' ? '' : ' | ') . $word;
                }
            }

            $entity->set('searchKeys', $keys);
        }

        /* Nights */
        $checkIn = $entity->get('checkIn');
        $checkOut = $entity->get('checkOut');

        if ($checkIn && $checkOut) {
            try {
                $diff = (new \DateTimeImmutable($checkIn))
                    ->diff(new \DateTimeImmutable($checkOut));

                $entity->set(
                    'nights',
                    $diff->invert ? 0 : (int) $diff->days
                );
            } catch (\Throwable $e) {
                // Keep the existing value if dates cannot be parsed.
            }
        }

        /* Prevent overlapping bookings for the same room */
        $roomIds = $this->rooms->roomIdsOf($entity);

        if (
            !$options->get('hkAutoRooms') &&
            $roomIds &&
            $checkIn &&
            $checkOut &&
            in_array(
                (string) $entity->get('bookingStatus'),
                RoomService::ACTIVE_STATUSES,
                true
            ) &&
            (
                $entity->isNew() ||
                $entity->isAttributeChanged('roomId') ||
                $entity->isAttributeChanged('roomsIds') ||
                $entity->isAttributeChanged('checkIn') ||
                $entity->isAttributeChanged('checkOut') ||
                $entity->isAttributeChanged('bookingStatus')
            )
        ) {
            $message = $this->rooms->findConflict(
                $roomIds,
                $checkIn,
                $checkOut,
                $entity->isNew() ? null : $entity->getId(),
                (string) $entity->get('sharingType'),
                (int) $entity->get('pax')
            );

            if ($message !== null) {
                throw new Conflict($message);
            }
        }

        /* Fill details from the selected room */
        $room = $entity->get('roomId')
            ? $this->entityManager->getEntityById(
                'CRoom',
                (string) $entity->get('roomId')
            )
            : null;

        if ($room) {
            if (
                $entity->hasAttribute('roomNumbers') &&
                !$entity->get('roomNumbers')
            ) {
                $entity->set(
                    'roomNumbers',
                    (string) $room->get('roomNumber')
                );
            }

            $beds = trim((string) $entity->get('bedsAssign'));

            if ($beds === '' || $beds === '0') {
                $capacity = (int) $room->get('bedCapacity');
                $pax = (int) $entity->get('pax');

                if ($capacity > 0) {
                    $entity->set(
                        'bedsAssign',
                        (string) (
                            $pax > 0 ? min($capacity, $pax) : $capacity
                        )
                    );
                }
            }

            if (
                (float) $entity->get('roomRate') <= 0 &&
                (float) $room->get('roomRate') > 0
            ) {
                $entity->set(
                    'roomRate',
                    (float) $room->get('roomRate')
                );

                if (
                    $room->get('roomRateCurrency') &&
                    !$entity->get('roomRateCurrency')
                ) {
                    $entity->set(
                        'roomRateCurrency',
                        $room->get('roomRateCurrency')
                    );
                }
            }
        }

        /* Total and balance */
        $rate = (float) $entity->get('roomRate');
        $nights = (int) $entity->get('nights');

        if (
            $rate > 0 &&
            $nights > 0 &&
            (float) $entity->get('totalAmount') <= 0
        ) {
            $entity->set('totalAmount', $rate * $nights);

            if (
                $entity->get('roomRateCurrency') &&
                !$entity->get('totalAmountCurrency')
            ) {
                $entity->set(
                    'totalAmountCurrency',
                    $entity->get('roomRateCurrency')
                );
            }
        }

        $total = (float) $entity->get('totalAmount');

        if ($total > 0 && (float) $entity->get('balance') <= 0) {
            $entity->set(
                'balance',
                max(0, $total - (float) $entity->get('amountPaid'))
            );

            if (
                $entity->get('totalAmountCurrency') &&
                !$entity->get('balanceCurrency')
            ) {
                $entity->set(
                    'balanceCurrency',
                    $entity->get('totalAmountCurrency')
                );
            }
        }
    }

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $isNew = self::$created[$entity->getId()] ?? false;
        unset(self::$created[$entity->getId()]);

        /* One-time renumbering, only when the marker file exists. */
        $renumberFile = dirname(__DIR__, 5) . '/data/renumber-bookings.once';

        if (is_file($renumberFile)) {
            $this->sequence->renumberActiveBookings();
            unlink($renumberFile);
        }

        if ($isNew) {
            /* Assign the next booking number for a newly created booking. */
            $fixed = $this->sequence->fixBookingNumber(
                $entity->getId(),
                (string) $entity->get('bookingNumber')
            );

            if ($fixed !== null) {
                $update = $this->entityManager
                    ->getQueryBuilder()
                    ->update()
                    ->in('CBooking')
                    ->set(['bookingNumber' => $fixed])
                    ->where(['id' => $entity->getId()])
                    ->build();

                $this->entityManager->getQueryExecutor()->execute($update);

                $entity->set('bookingNumber', $fixed);
            }

            $this->sequence->commitConfirmation(
                (string) $entity->get('confirmationNumber')
            );
        }

        /* Refresh the current room and any room the booking has left. */
        $roomIds = $this->rooms->roomIdsOf($entity);

        if ($entity->getFetched('roomId')) {
            $roomIds[] = (string) $entity->getFetched('roomId');
        }

        $roomIds = array_values(
            array_unique(array_filter($roomIds))
        );

        $this->rooms->refresh($roomIds);

        /*
         * Create a housekeeping task only when a booking changes
         * from Checked In to Checked Out.
         */
        $wasCheckedIn =
            (string) $entity->getFetched('bookingStatus') === 'Checked In';

        $isCheckedOut =
            (string) $entity->get('bookingStatus') === 'Checked Out';

        if (!$wasCheckedIn || !$isCheckedOut) {
            return;
        }

        $bookingNumber = trim(
            (string) $entity->get('bookingNumber')
        );

        $checkOutDate = trim(
            (string) $entity->get('checkOut')
        );

        $checkOutTime = trim(
            (string) $entity->get('checkOutTime')
        );

        foreach ($roomIds as $roomId) {
            $room = $this->entityManager->getEntityById(
                'CRoom',
                (string) $roomId
            );

            if (!$room) {
                continue;
            }

            $currentStatus = (string) $room->get('roomStatus');

            /*
             * Do not create a cleaning task for a room that remains
             * occupied by another guest or is already being cleaned.
             * Always preserve Maintenance and Out of Order.
             */
            if (in_array(
                $currentStatus,
                [
                    'Occupied',
                    'Cleaning',
                    'Maintenance',
                    'Out of Order',
                ],
                true
            )) {
                continue;
            }

            /* Avoid duplicating an unfinished housekeeping task. */
            $existingTask = $this->entityManager
                ->getRDBRepository('CHousekeeping')
                ->where([
                    'roomId' => (string) $roomId,
                    'housekeepingStatus' => ['Dirty', 'Cleaning'],
                ])
                ->findOne();

            if ($existingTask) {
                continue;
            }

            $roomNumber = (string) $room->get('roomNumber');

            $task = $this->entityManager->getNewEntity(
                'CHousekeeping'
            );

            $task->set(
                'name',
                'Housekeeping - Room ' .
                $roomNumber .
                ' - ' .
                $bookingNumber
            );

            $task->set('roomId', (string) $roomId);
            $task->set('housekeepingStatus', 'Dirty');

            if ($checkOutDate !== '') {
                $task->set('cleaningDate', $checkOutDate);
            }

            $task->set(
                'notes',
                sprintf(
                    'Automatically created after booking %s checked out on %s at %s.',
                    $bookingNumber,
                    $checkOutDate,
                    $checkOutTime
                )
            );

            $this->entityManager->saveEntity($task);
        }
    }
}