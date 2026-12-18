<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/**
 * TEST DATA, added once so the Price Breakdown can be tried before real prices are entered.
 * Everything made here is named / noted "DUMMY": Visa price (Service Price List), hotel rates (Rate Sheets) and a few transport rates.
 * Delete them later (filter the lists by "DUMMY"). A flag file stops this from adding them again on the next Rebuild.
 */
class SeedDummyRates implements RebuildAction
{
    public function __construct(private EntityManager $entityManager) {}

    public function process(): void
    {
        $root = dirname(__DIR__, 6) . '/data/';
        $flag = $root . 'dummy-rates.v3.done';

        /* dummy-rates.removed is written when the dummy rates are taken out: they never come back */
        if (file_exists($root . 'dummy-rates.removed')) {
            return;
        }

        if (file_exists($flag)) {
            $this->topUp($root);

            return;
        }

        $log = function (string $m) use ($root) {
            @file_put_contents($root . 'dummy-rates.log', date('c') . ' ' . $m . "\n", FILE_APPEND);
        };

        $this->ensureHotels($log);
        $this->removeOld($log);

        try {
            /* visa */
            $s = $this->entityManager->getNewEntity('CServiceRate');
            $s->set(['name' => 'DUMMY Umrah Visa (delete later)', 'chargeType' => 'Visa', 'perPerson' => true, 'sellRate' => 60000, 'sellCurrency' => 'PKR', 'costRate' => 600, 'costCurrency' => 'SAR', 'effectiveFrom' => '2026-01-01', 'effectiveTo' => '2027-12-31', 'autoApply' => false, 'active' => true]); // not auto-billed: only shown in the price breakdown
            $this->entityManager->saveEntity($s);

            /* hotel rates: per person per night, selling in PKR and cost in SAR, for every hotel */
            $selling = ['sharingRate' => 20000, 'doubleRate' => 25000, 'tripleRate' => 22000, 'quadRate' => 20000, 'quintRate' => 19000, 'sixRate' => 18000, 'separateRate' => 60000];
            $cost = ['sharingRate' => 90, 'doubleRate' => 110, 'tripleRate' => 100, 'quadRate' => 90, 'quintRate' => 85, 'sixRate' => 80, 'separateRate' => 250];

            foreach ($this->entityManager->getRDBRepository('CHotel')->find() as $h) {
                foreach (['Selling' => [$selling, 'PKR'], 'Cost' => [$cost, 'SAR']] as $kind => [$rates, $cur]) {
                    try {
                        $c = $this->entityManager->getNewEntity('CRateCard');
                        $c->set($rates + ['hotelId' => $h->getId(), 'kind' => $kind, 'basis' => 'Per Person', 'customerType' => 'All', 'currency' => $cur,
                            'effectiveFrom' => '2026-01-01', 'effectiveTo' => '2027-12-31', 'changeNote' => 'DUMMY test rate - delete later']);
                        $this->entityManager->saveEntity($c);
                        $log('hotel rate ok ' . $h->get('name') . ' ' . $kind);
                    } catch (\Throwable $e) {
                        $log('hotel rate FAILED ' . $h->get('name') . ' ' . $kind . ': ' . $e->getMessage());
                    }
                }
            }

            /* transport rates: every active route x every active vehicle type, so any choice on the voucher is priced */
            $types = iterator_to_array($this->entityManager->getRDBRepository('CTransportType')->where(['status' => 'Active'])->find(), false);
            $count = 0;

            foreach ($this->entityManager->getRDBRepository('CTransportRoute')->where(['status' => 'Active'])->find() as $r) {
                $rn = (string) $r->get('name');
                $mult = stripos($rn, 'ziarat') !== false ? 0.7 : (substr_count($rn, '-') >= 3 ? 2.0 : 1.0);

                foreach ($types as $t) {
                    $tn = strtolower((string) $t->get('name'));
                    $base = match (true) {
                        str_contains($tn, 'self') => 0,
                        str_contains($tn, 'luxury') => 50000,
                        str_contains($tn, 'vip') => 40000,
                        str_contains($tn, 'coaster') => 30000,
                        str_contains($tn, 'bus') => 25000,
                        str_contains($tn, 'hi-ace'), str_contains($tn, 'mini') => 20000,
                        str_contains($tn, 'staria'), str_contains($tn, 'inova'), str_contains($tn, 'h1'), str_contains($tn, 'gmc') => 18000,
                        default => 12000,
                    };

                    if ($base === 0 && strtolower($rn) !== 'self') {
                        $base = 1000;
                    }

                    $sell = round($base * $mult);
                    $x = $this->entityManager->getNewEntity('CTransportRate');
                    $x->set(['routeId' => $r->getId(), 'vehicleTypeId' => $t->getId(), 'sellRate' => $sell, 'sellCurrency' => 'PKR', 'costRate' => round($sell / 80), 'costCurrency' => 'SAR',
                        'effectiveFrom' => '2026-01-01', 'effectiveTo' => '2027-12-31', 'active' => true, 'customer' => '']);
                    $this->entityManager->saveEntity($x);
                    $x->set('name', 'DUMMY ' . $rn . ' — ' . $t->get('name'));
                    $this->entityManager->saveEntity($x, ['skipHooks' => true]);
                    $count++;
                }
            }

            $log('transport rates created: ' . $count);

            file_put_contents($flag, date('c'));
            $log('done');
        } catch (\Throwable $e) {
            $log('FAILED: ' . $e->getMessage());
        }
    }


