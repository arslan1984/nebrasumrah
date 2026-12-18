<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Hotel rate sheets (CRateCard) laid out like the portal grids: one row per hotel, period (effective date to cease
 * date), customer type and currency, with a column per room type (Sharing, Double, Triple, Quad, Quint, Six, Separate).
 *
 *   kind   Selling = what the agent pays (Hotel Rates)      Cost = what the hotel gets (Hotel Cost)
 *   basis  Per Person = rate per person per night (PP)       Room Basis = rate per room per night (RB)
 *
 * The voucher hotel line stores a rate per ROOM per night, so a Per Person rate is multiplied by the beds of the room
 * type (Double x2, Triple x3 ...). When a stay crosses two periods every night uses the rate of its own date.
 */
class RateBook
{
    /** room type text -> [rate column, beds] */
    public static function column(string $roomType): ?array
    {
        $t = mb_strtolower($roomType);

        return match (true) {
            str_contains($t, 'six') => ['sixRate', 6],
            str_contains($t, 'quint') => ['quintRate', 5],
            str_contains($t, 'quad') => ['quadRate', 4],
            str_contains($t, 'triple') => ['tripleRate', 3],
            str_contains($t, 'double') => ['doubleRate', 2],
            str_contains($t, 'sharing'), str_contains($t, 'single') => ['sharingRate', 1],
            str_contains($t, 'separate'), str_contains($t, 'family'), str_contains($t, 'suite') => ['separateRate', 1],
            default => null,
        };
    }

    /** @var array<string,array<int,Entity>> */
    private array $cache = [];

    public function __construct(private EntityManager $entityManager) {}

    public function hotelIdByName(?string $hotelId, ?string $name): ?string
    {
        if ($hotelId) {
            return $hotelId;
        }

        if (trim((string) $name) === '') {
            return null;
        }

        $h = $this->entityManager->getRDBRepository('CHotel')->where(['name' => trim((string) $name)])->findOne();

        if ($h) {
            return $h->getId();
        }

        /* HKP21: the voucher may say "MASARAT GOLDEN / SIMILAR 600 M" while the hotel is "MASARAT GOLDEN" */
        $key = function (string $n): string {
            $n = strtoupper($n);
            $n = preg_replace('/\b\d+\s*M\b/', ' ', $n);
            $n = preg_replace('/[^A-Z0-9\/]+/', ' ', $n);

            return trim(preg_replace('/\s*\/\s*SIMILAR\b.*$/', '', trim($n)));
        };
        $first = fn(string $n): string => trim(explode('/', $key($n))[0]);
        $want = $key((string) $name);
        $wantFirst = $first((string) $name);
        $loose = null;

        foreach ($this->entityManager->getRDBRepository('CHotel')->find() as $c) {
            $cn = (string) $c->get('name');

            if ($key($cn) === $want) {
                return $c->getId();
            }

            if ($loose === null && $wantFirst !== '' && $first($cn) === $wantFirst) {
                $loose = $c->getId();
            }
        }

        return $loose;
    }

    /** @return array<int,Entity> */
    private function cards(string $hotelId, string $kind): array
    {
        $key = $hotelId . '|' . $kind;

        if (!isset($this->cache[$key])) {
            $this->cache[$key] = iterator_to_array($this->entityManager->getRDBRepository('CRateCard')->where(['hotelId' => $hotelId, 'kind' => $kind])->find(), false);
        }

        return $this->cache[$key];
    }

    /**
     * The best row for one night, with the per-room rate it gives.
     *
     * @param array{agentId:?string, customerType:string, package:string, meal:string} $ctx
     * @return array{card:Entity, rate:float, currency:string}|null
     */
    public function night(string $hotelId, string $kind, string $date, string $roomType, array $ctx): ?array
    {
        $col = self::column($roomType);

        if (!$col) {
            return null;
        }

        $best = null;
        $bestScore = -1;

        foreach ($this->cards($hotelId, $kind) as $c) {
            if ((string) $c->get('effectiveFrom') > $date || ((string) $c->get('effectiveTo') !== '' && (string) $c->get('effectiveTo') < $date)) {
                continue;
            }

            /* HKT58: a revised row is only valid for vouchers created from its start moment, and the old row only until it was locked */
            $asOf = (string) ($ctx['asOf'] ?? gmdate('Y-m-d H:i:s'));
            $actF = (string) $c->get('activeFrom');
            $lckA = (string) $c->get('lockedAt');

            if (($actF !== '' && $actF > $asOf) || ($lckA !== '' && $lckA < $asOf)) {
                continue;
            }

            $cust = (string) $c->get('customerId');

            if ($cust !== '' && $cust !== (string) $ctx['agentId']) {
                continue;
            }

            $ct = (string) ($c->get('customerType') ?: 'All');

            if ($ct !== 'All' && $ct !== $ctx['customerType']) {
                continue;
            }

            $pk = (string) $c->get('packageName');

            /* the Visa + Transport + Accommodation package uses the Accommodation + Transport hotel rates */
            if ($pk !== '' && $pk !== $ctx['package'] && !($ctx['package'] === 'Visa + Transport + Accommodation' && $pk === 'Accommodation + Transport')) {
                continue;
            }

            $meal = (string) $c->get('meal');

            if ($meal !== '' && $meal !== $ctx['meal']) {
                continue;
            }

            $perBed = (float) $c->get($col[0]);

            if ($perBed <= 0) {
                continue; // this room type is not offered in this row
            }

            $score = ($cust !== '' ? 8 : 0) + ($ct !== 'All' ? 4 : 0) + ($pk !== '' ? 2 : 0) + ($meal !== '' ? 1 : 0);

            if ($score > $bestScore || ($score === $bestScore && $best && (string) $c->get('effectiveFrom') > (string) $best['card']->get('effectiveFrom'))) {
                $bestScore = $score;
                $best = ['card' => $c, 'rate' => $c->get('basis') === 'Room Basis' ? $perBed : $perBed * $col[1], 'currency' => (string) ($c->get('currency') ?: 'SAR')];
            }
        }

        return $best;
    }

    /**
     * Rates of every night of a stay.
     *
     * @return array<int,array{card:Entity, rate:float, currency:string}>|null null when any night has no rate
     */
    public function stay(string $hotelId, string $kind, string $checkIn, string $checkOut, string $roomType, array $ctx): ?array
    {
        $out = [];

        for ($d = new \DateTime($checkIn), $end = new \DateTime($checkOut); $d < $end; $d->modify('+1 day')) {
            $n = $this->night($hotelId, $kind, $d->format('Y-m-d'), $roomType, $ctx);

            if (!$n) {
                return null;
            }

            $out[] = $n;
        }

        return $out ?: null;
    }
}
