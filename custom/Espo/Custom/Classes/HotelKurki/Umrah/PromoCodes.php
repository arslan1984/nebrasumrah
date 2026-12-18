<?php

namespace Espo\Custom\Classes\HotelKurki\Umrah;

/**
 * Website promo codes, kept in data/promo-codes.json:
 * {"CODE": {"type":"fixed|percent", "value":5000, "min_pax":1, "min_total":0, "expires":"2026-12-31", "limit":0, "used":0, "note":""}}
 * limit 0 = unlimited. Prices are always re-checked on the server when a booking is sent.
 */
class PromoCodes
{
    private static function file(): string { return dirname(__DIR__, 6) . '/data/promo-codes.json'; }

    public static function all(): array
    {
        $f = self::file();
        $c = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;

        return is_array($c) ? $c : [];
    }

    public static function check(string $code, float $total, int $pax): array
    {
        $code = strtoupper(preg_replace('/[^A-Za-z0-9_-]/', '', $code) ?? '');
        if ($code === '') {
            return ['ok' => false, 'message' => 'Please type a promo code.'];
        }
        $p = self::all()[$code] ?? null;
        if (!is_array($p) || (isset($p['active']) && !$p['active'])) {
            return ['ok' => false, 'message' => 'This promo code is not valid.'];
        }
        if (!empty($p['expires']) && strtotime((string) $p['expires'] . ' 23:59:59') < time()) {
            return ['ok' => false, 'message' => 'This promo code has expired.'];
        }
        if (!empty($p['limit']) && (int) ($p['used'] ?? 0) >= (int) $p['limit']) {
            return ['ok' => false, 'message' => 'This promo code has been fully used.'];
        }
        if ($pax < (int) ($p['min_pax'] ?? 1)) {
            return ['ok' => false, 'message' => 'This code needs at least ' . (int) $p['min_pax'] . ' travellers.'];
        }
        if ($total < (float) ($p['min_total'] ?? 0)) {
            return ['ok' => false, 'message' => 'This code needs a bigger booking.'];
        }
        $v = (float) ($p['value'] ?? 0);
        $d = ($p['type'] ?? 'fixed') === 'percent' ? $total * min(100, $v) / 100 : $v;
        $d = (int) round(max(0, min($d, $total)));
        if ($d <= 0) {
            return ['ok' => false, 'message' => 'This promo code gives no discount here.'];
        }

        return ['ok' => true, 'code' => $code, 'discount' => $d, 'label' => (string) ($p['note'] ?? ''), 'message' => 'Promo code applied.'];
    }

    public static function markUsed(string $code): void
    {
        $f = self::file();
        $fp = @fopen($f, 'c+');
        if (!$fp || !flock($fp, LOCK_EX)) {
            return;
        }
        $c = json_decode((string) stream_get_contents($fp), true);
        if (is_array($c) && isset($c[$code])) {
            $c[$code]['used'] = (int) ($c[$code]['used'] ?? 0) + 1;
            ftruncate($fp, 0);
            rewind($fp);
            fwrite($fp, json_encode($c, JSON_PRETTY_PRINT));
        }
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}
