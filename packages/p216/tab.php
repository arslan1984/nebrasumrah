<?php
// usage: php tab.php <appdir> [undo]  (idempotent) - adds "Department Queue" next to Package Bookings (HKDEPT213)
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$c = $app->getContainer();
$tabs = $c->get('config')->get('tabList') ?: [];
$undo = ($argv[2] ?? '') === 'undo';
$isQ = fn ($x) => is_object($x) && ($x->url ?? '') === '#CPackageBooking/queue';
$done = false;
$walk = function (array $list) use (&$walk, $isQ, $undo, &$done) {
    $out = [];
    foreach ($list as $t) {
        if (is_object($t) && isset($t->itemList) && is_array($t->itemList)) {
            $t->itemList = $walk($t->itemList);
        }
        if ($isQ($t)) { continue; }
        $out[] = $t;
        if (!$undo && !$done && ($t === 'CPackageBooking' || (is_object($t) && ($t->text ?? '') === 'Package Bookings'))) {
            $out[] = (object) ['type' => 'url', 'id' => 'dq213', 'text' => 'Department Queue', 'url' => '#CPackageBooking/queue', 'iconClass' => 'fas fa-tasks', 'color' => '#0a2c55', 'aclScope' => 'CPackageBooking'];
            $done = true;
        }
    }
    return $out;
};
$tabs = json_decode(json_encode($tabs)) ?: [];
$tabs = $walk($tabs);
if (!$undo && !$done) { echo "tab: Package Bookings item not found, nothing added\n"; exit(0); }
$w = $c->get('injectableFactory')->create(\Espo\Core\Utils\Config\ConfigWriter::class);
$w->set('tabList', $tabs);
$w->save();
echo "tab: done\n";
