<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/** One-off admin tool: voucher number prefix HV -> TV in custom code and stored data. ?entryPoint=hkTv[&dry=1][&ctx=1] */
class HkTv implements EntryPoint
{
    public function __construct(private EntityManager $em, private User $user) {}

    private const RX = '/\bHV\b/';

    private static function conv(string $s): string
    {
        return preg_replace(self::RX, 'TV', $s);
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }
        $dry = $request->getQueryParam('dry') === '1';
        $ctx = $request->getQueryParam('ctx') === '1';
        $base = realpath(__DIR__ . '/../../../..');
        $out = [];

        $roots = [$base . '/custom/Espo/Custom', $base . '/client/custom/src', $base . '/client/custom/res', $base . '/custom/Espo/Modules', $base . '/client/custom/modules', $base . '/data/config.php'];
        foreach ($roots as $root) {
            $files = [];
            if (is_file($root)) {
                $files[] = $root;
            } elseif (is_dir($root)) {
                $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($root, \FilesystemIterator::SKIP_DOTS));
                foreach ($it as $f) {
                    $files[] = $f->getPathname();
                }
            }
            foreach ($files as $p) {
                if (!preg_match('/\.(php|js|json|tpl|css|html)$/i', $p) || stripos($p, 'BACKUP') !== false || stripos($p, 'HkTv') !== false || stripos($p, 'min.js') !== false) {
                    continue;
                }
                $c = file_get_contents($p);
                if ($c === false || !preg_match_all(self::RX, $c, $mm, PREG_OFFSET_CAPTURE)) {
                    continue;
                }
                $out[] = 'FILE ' . str_replace($base, '', $p) . ': ' . count($mm[0]);
                if ($ctx) {
                    foreach (array_slice($mm[0], 0, 4) as $m) {
                        $out[] = '    ...' . str_replace(["\n", "\r"], ' ', substr($c, max(0, $m[1] - 50), 110));
                    }
                }
                if (!$dry) {
                    file_put_contents($p, self::conv($c));
                }
            }
        }

        $pdo = $this->em->getPDO();
        $cols = $pdo->query("SELECT table_name t, column_name c FROM information_schema.columns WHERE table_schema = DATABASE() AND data_type IN ('varchar','text','mediumtext','longtext')")->fetchAll(\PDO::FETCH_ASSOC);
        foreach ($cols as $r) {
            $t = $r['t']; $c = $r['c'];
            if (in_array($t, ['audit_log_record', 'note', 'action_history_record', 'job', 'scheduled_job_log_record', 'email', 'import_error'], true)) {
                continue;
            }
            try {
                $n = (int) $pdo->query("SELECT COUNT(*) FROM `$t` WHERE `$c` LIKE BINARY '%HV-%'")->fetchColumn();
            } catch (\Throwable $e) {
                continue;
            }
            if (!$n) {
                continue;
            }
            $out[] = "DB $t.$c: $n";
            if ($ctx) {
                foreach ($pdo->query("SELECT SUBSTRING(`$c`, GREATEST(1, LOCATE('HV-', `$c`) - 40), 100) s FROM `$t` WHERE `$c` LIKE BINARY '%HV-%' LIMIT 2")->fetchAll(\PDO::FETCH_COLUMN) as $s) {
                    $out[] = '    ...' . str_replace(["\n", "\r"], ' ', $s);
                }
            }
            if (!$dry) {
                try {
                    $st = $pdo->query("SELECT id, `$c` v FROM `$t` WHERE `$c` LIKE BINARY '%HV-%'");
                    foreach ($st->fetchAll(\PDO::FETCH_ASSOC) as $row) {
                        $u = $pdo->prepare("UPDATE `$t` SET `$c` = ? WHERE id = ?");
                        $u->execute([self::conv($row['v']), $row['id']]);
                    }
                } catch (\Throwable $e) {
                    $out[] = "    FAILED $t.$c " . $e->getMessage();
                }
            }
        }

        $response->setHeader('Content-Type', 'text/plain; charset=utf-8');
        $response->writeBody(($dry ? "DRY RUN\n" : "DONE\n") . implode("\n", $out));
    }
}
