<?php
// usage: php tab.php <appdir> [undo]  (idempotent) - points the two package reports at the new-tab entry point (HKPR72)
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$c = $app->getContainer();
$tabs = $c->get('config')->get('tabList') ?: [];
$undo = ($argv[2] ?? '') === 'undo';
$isRep = fn ($x) => is_object($x) && (strpos((string) ($x->url ?? ''), '#PkgReport/') === 0 || strpos((string) ($x->url ?? ''), 'entryPoint=packageReport') !== false);
$mk = fn ($t, $u, $i) => (object) ['type' => 'url', 'id' => 'pr' . random_int(100000, 999999), 'text' => $t, 'url' => $u, 'iconClass' => $i, 'color' => '#0a2c55', 'aclScope' => 'CPackage'];
foreach ($tabs as $i => $t) {
    if (!is_object($t) || ($t->type ?? '') !== 'group' || ($t->text ?? '') !== 'Umrah Packages') { continue; }
    $items = array_values(array_filter($t->itemList ?? [], fn ($x) => !$isRep($x)));
    if ($undo) {
        $items[] = $mk('Package Selling Report', '#PkgReport/package', 'fas fa-file-pdf');
        $items[] = $mk('Daily Package Selling Report', '#PkgReport/daily', 'fas fa-calendar-day');
    } else {
        $items[] = $mk('Package Selling Report', '?entryPoint=packageReport&type=package', 'fas fa-file-pdf');
        $items[] = $mk('Daily Package Selling Report', '?entryPoint=packageReport&type=daily', 'fas fa-calendar-day');
    }
    $t->itemList = $items;
    $tabs[$i] = $t;
}
$w = $c->get('injectableFactory')->create(\Espo\Core\Utils\Config\ConfigWriter::class);
$w->set('tabList', $tabs);
$w->save();
echo "tab: done\n";
