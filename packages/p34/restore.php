<?php
/* undo of cleanup.php: brings the removed website agent back exactly as it was */
$save = json_decode(file_get_contents($argv[1]), true);
$c = [];
foreach (['config', 'config-internal'] as $f) { $p = "/var/www/espocrm/data/$f.php"; if (is_file($p)) { $c = array_replace_recursive($c, include $p); } }
$d = $c['database'];
$p = new PDO('mysql:host=' . $d['host'] . (!empty($d['port']) ? ';port=' . $d['port'] : '') . ';dbname=' . $d['dbname'] . ';charset=utf8mb4', $d['user'], $d['password'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
foreach ($save['account'] as $r) { $p->prepare('UPDATE account SET deleted = 0 WHERE id = ?')->execute([$r['id']]); }
foreach ($save['c_travel_agent'] as $r) { $p->prepare('UPDATE c_travel_agent SET deleted = 0 WHERE id = ?')->execute([$r['id']]); }
foreach ($save['user'] as $r) { $p->prepare('UPDATE user SET deleted = 0, is_active = ? WHERE id = ?')->execute([$r['is_active'], $r['id']]); }
foreach ($save['lead'] as $r) { $p->prepare('UPDATE lead SET status = ?, created_account_id = ?, converted_at = ? WHERE id = ?')->execute([$r['status'], $r['created_account_id'], $r['converted_at'], $r['id']]); }
echo "restored\n";
