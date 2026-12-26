<?php
// usage: php tab.php <appdir> [undo]  (idempotent) - adds "TBA Groups" next to Umrah Packages (HKTBA271), in the main menu and in every portal menu
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$c = $app->getContainer();
$undo = ($argv[2] ?? '') === 'undo';
$isT = fn ($x) => is_object($x) && ($x->url ?? '') === '#CPackageBooking/tba';
$mk = fn () => (object) ['type' => 'url', 'id' => 'tba271', 'text' => 'TBA Groups', 'url' => '#CPackageBooking/tba', 'iconClass' => 'fas fa-users', 'color' => '#0a2c55', 'aclScope' => 'CPackageBooking'];
$has = function (array $l, string $t) use (&$has): bool {
    foreach ($l as $x) {
        if ($x === $t || (is_object($x) && isset($x->itemList) && is_array($x->itemList) && $has($x->itemList, $t))) { return true; }
    }
    return false;
};
$fix = function (array $tabs) use ($isT, $mk, $undo, $has) {
    $after = $has($tabs, 'CPackage') ? 'CPackage' : 'CPackageBooking';
    $done = false;
    $walk = function (array $list) use (&$walk, $isT, $mk, $undo, $after, &$done) {
        $out = [];
        foreach ($list as $t) {
            if (is_object($t) && isset($t->itemList) && is_array($t->itemList)) { $t->itemList = $walk($t->itemList); }
            if ($isT($t)) { continue; }
            $out[] = $t;
            if (!$undo && !$done && $t === $after) { $out[] = $mk(); $done = true; }
        }
        return $out;
    };
    return [$walk($tabs), $done];
};
$em = $c->get('entityManager');
[$tabs, $done] = $fix($c->get('config')->get('tabList') ?: []);
if ($undo || $done) {
    $w = $c->get('injectableFactory')->create(\Espo\Core\Utils\Config\ConfigWriter::class);
    $w->set('tabList', $tabs);
    $w->save();
}
echo "tab main: " . ($undo ? 'removed' : ($done ? 'added' : 'anchor not found')) . "\n";
foreach ($em->getRDBRepository('Portal')->find() as $p) {
    $l = $p->get('tabList');
    if (!is_array($l) || !$l) { continue; }
    [$t2, $d2] = $fix($l);
    if ($undo || $d2) { $p->set('tabList', $t2); $em->saveEntity($p); }
    echo "tab portal " . $p->get('name') . ": " . ($undo ? 'removed' : ($d2 ? 'added' : 'anchor not found')) . "\n";
}