    /** one time: every route + vehicle already used on a voucher (or listed) that has no transport rate gets a DUMMY test rate */
    private function topUp(string $root): void
    {
        $flag = $root . 'dummy-rates.topup1.done';

        if (file_exists($flag)) {
            return;
        }

        $log = function (string $m) use ($root) {
            @file_put_contents($root . 'dummy-rates.log', date('c') . ' topup ' . $m . "\n", FILE_APPEND);
        };

        try {
            $em = $this->entityManager;
            $combos = [];
            $nk = function (string $n): string {
                $w = array_filter(explode(' ', strtolower(preg_replace('/[^a-z0-9]+/i', ' ', $n))), fn($x) => $x !== '' && !in_array($x, ['by', 'the', 'and'], true));

                return implode(' ', $w);
            };

            foreach ($em->getRDBRepository('CTransport')->find() as $t) {
                $r = trim((string) ($t->get('route') ?: $t->get('serviceType')));
                $v = trim((string) $t->get('vehicleType'));

                if ($r !== '' && $v !== '') {
                    $combos[$nk($r) . '|' . $nk($v)] = [$r, $v];
                }
            }

            $routes = iterator_to_array($em->getRDBRepository('CTransportRoute')->where(['status' => 'Active'])->find(), false);
            $types = iterator_to_array($em->getRDBRepository('CTransportType')->where(['status' => 'Active'])->find(), false);

            foreach ($routes as $r) {
                foreach ($types as $t) {
                    $combos[$nk((string) $r->get('name')) . '|' . $nk((string) $t->get('name'))] = [(string) $r->get('name'), (string) $t->get('name')];
                }
            }

            $have = [];

            foreach ($em->getRDBRepository('CTransportRate')->where(['active' => true])->find() as $x) {
                $have[$nk((string) $x->get('routeName')) . '|' . $nk((string) $x->get('vehicleTypeName'))] = true;
            }

            $made = 0;

            foreach ($combos as $key => [$rn, $vn]) {
                if (isset($have[$key])) {
                    continue;
                }

                $route = $em->getRDBRepository('CTransportRoute')->where(['name' => $rn])->findOne();

                if (!$route) {
                    $route = $em->getNewEntity('CTransportRoute');
                    $route->set(['name' => $rn, 'status' => 'Active']);
                    $em->saveEntity($route);
                }

                $type = $em->getRDBRepository('CTransportType')->where(['name' => $vn])->findOne();

                if (!$type) {
                    $type = $em->getNewEntity('CTransportType');
                    $type->set(['name' => $vn, 'status' => 'Active']);
                    $em->saveEntity($type);
                }

                $tn = strtolower($vn);
                $base = match (true) {
                    str_contains($tn, 'self') => 1000,
                    str_contains($tn, 'luxury') => 50000,
                    str_contains($tn, 'vip') => 40000,
                    str_contains($tn, 'coaster') => 30000,
                    str_contains($tn, 'bus') => 25000,
                    str_contains($tn, 'hi-ace'), str_contains($tn, 'mini') => 20000,
                    str_contains($tn, 'staria'), str_contains($tn, 'inova'), str_contains($tn, 'h1'), str_contains($tn, 'gmc') => 18000,
                    default => 12000,
                };
                $sell = round($base * (stripos($rn, 'ziarat') !== false ? 0.7 : 1.0));
                $x = $em->getNewEntity('CTransportRate');
                $x->set(['routeId' => $route->getId(), 'vehicleTypeId' => $type->getId(), 'sellRate' => $sell, 'sellCurrency' => 'PKR', 'costRate' => round($sell / 80), 'costCurrency' => 'SAR',
                    'effectiveFrom' => '2026-01-01', 'effectiveTo' => '2027-12-31', 'active' => true, 'customer' => '']);
                $em->saveEntity($x);
                $x->set('name', 'DUMMY ' . $rn . ' — ' . $vn);
                $em->saveEntity($x, ['skipHooks' => true]);
                $made++;
            }

            $log('created ' . $made);
            file_put_contents($flag, date('c'));
        } catch (\Throwable $e) {
            $log('FAILED: ' . $e->getMessage());
        }
    }

    /** the five standard hotels are normally made by the voucher form; make them here too so their rates can be created */
    private function ensureHotels(callable $log): void
    {
        foreach ([['HAMOUDA AL MASI / SIMILAR', 'Madinah'], ['MASARAT GOLDEN', 'Makkah'], ['MASARAT KHALIL / NADA HIJRA', 'Makkah'], ['WEDAM SIX', 'Makkah'], ['WHITE LION', 'Makkah']] as [$name, $city]) {
            try {
                if ($this->entityManager->getRDBRepository('CHotel')->where(['name' => $name])->findOne()) {
                    continue;
                }

                $h = $this->entityManager->getNewEntity('CHotel');
                $h->set(['name' => $name, 'hotelName' => $name, 'city' => $city, 'location' => $city, 'country' => 'Saudi Arabia', 'hotelType' => 'Standard', 'hotelStatus' => 'Active']);
                $this->entityManager->saveEntity($h);
                $log('hotel created ' . $name);
            } catch (\Throwable $e) {
                $log('hotel create FAILED ' . $name . ': ' . $e->getMessage());
            }
        }
    }

    /** a first (v1) run may have left rows behind: take them out so they are not doubled */
    private function removeOld(callable $log): void
    {
        foreach ($this->entityManager->getRDBRepository('CRateCard')->where(['changeNote*' => 'DUMMY%'])->find() as $c) {
            $this->entityManager->removeEntity($c);
        }

        foreach ($this->entityManager->getRDBRepository('CServiceRate')->where(['name*' => 'DUMMY%'])->find() as $c) {
            $this->entityManager->removeEntity($c);
        }

        foreach ($this->entityManager->getRDBRepository('CTransportRate')->where(['name*' => 'DUMMY%'])->find() as $c) {
            $this->entityManager->removeEntity($c);
        }

        $log('old dummy rows cleared');
    }
}
