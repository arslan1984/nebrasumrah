<?php

namespace Espo\Custom\Classes\HotelKurki\Mofa;

/**
 * SQL building blocks for the live MOFA numbers (Saudi date = UTC + 3 h).
 * $a is the table alias prefix, e.g. "e." or "".
 */
class Live
{
    public const TODAY = "DATE(UTC_TIMESTAMP() + INTERVAL 3 HOUR)";

    public static function inside(string $a = ''): string
    {
        return "({$a}currently_in_kingdom = 'Yes' AND COALESCE({$a}exit_status, '') <> 'Yes')";
    }

    public static function exited(string $a = ''): string
    {
        return "({$a}exit_status = 'Yes')";
    }

    public static function notEntered(string $a = ''): string
    {
        return "(COALESCE({$a}currently_in_kingdom, '') <> 'Yes' AND COALESCE({$a}exit_status, '') <> 'Yes')";
    }

    /** day number of the stay, counting up from 1 and stopping at the program duration */
    public static function stay(string $a = ''): string
    {
        $t = self::TODAY;
        $imp = "DATE({$a}imported_at + INTERVAL 3 HOUR)";

        return "(CASE WHEN " . self::inside($a) . " THEN
                    LEAST(IF(COALESCE({$a}program_duration, 0) > 0, {$a}program_duration, 99999),
                          GREATEST(1, CASE
                              WHEN {$a}entry_date IS NOT NULL THEN DATEDIFF($t, {$a}entry_date) + 1
                              WHEN {$a}number_of_stay_days IS NOT NULL AND {$a}imported_at IS NOT NULL THEN {$a}number_of_stay_days + DATEDIFF($t, $imp)
                              ELSE COALESCE({$a}number_of_stay_days, 1) END))
                ELSE {$a}number_of_stay_days END)";
    }

    /** still in the Kingdom after the planned exit date or after the program duration is over */
    public static function late(string $a = ''): string
    {
        $t = self::TODAY;
        $imp = "DATE({$a}imported_at + INTERVAL 3 HOUR)";

        return "(" . self::inside($a) . " AND (
                    ({$a}exit_date IS NOT NULL AND {$a}exit_date < $t)
                    OR ({$a}exit_date IS NULL AND {$a}entry_date IS NOT NULL AND COALESCE({$a}program_duration, 0) > 0 AND DATE_ADD({$a}entry_date, INTERVAL {$a}program_duration DAY) <= $t)
                    OR ({$a}exit_date IS NULL AND {$a}entry_date IS NULL AND COALESCE({$a}program_duration, 0) > 0 AND {$a}number_of_stay_days IS NOT NULL AND {$a}imported_at IS NOT NULL
                        AND {$a}number_of_stay_days + DATEDIFF($t, $imp) > {$a}program_duration)))";
    }

    /** last day of the stay: the Exit Date when the sheet has one, otherwise entry date + program duration - 1 */
    public static function lastDay(string $a = ''): string
    {
        return "COALESCE({$a}exit_date, IF({$a}entry_date IS NOT NULL AND COALESCE({$a}program_duration, 0) > 0, DATE_ADD({$a}entry_date, INTERVAL {$a}program_duration - 1 DAY), NULL))";
    }

    /** inside and the last day of the stay is within the next 3 days (today included) */
    public static function leaving(string $a = ''): string
    {
        $t = self::TODAY;
        $l = self::lastDay($a);

        return "(" . self::inside($a) . " AND $l IS NOT NULL AND $l >= $t AND $l <= DATE_ADD($t, INTERVAL 3 DAY))";
    }

    public static function leavingToday(string $a = ''): string
    {
        return "(" . self::inside($a) . " AND " . self::lastDay($a) . " = " . self::TODAY . ")";
    }

    /** word for the movement state of one row (same rules as the SQL above) */
    public static function stateSql(string $a = ''): string
    {
        return "(CASE WHEN " . self::exited($a) . " THEN 'Exited' WHEN " . self::late($a) . " THEN 'Late exit' WHEN " . self::inside($a) . " THEN 'Inside Kingdom' ELSE 'Not entered yet' END)";
    }
}
