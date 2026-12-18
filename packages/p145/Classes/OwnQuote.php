<?php

namespace Espo\Custom\Classes\HotelKurki\Umrah;

use Espo\Core\Exceptions\BadRequest;
use Espo\ORM\EntityManager;

/**
 * HKOWN145: what each part of an Umrah package costs according to the price lists (hotel rate cards by night,
 * visa and visa + transport, ziarat). The ticket is what is left of the package price after these parts.
 * Used by the booking hook and by the Book Seats screen, so both always show the same figures.
 */
class OwnQuote
{
    /** PKR for 1 SAR, used to turn the SAR price lists into PKR. */
    public const RATE = 75;

    private static function norm(string $n): string
    {
        $n = strtoupper(trim($n));
        $n = preg_replace('/\s*\/\s*SIMILAR\s*$/', '', $n);

        return trim(preg_replace('/\s+/', ' ', (string) $n));
    }

    private static function svc(EntityManager $em, string $like): float
    {
        $r = $em->getRDBRepository('CServiceRate')->where(['name*' => $like])->findOne();

        return $r ? (float) $r->get('sellRate') : 0.0;
    }

    /** SAR parts of one passenger from the price lists: hotels (per night, by date and room), visa + bus transport, ziarat, and the visa-only rate for the stay. */
    public static function parts(EntityManager $em, $pkg, string $type, string $room, int $no): array
    {
        $w = 'Passenger ' . $no . ': ';

        if ($type === 'Infant') {
            $v = self::svc($em, 'INFANT VISA');

            if ($v <= 0) {
                throw new BadRequest($w . 'the infant visa rate is missing in the price list.');
            }

            return ['hotels' => 0.0, 'visaTr' => $v, 'ziarat' => 0.0, 'visaOnly' => $v];
        }

        $mk = (int) $pkg->get('makkahNights');
        $md = (int) $pkg->get('madinahNights');
        $legs = json_decode((string) $pkg->get('outbound'), true);
        $leg = is_array($legs) && $legs ? $legs[0] : [];
        $start = substr((string) ($leg['arrDate'] ?? '') ?: (string) $pkg->get('departureDate'), 0, 10);

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $start)) {
            throw new BadRequest($w . 'the package has no arrival date, so the hotel rates cannot be worked out.');
        }

        $cards = [];

        foreach ($em->getRDBRepository('CRateCard')->where(['kind' => 'Selling', 'basis' => 'Per Person'])->find() as $c) {
            if ($c->get('customerId') || $c->get('packageName')) {
                continue;
            }

            $cards[self::norm((string) $c->get('hotelName'))][] = $c;
        }

        $col = ['Sharing' => 'sharingRate', 'Double' => 'doubleRate', 'Triple' => 'tripleRate', 'Quad' => 'quadRate'][$room] ?? 'quadRate';
        $hotels = 0.0;
        $day = $start;

        foreach ([[(string) $pkg->get('makkahHotel'), $mk], [(string) $pkg->get('madinahHotel'), $md]] as [$name, $nights]) {
            for ($n = 0; $n < $nights; $n++, $day = date('Y-m-d', strtotime($day . ' +1 day'))) {
                $rate = 0.0;

                foreach ($cards[self::norm($name)] ?? [] as $c) {
                    if ((string) $c->get('effectiveFrom') <= $day && $day <= (string) $c->get('effectiveTo')) {
                        $rate = (float) $c->get($col);
                        break;
                    }
                }

                if ($rate <= 0) {
                    throw new BadRequest($w . 'no ' . strtolower($room) . ' room rate in the price list for ' . trim($name) . ' on ' . $day . '.');
                }

                $hotels += $rate;
            }
        }

        $total = $mk + $md;
        $tier = $total <= 10 ? 'VISA ONLY 1-10 NIGHTS' : ($total <= 15 ? 'VISA ONLY 11-15 NIGHTS' : ($total <= 20 ? 'VISA ONLY 16-20 NIGHTS' : ($total <= 28 ? 'VISA ONLY 21-28 NIGHTS' : 'LONG STAY VISA (OVER 28 NIGHTS)')));
        $visaOnly = self::svc($em, $tier);
        $visaTr = self::svc($em, 'BY BUS (1-49 PAX)');
        $zi = self::svc($em, 'MAKKAH ZIARAT') + self::svc($em, 'MADINAH ZIARAT');

        if ($visaOnly <= 0 || $visaTr <= 0) {
            throw new BadRequest($w . 'the visa or visa + transport rate for ' . $total . ' nights is missing in the price list.');
        }

        return ['hotels' => $hotels, 'visaTr' => $visaTr, 'ziarat' => $zi, 'visaOnly' => $visaOnly];
    }
}
