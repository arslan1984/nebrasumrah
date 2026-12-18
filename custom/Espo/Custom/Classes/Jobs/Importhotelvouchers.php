<?php

namespace Espo\Custom\Classes\Jobs;

use Espo\Core\Job\JobDataLess;
use Espo\Custom\Classes\HotelKurki\PortalImporter;

/** Scheduled job: imports new vouchers from the portal into Hotel Kurki. */
class ImportHotelVouchers implements JobDataLess
{
    public function __construct(private PortalImporter $importer) {}

    public function run(): void
    {
        $this->importer->run(false);
    }
}