<?php
// usage: php load.php <appdir> <backupdir>      loads Umrah 1448-H hotel tariff (5 periods) into CHotel / CRateCard
// usage: php load.php <appdir> <backupdir> undo  restores everything from <backupdir>/p52-backup.json
chdir($argv[1]);
require_once 'bootstrap.php';
$app = new \Espo\Core\Application();
$app->setupSystemUser();
$em = $app->getContainer()->get('entityManager');
$bk = rtrim($argv[2], '/') . '/p52-backup.json';
$undo = ($argv[3] ?? '') === 'undo';

if ($undo) {
    if (!is_file($bk)) { echo "no backup file $bk\n"; exit(1); }
    $b = json_decode(file_get_contents($bk), true);
    foreach ($b['createdCards'] as $id) { $e = $em->getEntityById('CRateCard', $id); if ($e) { $em->removeEntity($e); } }
    foreach ($b['createdHotels'] as $id) { $e = $em->getEntityById('CHotel', $id); if ($e) { $em->removeEntity($e); } }
    foreach ($b['cards'] as $row) {
        $e = $em->getEntityById('CRateCard', $row['id']);
        if ($e) { $e->set($row); $em->saveEntity($e); } else { $em->createEntity('CRateCard', $row); }
    }
    foreach ($b['hotels'] as $row) {
        $e = $em->getEntityById('CHotel', $row['id']);
        if ($e) { $e->set($row); $em->saveEntity($e); }
    }
    echo "p52: restored\n";
    exit(0);
}

// name shown, keyword rule, city, location, distance, [sharing, quint, quad, triple, double] per period
$P = [
    ['2026-12-01', '2026-12-10'],
    ['2026-12-11', '2027-02-05'],
    ['2027-02-06', '2027-02-26'],
    ['2027-02-27', '2027-03-10'],
    ['2027-03-11', '2027-04-06'],
];
$N = null;
$H = [
    ['WEDAM SIX', '/WEDAM/', 'Makkah', 'IBRAHIM KHALIL ROAD', 'SHUTTLE', [[15,15,19,25,38],[19,19,24,32,48],[37,37,46,62,93],[53,53,66,88,133],[15,15,19,25,38]]],
    ['JADDA AL KHALIL / WHITE LION', '/WHITE LION|JADDA/', 'Makkah', 'HIJRA ROAD', '1200 M', [[22,22,26,35,53],[26,26,33,43,65],[47,47,59,78,118],[77,77,96,128,193],[22,22,26,35,53]]],
    ['LAND PREMIUM / LOLO TOHEED / SIMILAR', '/LAND PREMIUM/', 'Makkah', 'IBRAHIM KHALIL ROAD', '1100 M', [[31,31,39,52,78],[35,35,41,55,83],[67,67,84,112,168],[107,107,134,178,268],[31,31,39,52,78]]],
    ['MASARAT KHALIL / NADA HIJRA', '/MASARAT KHALIL/', 'Makkah', 'IBRAHIM KHALIL / HIJRA ROAD', '750 M', [[40,$N,46,62,93],[55,$N,56,75,113],[79,$N,90,120,180],[136,$N,154,205,308],[40,$N,46,62,93]]],
    ['MASARAT GOLDEN', '/MASARAT GOLDEN/', 'Makkah', 'IBRAHIM KHALIL ROAD', '550 M', [[46,46,51,68,103],[69,69,79,105,158],[91,91,104,138,208],[174,174,196,262,393],[46,46,51,68,103]]],
    ['QADAT AL DYAFAH / HAMOUDA NEBRAS GOLDEN / AFFAQ AL MASI', '/QADAT/', 'Madinah', 'OMER BIN AL KHATTAB ROAD', 'SHUTTLE', [[28,28,35,47,70],[34,36,43,57,85],[35,35,44,58,88],[40,40,50,67,100],[28,28,35,47,71]]],
    ['HAMOUDA AL MASI', '/HAMOUDA AL MASI/', 'Madinah', 'MASJID BILAL SIDE', '550 M', [[37,37,46,62,93],[51,51,58,77,115],[56,56,64,85,128],[59,59,68,90,135],[37,37,46,62,93]]],
    ['HAMOUDA NEBRAS 1&2 (OLD BURJ HAKEEM)', '/HAMOUDA NEBRAS\s*(1|&)/', 'Madinah', 'MASJID BILAL SIDE', '400 M', [[43,43,50,67,100],[67,67,76,102,153],[68,68,78,103,155],[69,69,79,105,158],[43,43,50,67,100]]],
    ['MARKAZIA / SIMILAR', '/MARKAZIA/', 'Madinah', 'MARKAZIA', '250 M', [[$N,$N,113,150,225],[$N,$N,159,212,318],[$N,$N,159,212,318],[$N,$N,171,228,343],[$N,$N,79,105,158]]],
];

