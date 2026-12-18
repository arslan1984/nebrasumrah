<?php

namespace Espo\Custom\Api;

use Espo\Core\Api\Action;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Api\ResponseComposer;
use Espo\Core\Exceptions\Forbidden;
use Espo\Entities\User;

/**
 * Alert bar messages (HKAL62).
 * GET    /HkAlert          : alerts that are live now for the signed-in user (admins, sub admins, agents)
 * GET    /HkAlert?all=1    : admin only, every alert with its status
 * POST   /HkAlert          : admin only, create (no id) or update (id) an alert
 * DELETE /HkAlert/:id      : admin only
 * Stored in data/hk-alerts.json (no database change).
 */
class HkAlert implements Action
{
    public function __construct(private User $user) {}

    private function file(): string
    {
        return dirname(__DIR__, 4) . '/data/hk-alerts.json';
    }

    private function load(): array
    {
        $f = $this->file();
        if (!is_file($f)) { return []; }
        $a = json_decode((string) file_get_contents($f), true);
        return is_array($a) ? $a : [];
    }

    private function save(array $a): void
    {
        file_put_contents($this->file(), json_encode(array_values($a), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
    }

    private function iso(?string $s): string
    {
        $t = $s ? strtotime($s) : false;
        return $t ? gmdate('Y-m-d\TH:i:s\Z', $t) : '';
    }

    private function audience(): string
    {
        if ($this->user->isAdmin()) { return 'admin'; }
        if ($this->user->isPortal()) { return 'agent'; }
        return 'sub';
    }

    private function status(array $a, int $now): string
    {
        if (empty($a['active'])) { return 'paused'; }
        $f = strtotime($a['from'] ?? '') ?: 0;
        $u = strtotime($a['until'] ?? '') ?: PHP_INT_MAX;
        if ($now < $f) { return 'waiting'; }
        if ($now > $u) { return 'ended'; }
        return 'live';
    }

    public function process(Request $request): Response
    {
        $method = $request->getMethod();
        $now = time();

        if ($method === 'GET') {
            $all = (string) $request->getQueryParam('all') === '1';
            if ($all && !$this->user->isAdmin()) { throw new Forbidden(); }
            $me = $this->audience();
            $out = [];
            foreach ($this->load() as $a) {
                $st = $this->status($a, $now);
                if ($all) {
                    $a['status'] = $st;
                    $out[] = $a;
                } elseif (($st === 'live' || $st === 'waiting') && !empty(($a['to'] ?? [])[$me])) {
                    $out[] = [
                        'from' => $a['from'] ?? '', 'until' => $a['until'] ?? '',
                        'id' => $a['id'], 'type' => $a['type'] ?? 'NOTICE', 'message' => $a['message'] ?? '',
                        'speed' => $a['speed'] ?? 'medium', 'sig' => $a['id'] . ':' . ($a['updated'] ?? ''),
                    ];
                }
            }
            if ($all) { usort($out, fn($x, $y) => strcmp($y['created'] ?? '', $x['created'] ?? '')); }
            return ResponseComposer::json($out);
        }

        if (!$this->user->isAdmin()) { throw new Forbidden(); }

        $list = $this->load();

        if ($method === 'DELETE') {
            $id = (string) $request->getRouteParam('id');
            $list = array_filter($list, fn($a) => ($a['id'] ?? '') !== $id);
            $this->save($list);
            return ResponseComposer::json(true);
        }

        $b = $request->getParsedBody();
        $b = is_object($b) ? (array) $b : [];
        $to = (array) ($b['to'] ?? []);
        $rec = [
            'id' => (string) ($b['id'] ?? ''),
            'type' => mb_substr(strtoupper(trim((string) ($b['type'] ?? 'NOTICE'))), 0, 30),
            'message' => mb_substr(strtoupper(trim((string) ($b['message'] ?? ''))), 0, 1500),
            'to' => ['admin' => !empty($to['admin']), 'sub' => !empty($to['sub']), 'agent' => !empty($to['agent']), 'web' => !empty($to['web']), 'popup' => !empty($to['popup'])],
            'from' => $this->iso((string) ($b['from'] ?? '')) ?: gmdate('Y-m-d\TH:i:s\Z'),
            'until' => $this->iso((string) ($b['until'] ?? '')),
            'speed' => in_array(($b['speed'] ?? ''), ['slow', 'medium', 'fast'], true) ? $b['speed'] : 'medium',
            'active' => !array_key_exists('active', $b) || !empty($b['active']),
            'updated' => (string) $now,
        ];
        if ($rec['message'] === '') { return ResponseComposer::json(['error' => 'MESSAGE IS EMPTY']); }

        $found = false;
        foreach ($list as $i => $a) {
            if ($rec['id'] !== '' && ($a['id'] ?? '') === $rec['id']) {
                $rec['created'] = $a['created'] ?? gmdate('Y-m-d\TH:i:s\Z');
                $list[$i] = $rec;
                $found = true;
            }
        }
        if (!$found) {
            $rec['id'] = $rec['id'] !== '' ? $rec['id'] : uniqid('al');
            $rec['created'] = gmdate('Y-m-d\TH:i:s\Z');
            $list[] = $rec;
        }
        $this->save($list);
        return ResponseComposer::json($rec);
    }
}
