<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Utils\Config;

/**
 * HKUV474: the no-login, read-only link of an approved booking (UV). The link carries a key worked out from the booking id and the
 * server's secret, so nothing has to be stored and it cannot be guessed. A link is switched off by creating the empty file
 * data/hk-uv-off/<booking id> (nothing is deleted).
 */
class UvLink
{
    public static function token(Config $c, string $bk): string
    {
        return substr(hash_hmac('sha256', 'uv|' . $bk, (string) $c->get('passwordSalt') . (string) $c->get('cryptKey')), 0, 32);
    }

    public static function host(string $h): string
    {
        $h = preg_replace('/[^A-Za-z0-9.:-]/', '', $h);

        return $h !== '' ? $h : 'crm.nebrasumrah.com';
    }

    public static function url(Config $c, string $host, string $bk): string
    {
        /* HKUD476: a 12 character key keeps the QR small and its dots big; longer keys printed earlier still work */
        return 'https://' . self::host($host) . '/?entryPoint=publicUv&b=' . $bk . '&k=' . substr(self::token($c, $bk), 0, 12);
    }

    public static function ok(Config $c, string $bk, string $k): bool
    {
        return $bk !== '' && strlen($k) >= 12 && hash_equals(substr(self::token($c, $bk), 0, strlen($k)), $k);
    }

    public static function off(string $bk): bool
    {
        return is_file(dirname(__DIR__, 5) . '/data/hk-uv-off/' . $bk);
    }
}
