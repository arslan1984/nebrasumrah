<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\EntityManager;

/**
 * Backups of everything: the whole database (every table, streamed in pieces so any size works),
 * the uploaded files, the custom code and the settings.
 *
 * Saved in  data/backups/<date_time>/  :  database.sql.gz, files.zip (uploads), code.zip (custom code + settings), info.json
 * Kept: every backup of the last 30 days, then the first backup of each month for ever.
 */
class Backup
{
    private const KEEP_DAYS = 30;

    public function __construct(private EntityManager $entityManager) {}

    public static function root(): string
    {
        return dirname(__DIR__, 5) . '/';
    }

    public static function dir(): string
    {
        $d = self::root() . 'data/backups/';

        if (!is_dir($d)) {
            @mkdir($d, 0775, true);
        }

        @file_put_contents($d . '.htaccess', "Require all denied\nDeny from all\n");
        @file_put_contents($d . 'index.html', '');

        return $d;
    }

    private static function now(): \DateTime
    {
        return new \DateTime('now', new \DateTimeZone('Asia/Karachi'));
    }

    /** @return list<array<string,mixed>> newest first */
    public static function list(): array
    {
        $out = [];

        foreach (glob(self::dir() . '*', GLOB_ONLYDIR) ?: [] as $d) {
            $info = @json_decode((string) @file_get_contents($d . '/info.json'), true) ?: [];
            $files = [];
            $size = 0;

            foreach (glob($d . '/*') ?: [] as $f) {
                if (is_file($f) && basename($f) !== 'info.json') {
                    $files[basename($f)] = filesize($f);
                    $size += filesize($f);
                }
            }

            $out[] = ['name' => basename($d), 'files' => $files, 'size' => $size, 'info' => $info, 'complete' => !empty($info['done'])];
        }

        usort($out, fn($a, $b) => strcmp($b['name'], $a['name']));

        return $out;
    }

    public static function lastCompleteAge(): ?int
    {
        foreach (self::list() as $b) {
            if ($b['complete']) {
                $t = \DateTime::createFromFormat('Y-m-d_Hi', $b['name'], new \DateTimeZone('Asia/Karachi'));

                return $t ? time() - $t->getTimestamp() : null;
            }
        }

        return null;
    }

