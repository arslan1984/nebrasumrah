<?php
// usage: php tabfix.php <appdir> [add]   removes (or re-adds) "Hotel Offers" in the navbar group "Umrah Packages" (or "Manage Packages") only; the Price Lists group keeps its own.
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$c = $app->getContainer();
$config = $c->get('config');
$tabs = json_decode(json_encode($config->get('tabList') ?: []), true); // plain arrays, whatever the config returned
$add = ($argv[2] ?? '') === 'add';
$n = 0; $seen = [];
foreach ($tabs as $i => $t) {
    if (!is_array($t)) { continue; }
    $seen[] = ($t['type'] ?? '?') . ':' . ($t['text'] ?? '?');
    if (($t['type'] ?? '') !== 'group' || !in_array($t['text'] ?? '', ['Umrah Packages', 'Manage Packages'], true)) { continue; }
    $items = $t['itemList'] ?? [];
    if ($add) {
        foreach ($items as $x) { if (is_array($x) && ($x['url'] ?? '') === '#HotelOffers') { echo "tab: already there\n"; exit(0); } }
        $items[] = ['type' => 'url', 'id' => (string) random_int(1000000, 9999999), 'text' => 'Hotel Offers', 'url' => '#HotelOffers', 'iconClass' => 'fas fa-percent', 'color' => '#0a2c55', 'onlyAdmin' => true];
        $n++;
    } else {
        $before = count($items);
        $items = array_values(array_filter($items, function ($x) { return !(is_array($x) && (($x['url'] ?? '') === '#HotelOffers' || ($x['text'] ?? '') === 'Hotel Offers')); }));
        $n += $before - count($items);
    }
    $tabs[$i]['itemList'] = $items;
}
if ($n === 0 && !$add) { echo "tab: nothing found. Groups seen: " . implode(' | ', $seen) . "\n"; exit(1); }
$w = $c->get('injectableFactory')->create(\Espo\Core\Utils\Config\ConfigWriter::class);
$w->set('tabList', $tabs);
$w->save();
echo ($add ? "tab: added " : "tab: removed ") . $n . "\n";
