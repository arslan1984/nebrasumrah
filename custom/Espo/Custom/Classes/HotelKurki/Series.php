<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\EntityManager;

/**
 * Numbering that never gives the same number twice.
 *
 * Every series (BH, TV, HV, GP, GRP, PKG, JE, GL) keeps its "last number given" in data/hotel-kurki-counters.json.
 * A cancelled record keeps its number; a deleted record's number is never handed out again, because the counter
 * only goes up. The first time a series is used the counter is seeded from the highest number ever used (deleted
 * records included). reset() is the admin's "start fresh": every counter drops to the highest number that still
 * exists, so after the test data is cleared every series starts again from 1.
 */
class Series
{
    /** key => [label, entity, field, regex] */
    public const SERIES = [
        'bh' => ['Booking (BH)', 'CBooking', 'bookingNumber', '/^BH(\d+)$/'],
        'tv' => ['Travel Voucher (TV)', 'CHotelVoucher', 'name', '/^TV-(\d+)$/'],
        'hv' => ['Walk-in Voucher (HV)', 'CHotelVoucher', 'name', '/^HV-(\d+)$/'],
        'gp' => ['Group Package (GP)', 'CGroupPackage', 'name', '/^GP-(\d+)$/'],
        'grp' => ['Flight Group (GRP)', 'CAirGroup', 'name', '/^GRP-(\d+)$/'],
        'pkg' => ['Umrah Package (PKG)', 'CPackage', 'name', '/^PKG-(\d+)$/'],
        'je' => ['Agent Ledger Entry (JE)', 'CAgentLedger', 'serial', '/^(\d+)$/'],
        'gl' => ['Journal Line (GL)', 'CJournal', 'serial', '/^(\d+)$/'],
        /* HKAC1 voucher numbers: the number sits at the start of the description, e.g. [CR-0001] */
        'cr' => ['Cash Receipt (CR)', 'CPayment', 'description', '/^\[CR-(\d+)\]/'],
        'br' => ['Bank Receipt (BR)', 'CPayment', 'description', '/^\[BR-(\d+)\]/'],
        'cp' => ['Cash Payment (CP)', 'CSupplierPayment', 'description', '/^\[CP-(\d+)\]/'],
        'bp' => ['Bank Payment (BP)', 'CSupplierPayment', 'description', '/^\[BP-(\d+)\]/'],
        'jv' => ['Journal Voucher (JV)', 'CJournal', 'voucherName', '/^JV-(\d+)$/'],
    ];

    public static string $lastError = '';

    private const GUEST = ['guestSerial', 'CGuest', 'serialNo', '/^(\d+)$/'];

    public static function file(): string
    {
        return dirname(__DIR__, 5) . '/data/hotel-kurki-counters.json';
    }

    /** Highest number found for a series; $deleted = also count deleted records. */
    public static function highest(EntityManager $em, string $entity, string $field, string $regex, bool $deleted, ?string $exceptId = null): int
    {
        $max = 0;

        if ($deleted) {
            try {
                /* straight SQL: also reads deleted rows */
                $tbl = \Espo\Core\Utils\Util::toUnderscore($entity);
                $col = \Espo\Core\Utils\Util::toUnderscore($field);
                $sql = 'SELECT `' . $col . '` AS v FROM `' . $tbl . '` WHERE `' . $col . '` IS NOT NULL' . ($exceptId ? ' AND id <> ' . $em->getPDO()->quote($exceptId) : '');

                foreach ($em->getPDO()->query($sql)->fetchAll(\PDO::FETCH_COLUMN) as $v) {
                    if (preg_match($regex, (string) $v, $m)) {
                        $max = max($max, (int) $m[1]);
                    }
                }

                return $max;
            } catch (\Throwable $e) {
                self::$lastError = $e->getMessage();
                $max = 0;
            }
        }

        try {
            $b = $em->getRDBRepository($entity)->select(['id', $field]);

            if ($deleted) {
                $b = $b->withDeleted();
            }

            $where = [$field . '!=' => null];

            if ($exceptId) {
                $where['id!='] = $exceptId;
            }

            foreach ($b->where($where)->find() as $r) {
                if (preg_match($regex, (string) $r->get($field), $m)) {
                    $max = max($max, (int) $m[1]);
                }
            }
        } catch (\Throwable $e) {
            self::$lastError = $e->getMessage();
        }

        return $max;
    }

    /** The next number of a series (e.g. 'bh'); it is never given again. */
    public static function next(EntityManager $em, string $key, ?string $exceptId = null): int
    {
        [, $entity, $field, $regex] = self::SERIES[$key];

        return (int) self::locked(function (array &$d) use ($em, $key, $entity, $field, $regex, $exceptId): int {
            $k = 's_' . $key;
            $cur = array_key_exists($k, $d)
                ? max((int) $d[$k], self::highest($em, $entity, $field, $regex, false, $exceptId))
                : self::highest($em, $entity, $field, $regex, true, $exceptId);
            $d[$k] = $cur + 1;

            return $cur + 1;
        });
    }

    /** Admin "start fresh": every counter goes back to the highest number that still exists. Returns the report. */
    public static function reset(EntityManager $em): array
    {
        $report = [];

        self::locked(function (array &$d) use ($em, &$report): void {
            foreach (self::SERIES as $key => [$label, $entity, $field, $regex]) {
                $live = self::highest($em, $entity, $field, $regex, false);
                $d['s_' . $key] = $live;
                $report[$key] = [$label, $live];
            }

            $live = self::highest($em, self::GUEST[1], self::GUEST[2], self::GUEST[3], false);
            $d['guestSerial'] = $live;
            $report['guest'] = ['Guest serial', $live];

            $live = self::highest($em, 'CBooking', 'confirmationNumber', '/^(\d{6})$/', false);
            $d['confirmation'] = $live;
            $report['confirmation'] = ['Hotel confirmation (6 digits, starts at 100001)', $live];
        });

        return $report;
    }

    /** What each series has given so far and what comes next. */
    public static function status(EntityManager $em): array
    {
        $d = self::locked(fn(array &$d) => $d);
        $out = [];

        foreach (self::SERIES as $key => [$label, $entity, $field, $regex]) {
            $last = array_key_exists('s_' . $key, $d)
                ? max((int) $d['s_' . $key], self::highest($em, $entity, $field, $regex, false))
                : self::highest($em, $entity, $field, $regex, true);
            $out[] = [$label, $last, $last + 1, self::highest($em, $entity, $field, $regex, false)];
        }

        return $out;
    }

    public static function locked(callable $fn): mixed
    {
        $h = fopen(self::file(), 'c+');

        if ($h === false) {
            throw new \RuntimeException('Cannot open the counter file: ' . self::file());
        }

        try {
            flock($h, LOCK_EX);
            $raw = stream_get_contents($h);
            $data = json_decode($raw === false || $raw === '' ? '{}' : $raw, true);
            $data = is_array($data) ? $data : [];
            $r = $fn($data);
            ftruncate($h, 0);
            rewind($h);
            fwrite($h, (string) json_encode($data));
            fflush($h);

            return $r;
        } finally {
            flock($h, LOCK_UN);
            fclose($h);
        }
    }
}
