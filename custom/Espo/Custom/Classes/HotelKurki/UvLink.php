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
        $code = self::code($c, $bk);
        $dir = dirname(__DIR__, 5) . '/data/hk-uv-codes';
        $f = $dir . '/' . $code;

        if (!is_file($f)) {
            @mkdir($dir, 0775, true);
            @file_put_contents($f, $bk);
        }

        if (is_file($f)) {
            return 'https://' . self::host($host) . '/?entryPoint=v&c=' . $code;
        }

        return 'https://' . self::host($host) . '/?entryPoint=publicUv&b=' . $bk . '&k=' . substr(self::token($c, $bk), 0, 12);
    }

    /* HKQS485: a short code (8 letters and digits) for the QR; the file data/hk-uv-codes/<code> holds the booking id and the code is checked against the server's secret again when it is opened */
    public static function code(Config $c, string $bk): string
    {
        $h = hash_hmac('sha256', 'uvc|' . $bk, (string) $c->get('passwordSalt') . (string) $c->get('cryptKey'));

        return str_pad(substr(base_convert(substr($h, 0, 10), 16, 36), 0, 8), 8, '0', STR_PAD_LEFT);
    }

    public static function resolve(Config $c, string $code): string
    {
        if (!preg_match('/^[a-z0-9]{8}$/', $code)) {
            return '';
        }

        $f = dirname(__DIR__, 5) . '/data/hk-uv-codes/' . $code;
        $bk = is_file($f) ? preg_replace('/[^A-Za-z0-9]/', '', (string) file_get_contents($f)) : '';

        return ($bk !== '' && hash_equals(self::code($c, $bk), $code)) ? $bk : '';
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
