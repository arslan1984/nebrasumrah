<?php
/* P33: undo the mistaken "Approve as Agent" on a website customer. Soft-deletes only; a JSON copy of every row is kept first. */
$bak = $argv[1]; $name = $argv[2];
$c = [];
foreach (['config', 'config-internal'] as $f) { $p = "/var/www/espocrm/data/$f.php"; if (is_file($p)) { $c = array_replace_recursive($c, include $p); } }
$d = $c['database'];
$p = new PDO('mysql:host=' . $d['host'] . (!empty($d['port']) ? ';port=' . $d['port'] : '') . ';dbname=' . $d['dbname'] . ';charset=utf8mb4', $d['user'], $d['password'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$q = $p->prepare('SELECT id FROM account WHERE name = ? AND deleted = 0'); $q->execute([$name]);
$acc = $q->fetchAll(PDO::FETCH_COLUMN);
if (count($acc) !== 1) { echo "account '$name': found " . count($acc) . " - nothing changed\n"; exit(0); }
$a = $acc[0]; $save = [];
$agents = $p->prepare('SELECT * FROM c_travel_agent WHERE account_id = ? AND deleted = 0'); $agents->execute([$a]); $save['c_travel_agent'] = $agents->fetchAll(PDO::FETCH_ASSOC);
$users = $p->prepare('SELECT u.* FROM user u WHERE u.deleted = 0 AND u.type = "portal" AND (u.id IN (SELECT user_id FROM account_portal_user WHERE account_id = ? AND deleted = 0) OR u.id IN (SELECT user_id FROM account_portal_user WHERE 0))'); 
try { $users->execute([$a]); $save['user'] = $users->fetchAll(PDO::FETCH_ASSOC); } catch (Exception $e) { $save['user'] = []; echo "link table not found: " . $e->getMessage() . "\n"; }
$ac = $p->prepare('SELECT * FROM account WHERE id = ?'); $ac->execute([$a]); $save['account'] = $ac->fetchAll(PDO::FETCH_ASSOC);
$ld = $p->prepare('SELECT id, status, created_account_id, converted_at FROM lead WHERE created_account_id = ? AND deleted = 0'); $ld->execute([$a]); $save['lead'] = $ld->fetchAll(PDO::FETCH_ASSOC);
file_put_contents($bak, json_encode($save, JSON_PRETTY_PRINT));
foreach ($save['user'] as $u) {
    $p->prepare('UPDATE user SET deleted = 1, is_active = 0 WHERE id = ?')->execute([$u['id']]);
    $p->prepare('UPDATE auth_token SET is_active = 0 WHERE user_id = ?')->execute([$u['id']]);
    echo "login removed: " . $u['user_name'] . "\n";
}
foreach ($save['c_travel_agent'] as $r) { $p->prepare('UPDATE c_travel_agent SET deleted = 1 WHERE id = ?')->execute([$r['id']]); echo "agent record removed: " . $r['name'] . "\n"; }
foreach ($save['lead'] as $l) { $p->prepare("UPDATE lead SET status = 'Assigned', created_account_id = NULL, converted_at = NULL WHERE id = ?")->execute([$l['id']]); echo "lead reopened: " . $l['id'] . "\n"; }
$p->prepare('UPDATE account SET deleted = 1 WHERE id = ?')->execute([$a]); echo "account removed: $name\n";
