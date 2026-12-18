<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;

/**
 * Public website alerts (HKAL69): ?entryPoint=publicAlert
 * Gives only the message text of alerts ticked for the website bar and / or pop-up. No login, nothing else is shown.
 */
class PublicAlert implements EntryPoint
{
    public static bool $authRequired = false;
    public static bool $notStrictAuth = true;

    public function run(Request $request, Response $response): void
    {
        $out = [];
        $f = dirname(__DIR__, 4) . '/data/hk-alerts.json';
        $list = is_file($f) ? json_decode((string) file_get_contents($f), true) : [];
        $now = time();

        foreach (is_array($list) ? $list : [] as $a) {
            $to = (array) ($a['to'] ?? []);
            $bar = !empty($to['web']);
            $pop = !empty($to['popup']);

            if (empty($a['active']) || (!$bar && !$pop)) { continue; }

            $from = strtotime($a['from'] ?? '') ?: 0;
            $until = strtotime($a['until'] ?? '') ?: PHP_INT_MAX;

            if ($now < $from - 86400 || $now > $until) { continue; }

            $out[] = [
                'type' => (string) ($a['type'] ?? 'NOTICE'), 'message' => (string) ($a['message'] ?? ''), 'speed' => (string) ($a['speed'] ?? 'medium'),
                'bar' => $bar, 'popup' => $pop, 'from' => (string) ($a['from'] ?? ''), 'until' => (string) ($a['until'] ?? ''),
                'sig' => (string) ($a['id'] ?? '') . ':' . (string) ($a['updated'] ?? ''),
            ];
        }

        $response->setHeader('Content-Type', 'application/json');
        $response->setHeader('Cache-Control', 'no-store');
        $response->writeBody(json_encode($out));
    }
}
