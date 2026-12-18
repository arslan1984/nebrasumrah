<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Visa prices from the service price list (CServiceRate, charge type Visa, with a "Visa kind"):
 *  - Visa Only: the row whose night range holds the voucher's total hotel nights (adult / child), plus the infant row for infants;
 *  - Visa + Transport: used only when the voucher's Package is "Visa + Transport + Accommodation" and a transport line matches the
 *    package row (route, vehicle, guest range, nights up to 28). That line is then included in the package price.
 * A package that does not match falls back to Visa Only and says why.
 */
class VisaPricing
{
    public const PACKAGE = 'Visa + Transport + Accommodation';

    public function __construct(private EntityManager $entityManager) {}

    public static function key(string $name): string
    {
        $name = strtolower(preg_replace('/[^a-z0-9]+/i', ' ', $name));
        $words = array_filter(explode(' ', $name), fn($w) => $w !== '' && !in_array($w, ['by', 'the', 'and'], true));

        return implode(' ', $words);
    }

    /** @return string[] keys of a comma separated list of names */
    private static function keys(string $list): array
    {
        return array_values(array_filter(array_map(fn($n) => self::key($n), explode(',', $list)), fn($k) => $k !== ''));
    }

    /** Context of a voucher being edited (the form): agentName, voucherDate, packageName, pax, mutamers, accommodation, transportRows */
    public function contextFromInput(array $in): array
    {
        $nights = 0;
        $acc = json_decode((string) ($in['accommodation'] ?? ''), true);

        foreach (is_array($acc) ? $acc : [] as $row) {
            $ci = substr((string) ($row['checkIn'] ?? ''), 0, 10);
            $co = substr((string) ($row['checkOut'] ?? ''), 0, 10);

            if (trim((string) ($row['hotelName'] ?? '')) !== '' && $ci !== '' && $co !== '' && $co > $ci) {
                $nights += (int) round((strtotime($co) - strtotime($ci)) / 86400);
            }
        }

        [$payers, $infants] = $this->guests(json_decode((string) ($in['mutamers'] ?? ''), true), (int) ($in['pax'] ?? 0));
        $rows = [];
        $tr = json_decode((string) ($in['transportRows'] ?? ''), true);

        foreach (is_array($tr) ? $tr : [] as $i => $r) {
            $rows[$i] = ['route' => trim((string) ($r['route'] ?? '')), 'vehicle' => trim((string) ($r['vehicleType'] ?? ''))];
        }

        return [
            'agent' => trim((string) ($in['agentName'] ?? '')), 'date' => (string) (($in['voucherDate'] ?? '') ?: date('Y-m-d')),
            'longStay' => !empty($in['longStayVisa']), 'package' => (string) ($in['packageName'] ?? ''), 'nights' => $nights, 'payers' => $payers, 'infants' => $infants, 'transports' => $rows,
        ];
    }

