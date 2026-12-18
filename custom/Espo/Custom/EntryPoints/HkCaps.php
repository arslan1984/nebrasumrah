<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\Metadata;
use Espo\Core\Utils\Util;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/** One-off: turns existing saved names/text of the C* entities into CAPITALS. ?entryPoint=hkCaps[&dry=1] (admin only) */
class HkCaps implements EntryPoint
{
    public function __construct(private EntityManager $em, private Metadata $metadata, private User $user) {}

    private const OK = '/^(name|.*Name|familyHead|passport.*|nationality|address.*|narration|remarks|description|notes|detail|contact.*|city|sector|route|package|transport.*|transporterType|roomNumbers|confirmationNumber|manualNo|specialInstructions|guestNames|hotelsSummary|bedsAssign|baggage|customizedName.*|customName.*)$/';
    private const NO = '/^(transportRows|accommodation|mutamers|transportType|transporterType|route|sector|package|transport.*Type|postingKey|searchKeys|offerId|rateId|.*Id|.*Email.*|.*Url|.*Link|id|status|.*Status|voucherNo|bookingNo)$/i';
    private const JSONKEYS = ['name', 'hotelName', 'confirmationNo', 'roomNumbers', 'passport', 'supplierName', 'remarks', 'notes', 'nationality', 'familyHead'];

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }
        $dry = $request->getQueryParam('dry') === '1';
        $pdo = $this->em->getPDO();
        $out = [];

        foreach (array_keys($this->metadata->get(['entityDefs']) ?? []) as $e) {
            if (!preg_match('/^C[A-Z]/', $e)) {
                continue;
            }
            $table = Util::toUnderScore($e);
            $cols = [];
            foreach ($pdo->query("SHOW COLUMNS FROM `$table`")->fetchAll(\PDO::FETCH_COLUMN) as $c) {
                $cols[$c] = true;
            }
            foreach (($this->metadata->get(['entityDefs', $e, 'fields']) ?? []) as $f => $d) {
                if (!in_array($d['type'] ?? '', ['varchar', 'text', 'personName'], true) || !empty($d['notStorable'])) {
                    continue;
                }
                if (!preg_match(self::OK, $f) || preg_match(self::NO, $f)) {
                    continue;
                }
                $col = Util::toUnderScore($f);
                if (!isset($cols[$col])) {
                    continue;
                }
                $where = "`$col` IS NOT NULL AND BINARY `$col` <> BINARY UPPER(`$col`)";
                $n = (int) $pdo->query("SELECT COUNT(*) FROM `$table` WHERE $where")->fetchColumn();
                if ($n && !$dry) {
                    $pdo->exec("UPDATE `$table` SET `$col` = UPPER(`$col`) WHERE $where");
                }
                if ($n) {
                    $out[] = "$e.$f: $n";
                }
            }
            // JSON text fields
            foreach (($this->metadata->get(['entityDefs', $e, 'fields']) ?? []) as $f => $d) {
                if (($d['type'] ?? '') !== 'text' || !in_array($f, ['accommodation', 'mutamers', 'transportRows', 'rows', 'items'], true)) {
                    continue;
                }
                $col = Util::toUnderScore($f);
                if (!isset($cols[$col])) {
                    continue;
                }
                $n = 0;
                foreach ($pdo->query("SELECT id, `$col` v FROM `$table` WHERE `$col` LIKE '[%'")->fetchAll(\PDO::FETCH_ASSOC) as $r) {
                    $a = json_decode($r['v'], true);
                    if (!is_array($a)) {
                        continue;
                    }
                    foreach ($a as &$row) {
                        if (!is_array($row)) {
                            continue;
                        }
                        foreach (self::JSONKEYS as $k) {
                            if (isset($row[$k]) && is_string($row[$k])) {
                                $row[$k] = mb_strtoupper($row[$k]);
                            }
                        }
                    }
                    unset($row);
                    $new = json_encode($a, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
                    if ($new !== $r['v']) {
                        $n++;
                        if (!$dry) {
                            $st = $pdo->prepare("UPDATE `$table` SET `$col` = ? WHERE id = ?");
                            $st->execute([$new, $r['id']]);
                        }
                    }
                }
                if ($n) {
                    $out[] = "$e.$f (json): $n";
                }
            }
        }

        $response->setHeader('Content-Type', 'text/plain; charset=utf-8');
        $response->writeBody(($dry ? "DRY RUN\n" : "DONE\n") . implode("\n", $out));
    }
}
