<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

use Espo\Core\Utils\Config;

/**
 * SAR -> PKR exchange rates with an effective date (Price Rates > SAR Exchange Rate).
 * A document takes the rate whose start date is the latest one on or before the document date.
 * Dates before the first start date fall back to the old CRM currency rates, so nothing existing changes.
 */
class ExchangeRates
{
    public const KEY = 'hkSarRates';

    /** @return array<int, array{from: string, rate: float, note: string, by: string, at: string}> oldest first */
    public static function all(Config $config): array
    {
        $raw = $config->get(self::KEY);

        if (!is_array($raw) || !$raw) {
            $raw = [['from' => '2026-11-01', 'rate' => 75, 'note' => 'OPENING RATE', 'by' => '', 'at' => '']];
        }

        $out = [];

        foreach ($raw as $r) {
            $r = (array) $r;
            $rate = (float) ($r['rate'] ?? 0);
            $from = (string) ($r['from'] ?? '');

            if ($rate > 0 && preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) {
                $out[] = ['from' => $from, 'rate' => round($rate, 4), 'note' => (string) ($r['note'] ?? ''), 'by' => (string) ($r['by'] ?? ''), 'at' => (string) ($r['at'] ?? '')];
            }
        }

        usort($out, fn($a, $b) => strcmp($a['from'], $b['from']));

        return $out;
    }

    /** The SAR -> PKR rate in force on a date (default today), or null when the date is before the first start date. */
    public static function sarPkr(Config $config, ?string $date = null): ?float
    {
        $date = $date ?: date('Y-m-d');
        $found = null;

        foreach (self::all($config) as $r) {
            if ($r['from'] <= $date) {
                $found = $r['rate'];
            }
        }

        return $found;
    }

    /** Direct rate for a SAR / PKR conversion, or null when this class has nothing to say. */
    public static function pair(Config $config, string $from, string $to, ?string $date = null): ?float
    {
        if ($from === 'SAR' && $to === 'PKR') {
            return self::sarPkr($config, $date);
        }

        if ($from === 'PKR' && $to === 'SAR') {
            $r = self::sarPkr($config, $date);

            return $r ? 1 / $r : null;
        }

        return null;
    }
}
