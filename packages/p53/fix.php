<?php
// usage: php fix.php <appdir> <backupdir>  - brings back the 3 Nov - 30 Nov rates that p52 replaced, and ends old rows on 30 Nov
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$app->setupSystemUser();
$em = $app->getContainer()->get('entityManager');
$bk = rtrim($argv[2], '/') . '/p52-backup.json';
$b = json_decode(file_get_contents($bk), true);
$cut = '2026-12-01'; $end = '2026-11-30';
$repo = $em->getRDBRepository('CRateCard');
$n = 0;
foreach ($b['cards'] as $row) {
    if (($row['effectiveFrom'] ?? '9') >= $cut) { continue; }
    $hid = $row['hotelId'];
    $dup = $repo->where(['hotelId' => $hid, 'kind' => 'Selling', 'effectiveFrom' => $row['effectiveFrom']])->findOne();
    if ($dup) { continue; }
    $h = $em->getEntityById('CHotel', $hid);
    $hn = $h ? $h->get('name') : ($row['hotelName'] ?? '');
    unset($row['id'], $row['createdAt'], $row['modifiedAt'], $row['createdById'], $row['createdByName'], $row['modifiedById'], $row['modifiedByName']);
    $row['effectiveTo'] = $end; $row['hotelName'] = $hn;
    $row['name'] = $hn . ' · RATE PP · ' . $row['effectiveFrom'] . ' TO ' . $end;
    $c = $em->createEntity('CRateCard', $row);
    $b['createdCards'][] = $c->getId();
    $n++;
}
$m = 0;
foreach ($repo->where(['kind' => 'Selling'])->find() as $c) {
    $f = $c->get('effectiveFrom'); $t = $c->get('effectiveTo');
    if ($f && $f < $cut && $t && $t >= $cut) {
        $c->set(['effectiveTo' => $end, 'name' => $c->get('hotelName') . ' · RATE PP · ' . $f . ' TO ' . $end]);
        $em->saveEntity($c); $m++;
    }
}
file_put_contents($bk, json_encode($b));
echo "p53: restored $n rows for 3 Nov - 30 Nov, shortened $m old rows to end 30 Nov\n";
