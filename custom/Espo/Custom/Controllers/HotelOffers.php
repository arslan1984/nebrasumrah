<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\InjectableFactory;
use Espo\Custom\Classes\HotelKurki\Approval\Rules;
use Espo\Custom\Classes\HotelKurki\Umrah\CustomRates;
use Espo\Custom\Classes\HotelKurki\Umrah\HotelOffers as Offers;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * CRM page "Hotel Offers": a discount per hotel for the website.
 *   GET  /HotelOffers/Data
 *   POST /HotelOffers/Save   {name, banner, hotels: {hotelId: {pct, from, to, on}}}
 * Only the Super Admin and Sub Admin can open it.
 */
class HotelOffers
{
    public function __construct(private User $user, private EntityManager $em, private InjectableFactory $factory) {}

    private function guard(): void
    {
        if (!$this->user->isAdmin() && !in_array(Rules::levelOf($this->user), ['Super Admin', 'Sub Admin'], true)) {
            throw new Forbidden();
        }
    }

    public function getActionData(Request $request, Response $response): array
    {
        $this->guard();
        $o = Offers::all();

        return ['name' => $o['name'], 'banner' => $o['banner'], 'hotels' => (new CustomRates($this->em, $this->factory))->offerRows($o['hotels'])];
    }

    public function postActionSave(Request $request, Response $response): array
    {
        $this->guard();
        Offers::save(json_decode(json_encode((array) $request->getParsedBody()), true) ?: []);

        return ['ok' => true];
    }
}