$hotels = $em->getRDBRepository('CHotel')->find();
$bak = ['hotels' => [], 'cards' => [], 'createdHotels' => [], 'createdCards' => []];
$first = $P[0][0]; $last = $P[4][1];
$cardRepo = $em->getRDBRepository('CRateCard');

foreach ($H as $h) {
    [$name, $rx, $city, $loc, $dist, $rates] = $h;
    $hit = [];
    foreach ($hotels as $x) { if (preg_match($rx . 'i', (string) $x->get('name'))) { $hit[] = $x; } }
    if (count($hit) > 1) { usort($hit, fn ($a, $b) => strlen($a->get('name')) <=> strlen($b->get('name'))); echo "WARN several hotels match $name, using " . $hit[0]->get('name') . "\n"; }
    if (!$hit) {
        $e = $em->createEntity('CHotel', ['name' => $name, 'hotelName' => $name, 'city' => $city, 'location' => $loc, 'distanceNote' => $dist]);
        $bak['createdHotels'][] = $e->getId();
        echo "hotel CREATED: $name\n";
    } else {
        $e = $hit[0];
        $bak['hotels'][] = ['id' => $e->getId(), 'name' => $e->get('name'), 'hotelName' => $e->get('hotelName'), 'location' => $e->get('location'), 'distanceNote' => $e->get('distanceNote')];
        echo "hotel updated: " . $e->get('name') . "  ->  $name\n";
        $e->set(['name' => $name, 'hotelName' => $name, 'location' => $loc, 'distanceNote' => $dist]);
        $em->saveEntity($e);
    }
    $hid = $e->getId();

    // existing selling per-person rows of this hotel touching the tariff window
    $old = $cardRepo->where(['hotelId' => $hid, 'kind' => 'Selling'])->find();
    foreach ($old as $c) {
        $f = $c->get('effectiveFrom'); $t = $c->get('effectiveTo') ?: '9999-12-31';
        if ($c->get('basis') === 'Room Basis' || $t < $first || $f > $last) { continue; }
        $bak['cards'][] = $c->getValueMap() ? json_decode(json_encode($c->getValueMap()), true) : ['id' => $c->getId()];
        echo "  old rate removed: $f - " . ($c->get('effectiveTo') ?: 'open') . "\n";
        $em->removeEntity($c);
    }
    foreach ($P as $i => $p) {
        [$s, $q, $qd, $tr, $d] = $rates[$i];
        $c = $em->createEntity('CRateCard', [
            'name' => $name . ' · RATE PP · ' . $p[0] . ' TO ' . $p[1],
            'hotelId' => $hid, 'hotelName' => $name, 'kind' => 'Selling', 'basis' => 'Per Person', 'currency' => 'SAR', 'customerType' => 'All',
            'effectiveFrom' => $p[0], 'effectiveTo' => $p[1],
            'sharingRate' => $s, 'quintRate' => $q, 'quadRate' => $qd, 'tripleRate' => $tr, 'doubleRate' => $d,
        ]);
        $bak['createdCards'][] = $c->getId();
    }
    echo "  5 periods loaded\n";
}
file_put_contents($bk, json_encode($bak));
echo "p52: done, backup $bk\n";
