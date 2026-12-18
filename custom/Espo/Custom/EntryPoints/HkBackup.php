<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Backup;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * ?entryPoint=hkBackup            admin page: list of backups, "Back up now", downloads, how to restore
 * ?entryPoint=hkBackup&now=1      admin: make a backup now
 * ?entryPoint=hkBackup&auto=1     any signed-in user: makes the daily backup when the last one is older than 20 hours
 * ?entryPoint=hkBackup&file=<folder>/<file>   admin: download one backup file
 */
class HkBackup implements EntryPoint
{
    public function __construct(private User $user, private EntityManager $entityManager) {}

    private static function e(mixed $v): string
    {
        return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
    }

    private static function size(int $b): string
    {
        return $b > 1048576 ? round($b / 1048576, 1) . ' MB' : max(1, round($b / 1024)) . ' KB';
    }

    public function run(Request $request, Response $response): void
    {
        $backup = new Backup($this->entityManager);

        if ($request->getQueryParam('auto')) {
            $age = Backup::lastCompleteAge();
            $out = ['ran' => false, 'ageHours' => $age === null ? null : round($age / 3600, 1)];

            if ($age === null || $age > 20 * 3600) {
                $out = ['ran' => true] + $backup->run('automatic daily');
            }

            $response->setHeader('Content-Type', 'application/json');
            $response->writeBody(json_encode($out));

            return;
        }

        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $file = (string) $request->getQueryParam('file');

        if ($file !== '') {
            if (!preg_match('~^\d{4}-\d{2}-\d{2}_\d{4}/(database\.sql\.gz|files\.zip|code\.zip)$~', $file) || !is_file(Backup::dir() . $file)) {
                throw new Forbidden();
            }

            $response->setHeader('Content-Type', 'application/octet-stream');
            $response->setHeader('Content-Disposition', 'attachment; filename="' . str_replace('/', '_', $file) . '"');
            $response->writeBody((string) file_get_contents(Backup::dir() . $file));

            return;
        }

        $message = '';

        if ($request->getQueryParam('now')) {
            $r = $backup->run('manual');
            $message = $r['ok'] ? 'Backup finished: ' . $r['name'] : 'Backup failed: ' . ($r['message'] ?? '');
        }

        $rows = '';

        foreach (Backup::list() as $b) {
            $links = '';

            foreach ($b['files'] as $f => $s) {
                $links .= '<a href="?entryPoint=hkBackup&file=' . self::e($b['name'] . '/' . $f) . '" target="_blank">' . self::e($f) . '</a> <small>(' . self::size($s) . ')</small><br>';
            }

            $rows .= '<tr><td><b>' . self::e($b['name']) . '</b></td><td>' . ($b['complete'] ? '<span class="ok">complete</span>' : '<span class="bad">incomplete</span>') . '</td><td>' .
                self::size($b['size']) . '</td><td>' . self::e($b['info']['reason'] ?? '') . '</td><td>' . $links . '</td></tr>';
        }

        $path = Backup::dir();
        $html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Backups</title>' .
            '<link rel="icon" href="?entryPoint=hkFavicon"><style>body{font-family:Segoe UI,Arial,sans-serif;background:#eef3fb;margin:0;padding:24px;color:#0a2c55}' .
            '.card{background:#fff;border-radius:14px;padding:20px 24px;max-width:1000px;margin:0 auto 16px;box-shadow:0 4px 14px rgba(10,44,85,.08)}h1{margin:0 0 6px}' .
            'table{width:100%;border-collapse:collapse}th{background:#0a2c55;color:#fff;text-align:left;padding:8px}td{padding:8px;border-bottom:1px solid #e3eaf4;vertical-align:top}' .
            '.btn{display:inline-block;background:linear-gradient(135deg,#0a2c55,#1b5fc2);color:#fff;border-radius:99px;padding:10px 22px;font-weight:700;text-decoration:none}' .
            '.ok{color:#14693f;font-weight:700}.bad{color:#c2272d;font-weight:700}.msg{background:#dff3e8;padding:10px 14px;border-radius:10px;margin:12px 0}code{background:#f4f7fc;padding:2px 6px;border-radius:6px}</style></head><body>' .
            '<div class="card"><h1>Backups</h1><p>A full backup (database, uploaded files, custom code and settings) is made automatically once a day, the first time anybody opens the system that day. ' .
            'The last 30 days are all kept, then the first backup of every month is kept for ever.</p>' .
            ($message ? '<div class="msg">' . self::e($message) . '</div>' : '') .
            '<a class="btn" href="?entryPoint=hkBackup&now=1">Back up now</a> &nbsp; <small>Saved on this computer in <code>' . self::e($path) . '</code></small></div>' .
            '<div class="card"><table><thead><tr><th>Backup (date_time)</th><th>Status</th><th>Size</th><th>Made by</th><th>Files (click to download)</th></tr></thead><tbody>' .
            ($rows ?: '<tr><td colspan="5">No backup yet. Click "Back up now".</td></tr>') . '</tbody></table></div>' .
            '<div class="card"><h3>Keep a copy somewhere else</h3><p>A backup on the same computer does not help if the computer is lost. Copy the <code>data\backups</code> folder to a USB drive, Google Drive or OneDrive regularly.</p>' .
            '<h3>How to restore</h3><p>1) Unzip <code>code.zip</code> over the system folder (only if the code was lost). 2) Unzip <code>files.zip</code> into the system folder (restores uploads). ' .
            '3) In phpMyAdmin: select the database, click Import, choose <code>database.sql.gz</code>. 4) Administration &rarr; Clear Cache and Rebuild. If unsure, ask before restoring: a restore replaces current data.</p></div>' .
            '</body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
