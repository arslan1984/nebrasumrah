<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Series;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/** Admin page: numbering of every series, and "start fresh" (?entryPoint=numbering). */
class Numbering implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private User $user) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $msg = '';

        if (strtoupper(trim((string) $request->getQueryParam('confirm'))) === 'RESTART') {
            Series::reset($this->entityManager);
            $msg = 'NUMBERING RESTARTED. EVERY SERIES NOW CONTINUES FROM THE HIGHEST NUMBER THAT STILL EXISTS.';
        }

        $rows = '';

        foreach (Series::status($this->entityManager) as [$label, $last, $next, $live]) {
            $rows .= '<tr><td>' . htmlspecialchars(strtoupper($label)) . '</td><td class="r">' . $last . '</td><td class="r">' . $live . '</td><td class="r n">' . $next . '</td></tr>';
        }

        $html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Numbering</title><style>'
            . 'body{margin:0;background:#eef2fa;font-family:Inter,"Segoe UI",sans-serif;color:#0b2a5b}.w{max-width:900px;margin:24px auto;padding:0 16px}'
            . 'h1{font-size:20px;letter-spacing:.06em;text-transform:uppercase;margin:0 0 6px}p{font-size:13px;line-height:1.55;margin:6px 0 14px;color:#34507e}'
            . '.c{background:#fff;border:1px solid #d9b25f;border-radius:14px;padding:16px;margin-bottom:16px;box-shadow:0 6px 20px rgba(11,42,91,.08)}'
            . 'table{width:100%;border-collapse:collapse;font-size:13px}th{background:#0b2a5b;color:#e7c873;text-align:left;padding:9px 10px;font-size:11px;letter-spacing:.08em;text-transform:uppercase}'
            . 'td{padding:9px 10px;border-bottom:1px solid #e3e9f5}.r{text-align:right}.n{font-weight:700;color:#8a6a14}'
            . '.m{background:#e6f6ec;border:1px solid #1a8f4a;color:#126b37;padding:10px 12px;border-radius:10px;margin-bottom:14px;font-weight:600;font-size:13px}'
            . 'input{height:40px;border:1px solid #d9b25f;border-radius:10px;padding:0 12px;text-transform:uppercase;font-size:14px}'
            . 'button{height:40px;border:0;border-radius:999px;padding:0 20px;background:linear-gradient(135deg,#f6e0a0,#d2a948);color:#0b2a5b;font-weight:700;cursor:pointer}'
            . '</style></head><body><div class="w">'
            . ($msg !== '' ? '<div class="m">' . htmlspecialchars($msg) . '</div>' : '')
            . '<div class="c"><h1>Numbering</h1><p>A number is never given twice. A cancelled record keeps its number, and the number of a deleted record is never used again. The next record always gets the next number.</p>'
            . '<table><tr><th>Series</th><th class="r">Last number given</th><th class="r">Highest still in the system</th><th class="r">Next number</th></tr>' . $rows . '</table></div>'
            . '<div class="c"><h1>Start fresh</h1><p>Use this only after you have cleared the test data and want to begin with real data. Every series goes back to the highest number that still exists, so with no records left every series starts again from 1. Records that still exist are never renumbered. Type RESTART to confirm.</p>'
            . '<form method="get" onsubmit="return confirm(\'Restart all numbering?\')"><input type="hidden" name="entryPoint" value="numbering"><input name="confirm" placeholder="TYPE RESTART" autocomplete="off"> <button type="submit">Restart numbering</button></form></div>'
            . '</div></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
