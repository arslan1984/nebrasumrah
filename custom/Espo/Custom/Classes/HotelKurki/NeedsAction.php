<?php

namespace Espo\Custom\Classes\HotelKurki;

/**
 * Bookings that need a staff decision. One rule for the "Needs Staff Action" list and the KSA dashboard:
 *  - Possible no-show: not checked in by 12:00 the day AFTER the check-in date.
 *  - Forgotten check-out: still Checked In after the check-out date.
 */
class NeedsAction
{
    public const CUT_OFF_HOUR = 12;

    /** Last check-in date that is already past its cut-off. */
    public static function arrivalLimit(?\DateTimeImmutable $now = null): string
    {
        $now = $now ?: new \DateTimeImmutable('now', new \DateTimeZone('Asia/Karachi'));
        $days = (int) $now->format('G') >= self::CUT_OFF_HOUR ? 1 : 2;

        return $now->modify('-' . $days . ' day')->format('Y-m-d');
    }

    /** @return array<string, mixed> */
    public static function arrivals(): array
    {
        return ['checkIn<=' => self::arrivalLimit(), 'bookingStatus' => ['Pending', 'Confirmed']];
    }

    /** @return array<string, mixed> */
    public static function departures(): array
    {
        return ['checkOut<' => (new \DateTimeImmutable('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d'), 'bookingStatus' => 'Checked In'];
    }

    /** @return array<string, mixed> */
    public static function any(): array
    {
        return ['OR' => [self::arrivals(), self::departures()]];
    }
}