    /** Context of a saved voucher: stays, guests and transport lines as stored */
    public function contextFromVoucher(Entity $v): array
    {
        $nights = 0;

        foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $v->getId()])->find() as $s) {
            $nights += (int) $s->get('nights');
        }

        [$payers, $infants] = $this->guests(json_decode((string) $v->get('mutamers'), true), (int) $v->get('pax'));
        $rows = [];

        foreach ($this->entityManager->getRDBRepository('CTransport')->where(['voucherId' => $v->getId(), 'status!=' => 'Cancelled'])->order('travelDate')->find() as $t) {
            $rows[$t->getId()] = ['route' => trim((string) ($t->get('route') ?: $t->get('serviceType'))), 'vehicle' => trim((string) $t->get('vehicleType'))];
        }

        return [
            'agent' => trim((string) $v->get('agentName')), 'date' => (string) ($v->get('voucherDate') ?: date('Y-m-d')),
            'longStay' => (bool) $v->get('longStayVisa'), 'package' => (string) $v->get('packageName'), 'nights' => $nights, 'payers' => $payers, 'infants' => $infants, 'transports' => $rows,
        ];
    }

    /** @return array{0:int,1:int} adults + children, infants */
    private function guests($rows, int $pax): array
    {
        $payers = 0;
        $infants = 0;

        if (is_array($rows)) {
            foreach ($rows as $r) {
                if (!is_array($r) || trim((string) ($r['name'] ?? $r['passport'] ?? '')) === '') {
                    continue;
                }

                if (strcasecmp((string) ($r['paxType'] ?? ''), 'Infant') === 0) {
                    $infants++;
                } else {
                    $payers++;
                }
            }
        }

        return $payers + $infants > 0 ? [$payers, $infants] : [max(0, $pax), 0];
    }

    /** @return Entity[] */
    private function rates(string $agent, string $date): array
    {
        $out = [];

        foreach ($this->entityManager->getRDBRepository('CServiceRate')->where(['active' => true, 'chargeType' => 'Visa'])->find() as $r) {
            if (!$r->get('visaKind')) {
                continue;
            }

            if ($r->get('customer') && strcasecmp(trim((string) $r->get('customer')), $agent) !== 0) {
                continue;
            }

            if (($r->get('effectiveFrom') && $date < $r->get('effectiveFrom')) || ($r->get('effectiveTo') && $date > $r->get('effectiveTo'))) {
                continue;
            }

            $out[] = $r;
        }

        return $out;
    }

    private function inRange(?int $from, ?int $to, int $n): bool
    {
        return $n >= ($from ?: 0) && $n <= ($to ?: 100000);
    }

    /**
     * @return array{lines: array<int,array{rate:Entity,qty:int,label:string,kind:string}>, covered: array<int|string,bool>, warning: string}
     */
    public function price(array $c): array
    {
        $rates = $this->rates((string) $c['agent'], (string) $c['date']);
        $payers = (int) $c['payers'];
        $infants = (int) $c['infants'];
        $nights = (int) $c['nights'];
        $lines = [];
        $covered = [];
        $warning = '';
        $package = null;
        $long = !empty($c['longStay']) || $nights > 28;
        $pickNights = !empty($c['longStay']) ? 29 : $nights;

        if ($long && $c['package'] === self::PACKAGE && $payers > 0) {
            $warning = 'Package not applied: a long stay visa has no transport';
        } elseif ($c['package'] === self::PACKAGE && $payers > 0 && $nights < 1) {
            $warning = 'Add the hotel stay to price the visa by nights';
        } elseif ($c['package'] === self::PACKAGE && $payers > 0) {
            foreach ($rates as $r) {
                if ($r->get('visaKind') !== 'Visa + Transport' || $r->get('paxGroup') === 'Infant' || !$this->inRange((int) $r->get('nightsFrom'), (int) $r->get('nightsTo'), $nights)
                    || !$this->inRange((int) $r->get('paxFrom'), (int) $r->get('paxTo'), $payers)) {
                    continue;
                }

                $routes = self::keys((string) $r->get('routeName'));
                $vehicles = self::keys((string) $r->get('vehicleName'));

                foreach ($c['transports'] as $id => $t) {
                    if (in_array(self::key($t['route']), $routes, true) && in_array(self::key($t['vehicle']), $vehicles, true)) {
                        if (!$package || ((int) $r->get('paxTo') ?: 100000) < ((int) $package[0]->get('paxTo') ?: 100000)) {
                            $package = [$r, $id];
                        }

                        break;
                    }
                }
            }

            if (!$package) {
                $warning = $nights > 28
                    ? 'Package not applied: a stay over 28 nights is a long stay visa, which has no transport'
                    : 'Package not applied: choose the package route and vehicle in Transport (for example JED-MAK-MED-MAK-JED by Economy By Bus, or JED to Mak by Private Car)';
            }
        }

        if ($package) {
            [$r, $id] = $package;
            $covered[$id] = true;
            $veh = trim(explode(',', (string) $r->get('vehicleName'))[0]);
            $rt = trim(explode(',', (string) $r->get('routeName'))[0]);
            $lines[] = ['rate' => $r, 'qty' => $payers, 'kind' => 'Visa + Transport',
                'label' => 'Visa + Transport package' . ($rt !== '' ? ' — ' . $rt : '') . ($veh !== '' ? ' by ' . $veh : '') . ' — ' . $nights . ' nights'];
        } elseif ($payers > 0) {
            $best = null;

            foreach ($rates as $r) {
                if ($r->get('visaKind') !== 'Visa Only' || $r->get('paxGroup') === 'Infant' || !$this->inRange((int) $r->get('nightsFrom'), (int) $r->get('nightsTo'), $pickNights)) {
                    continue;
                }

                if (!$best || ((int) $r->get('nightsTo') ?: 100000) < ((int) $best->get('nightsTo') ?: 100000)) {
                    $best = $r;
                }
            }

            if ($best) {
                $lines[] = ['rate' => $best, 'qty' => $payers, 'kind' => 'Visa Only', 'label' => ((int) $best->get('nightsFrom') > 28 ? 'Long stay visa only' : 'Visa only — ' . $nights . ' nights')];
            } elseif (!$warning) {
                $warning = $nights < 1 && !$long ? 'Add the hotel stay to price the visa by nights' : 'No visa rate in the price list for ' . ($long ? 'a long stay' : $nights . ' nights');
            }
        }

        if ($infants > 0) {
            $inf = null;

            foreach ($rates as $r) {
                if ($r->get('paxGroup') !== 'Infant') {
                    continue;
                }

                if (!$inf || ($package && $r->get('visaKind') === 'Visa + Transport')) {
                    $inf = $r;
                }
            }

            if ($inf) {
                $lines[] = ['rate' => $inf, 'qty' => $infants, 'kind' => (string) $inf->get('visaKind'), 'label' => 'Infant visa'];
            }
        }

        return ['lines' => $lines, 'covered' => $covered, 'warning' => $warning];
    }

    /** ids of the saved transport lines of a voucher that the visa package already includes */
    public function coveredFor(Entity $v): array
    {
        return $this->price($this->contextFromVoucher($v))['covered'];
    }
}
