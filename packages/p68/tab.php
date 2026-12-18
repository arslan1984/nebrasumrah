<?php
// usage: php tab.php <appdir> [remove]   (idempotent)
// renames the navbar groups "Manage Packages" -> "Umrah Packages" and "Manage Groups" -> "Ticket Groups",
// and adds the two package reports to "Umrah Packages" (HKPR68)
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$c = $app->getContainer();
$config = $c->get('config');
$tabs = $config->get('tabList') ?: [];
$remove = ($argv[2] ?? '') === 'remove';
$isRep = fn ($x) => is_object($x) && strpos((string) ($x->url ?? ''), '#PkgReport/') === 0;
$pk = ['Manage Packages', 'Umrah Packages'];
$gr = ['Manage Groups', 'Ticket Groups'];
foreach ($tabs as $i => $t) {
    if (!is_object($t) || ($t->type ?? '') !== 'group') { continue; }
    $txt = $t->text ?? '';
    if ($remove) {
        if ($txt === $pk[1]) { $t->text = $pk[0]; $t->itemList = array_values(array_filter($t->itemList ?? [], fn ($x) => !$isRep($x))); }
        if ($txt === $gr[1]) { $t->text = $gr[0]; }
    } else {
        if ($txt === $gr[0]) { $t->text = $gr[1]; }
        if ($txt === $pk[0] || $txt === $pk[1]) {
            $t->text = $pk[1];
            $items = $t->itemList ?? [];
            if (!array_filter($items, $isRep)) {
                $items[] = (object) ['type' => 'url', 'id' => 'pr' . random_int(100000, 999999), 'text' => 'Package Selling Report', 'url' => '#PkgReport/package', 'iconClass' => 'fas fa-file-pdf', 'color' => '#0a2c55', 'aclScope' => 'CPackage'];
                $items[] = (object) ['type' => 'url', 'id' => 'pr' . random_int(100000, 999999), 'text' => 'Daily Package Selling Report', 'url' => '#PkgReport/daily', 'iconClass' => 'fas fa-calendar-day', 'color' => '#0a2c55', 'aclScope' => 'CPackage'];
                $t->itemList = $items;
            }
        }
    }
    $tabs[$i] = $t;
}
$w = $c->get('injectableFactory')->create(\Espo\Core\Utils\Config\ConfigWriter::class);
$w->set('tabList', $tabs);
$w->save();
echo $remove ? "tab: restored\n" : "tab: done\n";
