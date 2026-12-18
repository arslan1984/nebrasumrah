<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Utils\Config;
use Espo\Core\Utils\Log;

/**
 * Sends a text (SMS or WhatsApp) through Twilio. Does nothing until these are set in data/config.php:
 *   'hkTwilioSid' => 'AC...', 'hkTwilioToken' => '...', 'hkTwilioFrom' => '+1555...', 'hkTwilioWhatsapp' => false
 * Never throws: a failed text must not stop the room from being saved.
 */
class HkSms
{
    public function __construct(private Config $config, private Log $log) {}

    public function enabled(): bool
    {
        return $this->config->get('hkTwilioSid') && $this->config->get('hkTwilioToken') && $this->config->get('hkTwilioFrom');
    }

    public function send(string $to, string $text): bool
    {
        $to = preg_replace('/[^\d+]/', '', $to);

        if (!$this->enabled() || $to === '') {
            return false;
        }

        $wa = (bool) $this->config->get('hkTwilioWhatsapp');
        $from = (string) $this->config->get('hkTwilioFrom');

        try {
            $ch = curl_init('https://api.twilio.com/2010-04-01/Accounts/' . $this->config->get('hkTwilioSid') . '/Messages.json');
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_TIMEOUT => 8,
                CURLOPT_USERPWD => $this->config->get('hkTwilioSid') . ':' . $this->config->get('hkTwilioToken'),
                CURLOPT_POSTFIELDS => http_build_query([
                    'To' => ($wa ? 'whatsapp:' : '') . $to,
                    'From' => ($wa ? 'whatsapp:' : '') . $from,
                    'Body' => $text,
                ]),
            ]);
            curl_exec($ch);
            $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
            curl_close($ch);

            return $code >= 200 && $code < 300;
        } catch (\Throwable $e) {
            $this->log->warning('Housekeeping text failed: ' . $e->getMessage());

            return false;
        }
    }
}
