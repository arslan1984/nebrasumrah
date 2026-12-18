<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Approval\Rules;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Marketing report: where the website leads and bookings come from.
 *   GET /Marketing/Summary?days=30
 * Only customer bookings from the website are counted (not agent applications).
 * Only the Super Admin and Sub Admin can open it.
 */
class Marketing
{
    public function __construct(private User $user, private EntityManager $em) {}

    public function getActionSummary(Request $request, Response $response): array
    {
        if (!$this->user->isAdmin() && !in_array(Rules::levelOf($this->user), ['Super Admin', 'Sub Admin'], true)) {
            throw new Forbidden();
        }

        $days = max(1, min(365, (int) ($request->getQueryParam('days') ?? 30)));
        $from = date('Y-m-d H:i:s', time() - $days * 86400);
        $rows = $this->em->getRDBRepository('Lead')
            ->select(['id', 'firstName', 'lastName', 'createdAt', 'status', 'cMktSource', 'cMktCampaign', 'cMktCity', 'cMktRef', 'cMktPackage', 'cMktStage', 'cMktValue'])
            ->where(['source' => 'Web Site', 'accountName*' => 'WEBSITE%', 'createdAt>=' => $from])
            ->order('createdAt', 'DESC')
            ->limit(0, 5000)
            ->find();

        $tot = ['leads' => 0, 'unfinished' => 0, 'booked' => 0, 'value' => 0.0];
        $g = ['source' => [], 'campaign' => [], 'city' => [], 'ref' => []];
        $day = [];
        $recent = [];

        foreach ($rows as $l) {
            $stage = (string) $l->get('cMktStage') === 'Unfinished' ? 'unfinished' : 'booked';
            $val = $stage === 'booked' ? (float) $l->get('cMktValue') : 0.0;
            $keys = [
                'source' => trim((string) $l->get('cMktSource')) ?: 'Before tracking',
                'campaign' => trim((string) $l->get('cMktCampaign')),
                'city' => trim((string) $l->get('cMktCity')),
                'ref' => trim((string) $l->get('cMktRef')),
            ];
            $tot['leads']++;
            $tot[$stage]++;
            $tot['value'] += $val;

            foreach ($keys as $k => $v) {
                if ($v === '') {
                    continue;
                }
                $g[$k][$v] ??= ['name' => $v, 'leads' => 0, 'unfinished' => 0, 'booked' => 0, 'value' => 0.0];
                $g[$k][$v]['leads']++;
                $g[$k][$v][$stage]++;
                $g[$k][$v]['value'] += $val;
            }

            $d = substr((string) $l->get('createdAt'), 0, 10);
            $day[$d] ??= ['day' => $d, 'leads' => 0, 'booked' => 0];
            $day[$d]['leads']++;
            if ($stage === 'booked') {
                $day[$d]['booked']++;
            }

            if (count($recent) < 25) {
                $recent[] = ['id' => $l->getId(), 'name' => trim($l->get('firstName') . ' ' . $l->get('lastName')), 'at' => (string) $l->get('createdAt'), 'source' => $keys['source'],
                    'campaign' => $keys['campaign'], 'package' => (string) $l->get('cMktPackage'), 'stage' => $stage, 'value' => $val];
            }
        }

        $sort = function (array $a): array {
            $a = array_values($a);
            usort($a, fn ($x, $y) => [$y['booked'], $y['leads']] <=> [$x['booked'], $x['leads']]);

            return $a;
        };
        ksort($day);

        return ['days' => $days, 'total' => $tot, 'source' => $sort($g['source']), 'campaign' => $sort($g['campaign']), 'city' => $sort($g['city']), 'ref' => $sort($g['ref']), 'daily' => array_values($day), 'recent' => $recent];
    }
}
