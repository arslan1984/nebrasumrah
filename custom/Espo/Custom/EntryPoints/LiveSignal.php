<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\InjectableFactory;
use Espo\Custom\Classes\Jobs\ReleaseHolds;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Live refresh: the open CRM screens ask this one small question every few seconds ("did anything change?").
 * The answer is a short fingerprint per kind of record; a screen reloads only the part whose fingerprint moved.
 * It also lets expired holds release themselves (at most once every 30 seconds).
 * ?entryPoint=LiveSignal
 */
class LiveSignal implements EntryPoint
{
    /** scope => [counted by field => values]  and  [summed fields] */
    private const SCOPES = [
        'CPackageBooking' => ['status' => ['On Hold', 'Confirmed', 'Cancelled', 'Expired'], 'flowStatus' => ['Reserved', 'Awaiting Passenger Details', 'Pending Review', 'Final Draft', 'Awaiting Corrections', 'Confirmed for Travel', 'Expired', 'Cancelled'], 'sum' => ['seats']],
        'CGroupBooking' => ['status' => ['On Hold', 'Confirmed', 'Cancelled', 'Expired'], 'sum' => ['seats']],
        'CHotelVoucher' => ['status' => ['Draft', 'Pending', 'Approved', 'Cancelled']],
        'CPackage' => ['sum' => ['seatsBooked', 'seatsHeld']],
        'CPackageLot' => ['sum' => ['seatsOpened']],
        'CAirGroup' => ['sum' => ['seatsBooked', 'seatsHeld']],
        'CSeatLot' => ['sum' => ['seatsOpened']],
        'CPayment' => [],
        'CBooking' => ['status' => ['Pending', 'Confirmed', 'Checked In']],
        'CRoom' => [],
        'CAgentLedger' => [],
        'CTravelAgent' => [],
        'CTransportTrip' => [],
    ];

    public function __construct(private EntityManager $em, private User $user, private InjectableFactory $factory) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isActive() || !in_array($this->user->getType(), ['admin', 'regular', 'portal'], true)) {
            throw new Forbidden();
        }

        $this->release();

        $out = [];

        foreach (self::SCOPES as $scope => $spec) {
            try {
                $out[$scope] = $this->fingerprint($scope, $spec);
            } catch (\Throwable $x) {
                $out[$scope] = 'x';
            }
        }

        $response->setHeader('Content-Type', 'application/json');
        $response->setHeader('Cache-Control', 'no-store');
        $response->writeBody(json_encode(['at' => time(), 'sig' => $out]));
    }

    private function fingerprint(string $scope, array $spec): string
    {
        $repo = $this->em->getRDBRepository($scope);
        $parts = [(string) $repo->count()];
        $last = $repo->select(['modifiedAt'])->order('modifiedAt', 'DESC')->findOne();
        $parts[] = $last ? (string) $last->get('modifiedAt') : '';

        foreach (['status', 'flowStatus'] as $f) {
            foreach ($spec[$f] ?? [] as $v) {
                $parts[] = (string) $repo->where([$f => $v])->count();
            }
        }

        if (!empty($spec['sum'])) {
            $sum = array_fill_keys($spec['sum'], 0);

            foreach ($repo->select($spec['sum'])->find() as $e) {
                foreach ($spec['sum'] as $f) {
                    $sum[$f] += (int) $e->get($f);
                }
            }

            $parts[] = implode(',', $sum);
        }

        return substr(md5(implode('|', $parts)), 0, 12);
    }

    /** expired holds give their seats back by themselves, at most once every 30 seconds */
    private function release(): void
    {
        try {
            $file = dirname(__DIR__, 4) . '/data/hk-release.last';
            $last = is_file($file) ? (int) file_get_contents($file) : 0;

            if (time() - $last >= 30) {
                file_put_contents($file, (string) time());
                $this->factory->create(ReleaseHolds::class)->run();
                $this->factory->create(\Espo\Custom\Classes\HotelKurki\HoldReminders::class)->run();
            }
        } catch (\Throwable $x) {
        }
    }
}
