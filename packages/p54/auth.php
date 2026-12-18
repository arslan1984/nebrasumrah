<?php
// usage: php auth.php <appdir>  - shows the last login attempts and clears recent failed ones (lifts a lock-out)
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$app->setupSystemUser();
$em = $app->getContainer()->get('entityManager');
$repo = $em->getRDBRepository('AuthLogRecord');
$rows = $repo->order('createdAt', 'DESC')->limit(0, 12)->find();
echo "LAST 12 LOGIN ATTEMPTS (UTC time):\n";
foreach ($rows as $r) {
    echo $r->get('createdAt') . '  user=' . $r->get('username') . '  ip=' . $r->get('ipAddress') . '  denied=' . ($r->get('isDenied') ? 'YES ' . $r->get('denialReason') : 'no') . "\n";
}
$since = gmdate('Y-m-d H:i:s', time() - 6 * 3600);
$n = 0;
foreach ($repo->where(['isDenied' => true, 'createdAt>=' => $since])->find() as $r) { $em->removeEntity($r); $n++; }
echo "cleared $n failed attempts from the last 6 hours\n";
