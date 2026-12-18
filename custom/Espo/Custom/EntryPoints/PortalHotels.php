<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\InjectableFactory;
use Espo\Custom\Classes\HotelKurki\PortalImporter;
use Espo\Entities\User;

/**
 * Admin page: ?entryPoint=portalHotels
 * Lists the hotels of the portal (Makkah / Madinah) with their ids, ready to paste into the
 * "hotels" setting of data/hotel-kurki-portal.json.
 */
class PortalHotels implements EntryPoint
{
    public function __construct(private User $user, private InjectableFactory $injectableFactory) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $e = fn($v) => htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');

        try {
            $hotels = $this->injectableFactory->create(PortalImporter::class)->portalHotels();
            $problem = '';
        } catch (\Throwable $ex) {
            $hotels = [];
            $problem = $ex->getMessage();
        }

        $rows = '';
        $json = [];

        foreach ($hotels as $h) {
            $rows .= '<tr><td>' . $e($h['type']) . '</td><td>' . $e($h['name']) . '</td><td><code>' . $e($h['oid']) . '</code></td></tr>';
            $json[] = ['name' => $h['name'], 'type' => $h['type'], 'oid' => $h['oid'], 'crmHotelName' => '', 'keyword' => ''];
        }

        $body = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><title>Portal hotels</title><style>body{font:14px Arial;margin:24px;color:#10233f}'
            . 'table{border-collapse:collapse}td,th{border:1px solid #d6dfec;padding:6px 10px;text-align:left}th{background:#0a2c55;color:#fff}'
            . 'pre{background:#f4f7fc;padding:12px;border-radius:8px;overflow:auto}</style></head><body><h2>Hotels on the portal</h2>'
            . ($problem !== '' ? '<p style="color:#c62828"><b>Problem:</b> ' . $e($problem) . '</p>' : '')
            . ($rows !== '' ? '<table><tr><th>Type</th><th>Hotel</th><th>Id (oid)</th></tr>' . $rows . '</table>'
                . '<h3>Copy the hotels you want into <code>"hotels"</code> in data/hotel-kurki-portal.json</h3>'
                . '<p>Leave <code>crmHotelName</code> and <code>keyword</code> empty to match the CRM hotel automatically from the hotel names on each voucher.</p>'
                . '<pre>"hotels": ' . $e(json_encode($json, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) . '</pre>'
                : ($problem === '' ? '<p>No hotel lists were found on the portal page.</p>' : ''))
            . '</body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($body);
    }
}
