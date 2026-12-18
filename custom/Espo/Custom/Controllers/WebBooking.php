<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\InjectableFactory;

/**
 * Public route for the website booking form: POST api/v1/WebBooking/Submit (no login).
 * EspoCRM only allows GET for entry points, so the booking logic (EntryPoints/WebBooking.php) is called from here.
 */
class WebBooking
{
    public function __construct(private InjectableFactory $factory) {}

    public function postActionSubmit(Request $request, Response $response): array
    {
        $ep = $this->factory->create(\Espo\Custom\EntryPoints\WebBooking::class);
        $ep->quiet = true;
        $ep->run($request, $response);
        $out = $ep->captured[1] ?? ['ok' => false, 'message' => 'Something went wrong. Please try again.'];

        return $out;
    }
}
