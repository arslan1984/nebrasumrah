<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Select\SearchParams;
use Espo\Core\Select\SelectBuilderFactory;
use Espo\ORM\EntityManager;

/**
 * MOFA Register export (CSV for Excel): ?entryPoint=mofaExport&where=<json>&move=inside|notEntered|exited|late|leaving&ids=<json>
 * Same rows and order as the register; the stay day and the movement are worked out for today (Saudi time).
 */
class MofaExport implements EntryPoint
{
    public function __construct(private EntityManager $em, private Acl $acl, private SelectBuilderFactory $sb) {}

    private static function d(?string $s): string
    {
        if (!$s || !preg_match('/^(\d{4})-(\d\d)-(\d\d)/', $s, $m)) {
            return '';
        }

        $n = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

        return (int) $m[3] . ' ' . $n[(int) $m[2] - 1] . ' ' . $m[1];
    }

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CMofaEntry', 'read')) {
            throw new Forbidden();
        }

        $where = json_decode((string) ($request->getQueryParam('where') ?? '[]'), true) ?: [];
        $ids = json_decode((string) ($request->getQueryParam('ids') ?? '[]'), true) ?: [];
        $move = (string) ($request->getQueryParam('move') ?? '');

        if ($ids) {
            $where[] = ['type' => 'in', 'attribute' => 'id', 'value' => array_values($ids)];
        }

        $q = $this->sb->create()->from('CMofaEntry')->withSearchParams(SearchParams::fromRaw(['where' => $where, 'orderBy' => 'entryDate', 'order' => 'desc']))->withStrictAccessControl()->build();
        $today = (new \DateTime('now', new \DateTimeZone('UTC')))->modify('+3 hours')->format('Y-m-d');
        $todayTs = strtotime($today . ' UTC');
        $rows = [];

        foreach ($this->em->getRDBRepository('CMofaEntry')->clone($q)->find() as $e) {
            $in = $e->get('currentlyInKingdom') === 'Yes' && $e->get('exitStatus') !== 'Yes';
            $pd = (int) $e->get('programDuration');
            $ed = $e->get('entryDate');
            $xd = $e->get('exitDate');
            $stay = $e->get('numberOfStayDays');

            if ($in) {
                if ($ed) {
                    $v = (int) round(($todayTs - strtotime($ed . ' UTC')) / 86400) + 1;
                } elseif ($stay !== null && $e->get('importedAt')) {
                    $imp = (new \DateTime($e->get('importedAt'), new \DateTimeZone('UTC')))->modify('+3 hours')->format('Y-m-d');
                    $v = (int) $stay + (int) round(($todayTs - strtotime($imp . ' UTC')) / 86400);
                } else {
                    $v = $stay ?? 1;
                }

                $stay = max(1, $v);
                $stay = $pd > 0 ? min($stay, $pd) : $stay;
            }

            $late = $in && (($xd && $xd < $today) || (!$xd && $ed && $pd > 0 && strtotime($ed . ' UTC +' . $pd . ' days') <= $todayTs));
            $state = $e->get('exitStatus') === 'Yes' ? 'Exited' : ($late ? 'Late exit' : ($in ? 'Inside Kingdom' : 'Not entered yet'));
            $last = $xd ?: (($ed && $pd > 0) ? date('Y-m-d', strtotime($ed . ' UTC +' . ($pd - 1) . ' days')) : null);
            $leaving = $in && $last && $last >= $today && $last <= date('Y-m-d', $todayTs + 3 * 86400);

            $ok = match ($move) {
                'inside' => $in, 'notEntered' => $state === 'Not entered yet', 'exited' => $state === 'Exited',
                'late' => $late, 'leaving' => $leaving, default => true,
            };

            if (!$ok) {
                continue;
            }

            $rows[] = [
                $e->get('agentName'), $e->get('subAgentName'), $e->get('groupNumber'), $e->get('groupName'), $e->get('name'),
                $e->get('passportNumber'), $e->get('age'), $e->get('gender'), $e->get('nationality'), self::d($e->get('passportExpiryDate')),
                $e->get('mofaNumber'), $e->get('visaNumber'), self::d($e->get('visaIssueDate')),
                self::d($ed), $e->get('arrivalFlightNumber'), $e->get('entryPort'), self::d($xd), $e->get('departureFlightNumber'), $e->get('exitPort'),
                $stay, $pd ?: '', $state, $e->get('mutamerStatus'), $e->get('exitStatus'), $e->get('visaExtension'), $e->get('periodOfStay'),
                $e->get('umrahPermitIssuance'), $e->get('additionalGardenPermitIssuance'), $e->get('individualUmrahB2c'),
            ];
        }

        $head = ['Agent', 'Sub Agent', 'Group Number', 'Group Name', 'Name', 'Passport', 'Age', 'Gender', 'Nationality', 'Passport Expiry', 'MOFA', 'Visa Number', 'Visa Issue Date',
            'Entry', 'Arrival Flight', 'Entry Port', 'Exit', 'Departure Flight', 'Exit Port', 'Number of Stay Days', 'Program Duration', 'Movement', 'Mutamer Status', 'Exit Status',
            'Visa Extension', 'Period of Stay', 'Umrah Permit', 'Additional Garden Permit', 'Individual Umrah B2C'];

        header('Content-Type: text/csv; charset=utf-8');
        header('Content-Disposition: attachment; filename="MOFA-Register-' . $today . '.csv"');
        header('Cache-Control: no-store');
        $o = fopen('php://output', 'w');
        fwrite($o, "\xEF\xBB\xBF");
        fputcsv($o, $head);

        foreach ($rows as $r) {
            fputcsv($o, array_map(fn($x) => $x === null ? '' : $x, $r));
        }

        fclose($o);
        exit;
    }
}
