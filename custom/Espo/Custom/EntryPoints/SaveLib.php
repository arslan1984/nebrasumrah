<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\NotFound;

/** Retired one-time installer for the passport reader files. Intentionally does nothing. */
class SaveLib implements EntryPoint
{
    public function run(Request $request, Response $response): void
    {
        throw new NotFound();
    }
}
