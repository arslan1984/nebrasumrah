<?php
/* HKFIXUR256: reservations (UR) that the old AutoPay rule saved as Confirmed go back to On Hold (nothing paid yet), so the agent can finish them. mode: apply | undo */
chdir('/var/www/espocrm');
require_once 'bootstrap.php';
$mode = $argv[1] ?? 'apply'; $file = $argv[2];
$app = new \Espo\Core\Application();
$app->setupSystemUser();
$em = $app->getContainer()->getByClass(\Espo\ORM\EntityManager::class);
$keys = ['status', 'flowStatus', 'paymentMethod', 'confirmedAt', 'holdExpiry'];
if ($mode === 'apply') {
    $saved = [];
    foreach ($em->getRDBRepository('CPackageBooking')->where(['stage' => 'UR', 'status' => 'Confirmed'])->find() as $b) {
        if ((float) $b->get('paidAmount') > 0) { echo "SKIP (money paid): " . $b->get('name') . "\n"; continue; }
        $old = []; foreach ($keys as $k) { $old[$k] = $b->get($k); }
        $saved[$b->getId()] = $old;
        $b->set(['status' => 'On Hold', 'flowStatus' => 'Reserved', 'paymentMethod' => null, 'confirmedAt' => null, 'holdExpiry' => gmdate('Y-m-d H:i:s', time() + 86400)]);
        $em->saveEntity($b, ['hkSystem' => true]);
        echo "RESET to On Hold: " . $b->get('name') . "\n";
    }
    file_put_contents($file, json_encode($saved));
    echo count($saved) . " reservation(s) reset.\n";
} else {
    $saved = json_decode(file_get_contents($file), true) ?: [];
    foreach ($saved as $id => $old) {
        $b = $em->getEntityById('CPackageBooking', $id);
        if ($b) { $b->set($old); $em->saveEntity($b, ['hkSystem' => true]); echo "RESTORED: " . $b->get('name') . "\n"; }
    }
}
