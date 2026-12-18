<?php

namespace Espo\Custom\Classes\HotelKurki\Umrah;

/**
 * Hotel offers (discount per hotel), kept in data/hotel-offers.json and set in the CRM page "Hotel Offers":
 * {"name":"UMRAH HOTEL DEALS","banner":"...","hotels":{"<hotel id>":{"pct":20,"from":"2026-11-29","to":"2026-12-31","on":true}}}
 * The Rate Cards are never changed: the discount only lowers what the website customer sees and pays for the hotel.
 */
class HotelOffers
{
    private static function file(): string { return dirname(__DIR__, 6) . '/data/hotel-offers.json'; }

    public static function all(): array
    {
        $f = self::file();
        $c = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;
        $c = is_array($c) ? $c : [];

        return ['name' => (string) ($c['name'] ?? ''), 'banner' => (string) ($c['banner'] ?? ''), 'hotels' => is_array($c['hotels'] ?? null) ? $c['hotels'] : []];
    }

    private static function live(array $o, ?string $day = null): bool
    {
        $day = $day ?: date('Y-m-d');

        return !empty($o['on']) && (int) ($o['pct'] ?? 0) > 0
            && (empty($o['from']) || (string) $o['from'] <= $day) && (empty($o['to']) || (string) $o['to'] >= $day);
    }

    /** discount percent that is running today for this hotel (0 = none) */
    public static function pct(string $hotelId): int
    {
        $o = self::all()['hotels'][$hotelId] ?? null;

        return is_array($o) && self::live($o) ? max(0, min(90, (int) $o['pct'])) : 0;
    }

    public static function until(string $hotelId): string
    {
        return (string) (self::all()['hotels'][$hotelId]['to'] ?? '');
    }

    private static function day(mixed $v): string
    {
        $v = trim((string) $v);

        return preg_match('/^\d{4}-\d{2}-\d{2}$/', $v) && strtotime($v) !== false ? $v : '';
    }

    public static function save(array $in): void
    {
        $clean = fn (string $s, int $n) => mb_substr(trim(preg_replace('/\s+/', ' ', strip_tags($s)) ?? ''), 0, $n);
        $out = ['name' => $clean((string) ($in['name'] ?? ''), 60), 'banner' => $clean((string) ($in['banner'] ?? ''), 160), 'hotels' => []];

        foreach ((array) ($in['hotels'] ?? []) as $id => $h) {
            $id = preg_replace('/[^A-Za-z0-9]/', '', (string) $id);

            if ($id === '' || !is_array($h)) {
                continue;
            }

            $out['hotels'][$id] = ['pct' => max(0, min(90, (int) ($h['pct'] ?? 0))), 'from' => self::day($h['from'] ?? ''), 'to' => self::day($h['to'] ?? ''), 'on' => !empty($h['on'])];
        }

        $fp = @fopen(self::file(), 'c+');

        if (!$fp || !flock($fp, LOCK_EX)) {
            throw new \RuntimeException('Could not save the offers.');
        }

        ftruncate($fp, 0);
        fwrite($fp, json_encode($out, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}