    /** @return array<string,mixed> */
    public function run(string $reason = 'manual'): array
    {
        @set_time_limit(0);
        @ignore_user_abort(true);

        $lockFile = self::dir() . '.lock';
        $lock = @fopen($lockFile, 'c');

        if (!$lock || !flock($lock, LOCK_EX | LOCK_NB)) {
            return ['ok' => false, 'message' => 'A backup is already running.'];
        }

        $started = microtime(true);
        $name = self::now()->format('Y-m-d_Hi');
        $dir = self::dir() . $name . '/';
        $notes = [];

        try {
            if (!is_dir($dir) && !@mkdir($dir, 0775, true)) {
                return ['ok' => false, 'message' => 'Could not create the backup folder.'];
            }

            $tables = $this->dumpDatabase($dir . 'database.sql.gz');
            $notes[] = 'database: ' . $tables . ' tables';

            $notes[] = 'files: ' . $this->zipFolders($dir . 'files.zip', [self::root() . 'data/upload']);
            $notes[] = 'code: ' . $this->zipFolders($dir . 'code.zip', [self::root() . 'custom', self::root() . 'client/custom'], [self::root() . 'data/config.php', self::root() . 'data/config-internal.php']);

            file_put_contents($dir . 'info.json', json_encode([
                'done' => true, 'reason' => $reason, 'created' => self::now()->format('c'),
                'seconds' => round(microtime(true) - $started, 1), 'notes' => $notes,
            ], JSON_PRETTY_PRINT));

            $this->prune();

            return ['ok' => true, 'name' => $name, 'notes' => $notes];
        } catch (\Throwable $e) {
            @file_put_contents($dir . 'info.json', json_encode(['done' => false, 'error' => $e->getMessage()]));

            return ['ok' => false, 'message' => $e->getMessage()];
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    private function dumpDatabase(string $file): int
    {
        $pdo = $this->entityManager->getPDO();
        $gz = gzopen($file, 'wb6');

        if (!$gz) {
            throw new \RuntimeException('Could not write the database backup.');
        }

        gzwrite($gz, "-- Hotel Kurki backup " . self::now()->format('c') . "\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\nSET UNIQUE_CHECKS=0;\n\n");

        $tables = [];

        foreach ($pdo->query('SHOW FULL TABLES') as $row) {
            if (($row[1] ?? 'BASE TABLE') === 'BASE TABLE') {
                $tables[] = $row[0];
            }
        }

        foreach ($tables as $t) {
            $q = '`' . str_replace('`', '``', $t) . '`';
            $create = $pdo->query('SHOW CREATE TABLE ' . $q)->fetch(\PDO::FETCH_NUM);

            gzwrite($gz, "DROP TABLE IF EXISTS $q;\n" . $create[1] . ";\n\n");

            $offset = 0;
            $step = 500;

            while (true) {
                $stmt = $pdo->query("SELECT * FROM $q LIMIT $step OFFSET $offset");
                $rows = $stmt->fetchAll(\PDO::FETCH_NUM);

                if (!$rows) {
                    break;
                }

                $values = [];

                foreach ($rows as $r) {
                    $values[] = '(' . implode(',', array_map(fn($v) => $v === null ? 'NULL' : $pdo->quote((string) $v), $r)) . ')';
                }

                gzwrite($gz, "INSERT INTO $q VALUES\n" . implode(",\n", $values) . ";\n");

                if (count($rows) < $step) {
                    break;
                }

                $offset += $step;
            }

            gzwrite($gz, "\n");
        }

        gzwrite($gz, "SET FOREIGN_KEY_CHECKS=1;\nSET UNIQUE_CHECKS=1;\n");
        gzclose($gz);

        return count($tables);
    }

    /** @param list<string> $folders @param list<string> $extraFiles */
    private function zipFolders(string $zipFile, array $folders, array $extraFiles = []): string
    {
        if (!class_exists(\ZipArchive::class)) {
            return 'skipped (zip extension missing)';
        }

        $zip = new \ZipArchive();

        if ($zip->open($zipFile, \ZipArchive::CREATE | \ZipArchive::OVERWRITE) !== true) {
            return 'could not create zip';
        }

        $count = 0;
        $root = rtrim(str_replace('\\', '/', self::root()), '/') . '/';

        foreach ($folders as $folder) {
            if (!is_dir($folder)) {
                continue;
            }

            $it = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($folder, \FilesystemIterator::SKIP_DOTS));

            foreach ($it as $f) {
                if ($f->isFile()) {
                    $path = str_replace('\\', '/', $f->getPathname());

                    if (strpos($path, '/data/backups/') !== false) {
                        continue;
                    }

                    $zip->addFile($path, ltrim(substr($path, strlen($root)), '/'));
                    $count++;
                }
            }
        }

        foreach ($extraFiles as $f) {
            if (is_file($f)) {
                $zip->addFile($f, ltrim(substr(str_replace('\\', '/', $f), strlen($root)), '/'));
                $count++;
            }
        }

        $zip->close();

        return $count . ' files';
    }

    /** every backup of the last KEEP_DAYS days stays; older ones: only the first of each month */
    private function prune(): void
    {
        $limit = self::now()->modify('-' . self::KEEP_DAYS . ' days')->format('Y-m-d');
        $seenMonth = [];

        $all = self::list();
        usort($all, fn($a, $b) => strcmp($a['name'], $b['name']));

        foreach ($all as $b) {
            $day = substr($b['name'], 0, 10);
            $month = substr($b['name'], 0, 7);

            if ($day >= $limit) {
                continue;
            }

            if (!isset($seenMonth[$month]) && $b['complete']) {
                $seenMonth[$month] = true;

                continue;
            }

            $this->removeDir(self::dir() . $b['name']);
        }
    }

    private function removeDir(string $d): void
    {
        foreach (glob($d . '/*') ?: [] as $f) {
            @unlink($f);
        }

        @rmdir($d);
    }
}
