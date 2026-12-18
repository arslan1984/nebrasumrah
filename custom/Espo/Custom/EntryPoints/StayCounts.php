<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\ReportPage as P;
use Espo\ORM\EntityManager;

/** Dashboard alert: how many Makkah / Madinah check-ins and check-outs are due today and tomorrow (approved vouchers). ?entryPoint=stayCounts */
class StayCounts implements EntryPoint
{
    public function __construct(private EntityManager $entityManager, private Acl $acl) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('StayReport') || !$this->acl->checkScope('CHotelVoucher', 'read')) {
            throw new Forbidden();
        }

        $today = P::today();
        $tomorrow = date('Y-m-d', strtotime($today . ' +1 day'));
        $out = [];

        foreach (['Makkah', 'Madinah'] as $c) {
            foreach (['checkIn', 'checkOut'] as $k) {
                $out[$c][$k] = ['today' => 0, 'tomorrow' => 0, 'paxToday' => 0, 'paxTomorrow' => 0];
            }
        }

        foreach ($this->entityManager->getRDBRepository('CHotelVoucher')->select(['id', 'accommodation', 'pax'])->where(['status' => 'Approved'])->find() as $v) {
            $stays = json_decode((string) $v->get('accommodation'), true);

            foreach (is_array($stays) ? $stays : [] as $s) {
                $c = (string) ($s['city'] ?? '');

                if (!isset($out[$c])) {
                    continue;
                }

                foreach (['checkIn', 'checkOut'] as $k) {
                    $d = (string) ($s[$k] ?? '');

                    if ($d === $today) {
                        $out[$c][$k]['today']++;
                        $out[$c][$k]['paxToday'] += (int) $v->get('pax');
                    } elseif ($d === $tomorrow) {
                        $out[$c][$k]['tomorrow']++;
                        $out[$c][$k]['paxTomorrow'] += (int) $v->get('pax');
                    }
                }
            }
        }

        $out['dates'] = ['today' => $today, 'tomorrow' => $tomorrow];
        $response->setHeader('Content-Type', 'application/json');
        $response->setHeader('Cache-Control', 'no-store');
        $response->writeBody(json_encode($out));
    }
}
