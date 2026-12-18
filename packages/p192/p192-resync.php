<?php
chdir('/var/www/espocrm');
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$app->setupSystemUser();
$em = $app->getContainer()->getByClass(\Espo\ORM\EntityManager::class);
$seats = new \Espo\Custom\Classes\HotelKurki\SeatSync($em);
$done = [];
$n = 0;
foreach ($em->getRDBRepository('CPackage')->where(['umrahKey!=' => null])->find() as $p) {
    $k = implode('|', [$p->get('airlineId'), $p->get('outbound'), $p->get('inbound'), $p->get('departureDate')]);
    if (isset($done[$k])) { continue; }
    $done[$k] = 1;
    $seats->package($p->getId());
    $n++;
}
echo "RESYNC $n flights\n";
