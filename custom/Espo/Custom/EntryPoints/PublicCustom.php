<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\InjectableFactory;
use Espo\Custom\Classes\HotelKurki\Umrah\CustomRates;
use Espo\ORM\EntityManager;

/**
 * Feeds the website's "Create custom package":
 *   (no parameters)          open flights (Manage Groups) and hotels with a Rate Card rate
 *   ?cards=1&gid&s&room per-person stay price of every hotel, for the hotel cards
 *   ?quote=1&gid&s&room&tr (s = MK:hotelId:6,MD:hotelId:8,MK:hotelId:6)   the live price of one traveller (visa, hotels, flight, optional transport)
 */
class PublicCustom implements EntryPoint
{
    public static bool $authRequired = false;
    public static bool $notStrictAuth = true;

    public function __construct(private InjectableFactory $factory, private EntityManager $em) {}

    public function run(Request $request, Response $response): void
    {
        $g = fn (string $k) => (string) ($request->getQueryParam($k) ?? '');
        $age = 0;

        try {
            $cr = new CustomRates($this->em, $this->factory);

            if ($g('promo') !== '') {
                $out = \Espo\Custom\Classes\HotelKurki\Umrah\PromoCodes::check($g('promo'), (float) $g('amt'), (int) $g('n'));
                unset($out['label']);
            } elseif ($g('offers') !== '') {
                $out = $cr->offerFeed();
                $age = 30;
            } elseif ($g('quote') !== '') {
                $out = $cr->quoteForSite(['gid' => $g('gid'), 'segs' => $g('s'), 'room' => $g('room'), 'tr' => $g('tr'), 'tx' => $g('tx'), 'a' => $g('a') ?: 1, 'c' => $g('c'), 'i' => $g('i'), 'gender' => 'M']);
            } elseif ($g('cards') !== '') {
                $out = $cr->cards($g('gid'), $g('s'), $g('room'));
                $age = 60;
            } else {
                $out = $cr->catalog();
                $age = 60;
            }
        } catch (\Throwable $e) {
            $out = ['groups' => [], 'mk' => [], 'md' => [], 'ok' => false, 'message' => 'Prices are not available right now. Please try again.'];
        }

        $response->setHeader('Content-Type', 'application/json');
        $response->setHeader('Cache-Control', $age ? 'public, max-age=' . $age : 'no-store');
        $response->writeBody(json_encode($out));
    }
}
