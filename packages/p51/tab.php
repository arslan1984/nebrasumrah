<?php
// usage: php tab.php <appdir> [remove]   (idempotent) adds "Exchange Rate" to the navbar group "Price Lists"
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$c = $app->getContainer();
$config = $c->get('config');
$tabs = $config->get('tabList') ?: [];
$remove = ($argv[2] ?? '') === 'remove';
$isEx = fn ($x) => is_object($x) && ($x->url ?? '') === '#ExchangeRate';
if ($remove) {
    foreach ($tabs as $i => $t) {
        if (is_object($t) && !empty($t->itemList)) { $t->itemList = array_values(array_filter($t->itemList, fn ($x) => !$isEx($x))); $tabs[$i] = $t; }
    }
    $w = $c->get('injectableFactory')->create(\Espo\Core\Utils\Config\ConfigWriter::class);
    $w->set('tabList', $tabs);
    $w->save();
    echo "tab: removed\n";
    exit(0);
}
if (strpos(json_encode($tabs), '#ExchangeRate') !== false) { echo "tab: already there\n"; exit(0); }
$done = false;
foreach ($tabs as $i => $t) {
    if (is_object($t) && ($t->type ?? '') === 'group' && ($t->text ?? '') === 'Price Lists') {
        $items = $t->itemList ?? [];
        $items[] = (object) ['type' => 'url', 'id' => (string) random_int(1000000, 9999999), 'text' => 'Exchange Rate', 'url' => '#ExchangeRate', 'iconClass' => 'fas fa-money-bill-transfer', 'color' => '#0a2c55', 'onlyAdmin' => true];
        $t->itemList = $items;
        $tabs[$i] = $t;
        $done = true;
    }
}
if (!$done) { echo "tab: group 'Price Lists' not found, add it by hand\n"; exit(0); }
$w = $c->get('injectableFactory')->create(\Espo\Core\Utils\Config\ConfigWriter::class);
$w->set('tabList', $tabs);
$w->save();
echo "tab: added\n";
