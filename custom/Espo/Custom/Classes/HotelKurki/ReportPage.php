<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Api\Response;

/**
 * One look for every report page (filters, cards, table, print, CSV).
 * cfg: title, entry, filters [[name,label,kind(date|select),options,value]], cards [[value,label]], head [..], rows [[cell,..]] (cells are plain text),
 *      right [column index,..], note, csv (bool), csvName
 */
class ReportPage
{
    public static function e(mixed $v): string
    {
        return htmlspecialchars((string) $v, ENT_QUOTES, 'UTF-8');
    }

    public static function today(): string
    {
        return (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
    }

    public static function date(?string $v, string $default): string
    {
        return preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $v) ? (string) $v : $default;
    }

    public static function send(Response $response, array $cfg): void
    {
        $head = $cfg['head'];
        $rows = $cfg['rows'];

        if (!empty($cfg['csv'])) {
            $out = fopen('php://temp', 'w+');
            fputcsv($out, $head);

            foreach ($rows as $r) {
                fputcsv($out, $r);
            }

            rewind($out);
            $response->setHeader('Content-Type', 'text/csv; charset=utf-8');
            $response->setHeader('Content-Disposition', 'attachment; filename="' . ($cfg['csvName'] ?? 'report') . '.csv"');
            $response->writeBody("\xEF\xBB\xBF" . stream_get_contents($out));

            return;
        }

        $right = $cfg['right'] ?? [];
        $form = '<input type="hidden" name="entryPoint" value="' . self::e($cfg['entry']) . '">';
        $query = ['entryPoint' => $cfg['entry'], 'csv' => 1];

        foreach ($cfg['filters'] as [$name, $label, $kind, $options, $value]) {
            $query[$name] = $value;

            if ($kind === 'date') {
                $form .= '<label>' . self::e($label) . '<input type="date" name="' . $name . '" value="' . self::e($value) . '"></label>';

                continue;
            }

            $opts = '';

            foreach ($options as $k => $l) {
                $opts .= '<option value="' . self::e($k) . '"' . ((string) $k === (string) $value ? ' selected' : '') . '>' . self::e($l) . '</option>';
            }

            $form .= '<select name="' . $name . '" title="' . self::e($label) . '">' . $opts . '</select>';
        }

        $cards = '';

        foreach ($cfg['cards'] as [$v, $l]) {
            $cards .= '<div class="c"><b>' . self::e($v) . '</b><span>' . self::e($l) . '</span></div>';
        }

        $th = '';

        foreach ($head as $i => $h) {
            $th .= '<th' . (in_array($i, $right, true) ? ' class="r"' : '') . '>' . self::e($h) . '</th>';
        }

        $body = '';

        foreach ($rows as $r) {
            $body .= '<tr>';

            foreach ($r as $i => $c) {
                $body .= '<td' . (in_array($i, $right, true) ? ' class="r"' : '') . '>' . self::e($c) . '</td>';
            }

            $body .= '</tr>';
        }

        if ($body === '') {
            $body = '<tr><td colspan="' . count($head) . '" class="empty">Nothing found for these filters.</td></tr>';
        }

        $html = '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' . self::e($cfg['title']) . '</title><style>
body{margin:0;font-family:"Segoe UI",Arial,sans-serif;font-size:14px;background:#eef3fa;color:#0d2748}
.wrap{max-width:1400px;margin:0 auto;padding:22px}h1{font-size:20px;margin:0 0 14px}
form{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px}label{display:flex;gap:6px;align-items:center;font-size:12px;color:#5f7391;font-weight:700}
input,select,button,a.btn{font:inherit;padding:8px 10px;border:1px solid #cfd9e8;border-radius:8px;background:#fff;color:#0d2748}
button,a.btn{background:#0d2748;color:#fff;font-weight:700;cursor:pointer;border:0;text-decoration:none}button.g,a.g{background:#d9b25f;color:#0d2748}
.cards{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:14px}.c{background:#fff;border-radius:14px;padding:10px 18px;border-top:4px solid #d9b25f;box-shadow:0 6px 22px rgba(8,34,68,.08)}.c b{display:block;font-size:19px}.c span{font-size:11px;font-weight:700;color:#5f7391;text-transform:uppercase;letter-spacing:.06em}
table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 6px 22px rgba(8,34,68,.08)}
th{background:#f4f7fc;color:#5f7391;font-size:11px;text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:10px 12px;border-bottom:2px solid #dbe4f0;white-space:nowrap}
td{font-size:13px;padding:9px 12px;border-top:1px solid #edf1f7;vertical-align:top}td.r,th.r{text-align:right;white-space:nowrap}.empty{text-align:center;padding:30px;color:#5f7391}.s{font-size:11px;color:#5f7391}
@media print{form,.nopr{display:none}body{background:#fff}.wrap{padding:0}}
</style></head><body><div class="wrap"><h1>' . self::e($cfg['title']) . '</h1>
<form method="get">' . $form . '<button>Show</button><button type="button" class="g" onclick="window.print()">Print</button><a class="btn g" href="?' . self::e(http_build_query($query)) . '">Download CSV</a></form>
<div class="cards">' . $cards . '</div><table><tr>' . $th . '</tr>' . $body . '</table>' . (!empty($cfg['note']) ? '<p class="s">' . self::e($cfg['note']) . '</p>' : '') . '</div></body></html>';

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody($html);
    }
}
