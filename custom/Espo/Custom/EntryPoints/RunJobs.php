<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\InjectableFactory;
use Espo\Custom\Classes\HotelKurki\PortalImporter;
use Espo\Custom\Classes\Jobs\AutoCheckInBookings;
use Espo\Custom\Classes\Jobs\ReleaseHolds;
use Espo\Custom\Classes\Jobs\SyncRoomStatus;
use Espo\Entities\User;

/**
 * Runs the booking jobs (auto check-in / check-out, room status sync) from the CRM itself, so they work without the
 * server's scheduled task. Called every minute by the open CRM page; at most one run per 55 seconds.
 * ?entryPoint=hkRunJobs
 */
class RunJobs implements EntryPoint
{
    public function __construct(private InjectableFactory $factory, private User $user) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isActive() || !in_array($this->user->getType(), ['admin', 'regular', 'portal'], true)) {
            throw new Forbidden();
        }

        /* anyone logged in may trigger the release of expired holds (it only frees seats whose time has run out) */
        $released = $this->factory->create(ReleaseHolds::class)->run();

        if ($this->user->getType() === 'portal') {
            $response->setHeader('Content-Type', 'application/json');
            $response->writeBody(json_encode(['released' => $released, 'at' => time()]));

            return;
        }

        $file = dirname(__DIR__, 4) . '/data/hk-jobs.last';
        $last = is_file($file) ? (int) file_get_contents($file) : 0;
        $now = time();
        $ran = false;

        if ($now - $last >= 55) {
            file_put_contents($file, (string) $now);
            $this->factory->create(AutoCheckInBookings::class)->run();
            $this->factory->create(SyncRoomStatus::class)->run();
            $ran = true;
        }

        /* portal voucher import: every 5 minutes, from the same page timer (no Windows Task Scheduler needed) */
        $impFile = dirname(__DIR__, 4) . '/data/hk-import.last';
        $impLast = is_file($impFile) ? (int) file_get_contents($impFile) : 0;

        if ($this->user->getType() === 'admin' && $now - $impLast >= 300) {
            file_put_contents($impFile, (string) $now);

            try {
                $this->factory->create(PortalImporter::class)->run(false);
            } catch (\Throwable $e) {
                /* the importer records its own errors on the Data Center card */
            }
        }

        $response->setHeader('Content-Type', 'application/json');
        $response->writeBody(json_encode(['ran' => $ran, 'released' => $released, 'at' => $now]));
    }
}
