<?php
namespace Espo\Custom\Classes\Jobs;

use Espo\Core\Job\JobDataLess;
use Espo\ORM\EntityManager;

class AutoCheckInBookings implements JobDataLess
{
    public function __construct(
        private EntityManager $entityManager
    ) {}

    public function run(): void
    {
        $timezone = new \DateTimeZone('Asia/Karachi');
        $now = new \DateTimeImmutable('now', $timezone);
        $today = $now->format('Y-m-d');

        $repository = $this->entityManager->getRDBRepository('CBooking');

        // Automatically check in confirmed bookings when their
        // scheduled check-in time arrives.
        $confirmedBookings = $repository
            ->where([
                'bookingStatus' => 'Confirmed',
                'checkIn<=' => $today,
            ])
            ->find();

        foreach ($confirmedBookings as $booking) {
            $checkIn = $this->scheduledDateTime(
                (string) $booking->get('checkIn'),
                (string) $booking->get('checkInTime'),
                $timezone
            );

            if ($checkIn === null || $checkIn > $now) {
                continue;
            }

            // If the complete stay has already ended, do not
            // incorrectly mark the booking as currently checked in.
            $checkOutDate = trim((string) $booking->get('checkOut'));
            $checkOutTime = trim((string) $booking->get('checkOutTime'));

            if ($checkOutDate !== '' && $checkOutTime !== '') {
                $checkOut = $this->scheduledDateTime(
                    $checkOutDate,
                    $checkOutTime,
                    $timezone
                );

                if ($checkOut !== null && $checkOut <= $now) {
                    $booking->set('bookingStatus', 'Checked Out');
                    $this->save($booking);
                    continue;
                }
            }

            $booking->set('bookingStatus', 'Checked In');
            $this->save($booking);
        }

        // Automatically check out guests whose scheduled
        // checkout date and time have passed.
        $checkedInBookings = $repository
            ->where([
                'bookingStatus' => 'Checked In',
                'checkOut<=' => $today,
            ])
            ->find();

        foreach ($checkedInBookings as $booking) {
            $checkOut = $this->scheduledDateTime(
                (string) $booking->get('checkOut'),
                (string) $booking->get('checkOutTime'),
                $timezone
            );

            if ($checkOut === null || $checkOut > $now) {
                continue;
            }

            $booking->set('bookingStatus', 'Checked Out');
            $this->save($booking);
        }
    }

    /** One booking that cannot be saved (for example a room that is booked twice) must never stop the others. */
    private function save(\Espo\ORM\Entity $booking): void
    {
        try {
            $this->entityManager->saveEntity($booking);
        } catch (\Throwable $e) {
            error_log('AutoCheckInBookings skipped ' . (string) $booking->get('bookingNumber') . ': ' . $e->getMessage());
        }
    }

    private function scheduledDateTime(
        string $date,
        string $time,
        \DateTimeZone $timezone
    ): ?\DateTimeImmutable {
        $date = trim($date);
        $time = trim($time);

        if ($date === '' || $time === '') {
            return null;
        }

        if (!preg_match(
            '/^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/',
            $time,
            $matches
        )) {
            return null;
        }

        $formattedTime = sprintf(
            '%s:%s:%s',
            $matches[1],
            $matches[2],
            $matches[3] ?? '00'
        );

        try {
            return new \DateTimeImmutable(
                $date . ' ' . $formattedTime,
                $timezone
            );
        } catch (\Exception $e) {
            return null;
        }
    }
}