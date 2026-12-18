<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Keeps the transport services (CTransport) of a voucher in step with the Transport table of the voucher form
 * (rows kept as JSON in the "transportRows" field). Details that are not in the table (driver, vehicle number...)
 * stay untouched on the Transport record.
 */
class VoucherTransports
{
    private const VEHICLES = ['Car', 'Private Car', 'SUV', 'Private SUV', 'GMC', 'Van (Hiace)', 'Coaster', 'Bus', 'Economy Bus', 'VIP Bus', 'Other'];
    private const SERVICES = ['Airport Transfer', 'Hotel Transfer', 'Makkah → Madinah', 'Madinah → Makkah', 'Ziarat Makkah', 'Ziarat Madinah', 'Jeddah Airport', 'Other'];
    private const STATUSES = ['Planned', 'Confirmed', 'Completed', 'Cancelled'];

    public function __construct(private EntityManager $entityManager, private VoucherAccounts $accounts, private Accounting\Quote $quote) {}

    public function sync(Entity $voucher): void
    {
        $raw = trim((string) $voucher->get('transportRows'));
        $rows = $raw === '' ? [] : json_decode($raw, true);

        if (!is_array($rows)) {
            return;
        }

        $repo = $this->entityManager->getRDBRepository('CTransport');
        $existing = [];

        foreach ($repo->where(['voucherId' => $voucher->getId()])->find() as $t) {
            $existing[$t->getId()] = $t;
        }

        VoucherAccounts::$suspend = true;

        try {
            $keep = [];
            $vp = new Accounting\VisaPricing($this->entityManager);
            $covered = $vp->price($vp->contextFromInput([
                'agentName' => $voucher->get('agentName'), 'voucherDate' => $voucher->get('voucherDate'), 'packageName' => $voucher->get('packageName'),
                'pax' => $voucher->get('pax'), 'mutamers' => $voucher->get('mutamers'), 'accommodation' => $voucher->get('accommodation'), 'transportRows' => $raw,
            ]))['covered'];

            foreach ($rows as $ri => $row) {
                $id = (string) ($row['id'] ?? '');
                $transport = ($id !== '' && isset($existing[$id])) ? $existing[$id] : $this->entityManager->getNewEntity('CTransport');

                $date = substr((string) ($row['travelDate'] ?? ''), 0, 10);

                /* a price left empty comes from the Transport Rate list (route x type), converted to the voucher currencies */
                $sellNow = ($row['priceSelling'] ?? '') === '' ? 0.0 : (float) $row['priceSelling'];
                $costNow = ($row['costBuying'] ?? '') === '' ? 0.0 : (float) $row['costBuying'];

                if ($sellNow <= 0 && $costNow <= 0) {
                    $sellNow = (float) $transport->get('priceSelling');
                    $costNow = (float) $transport->get('costBuying');
                }

                if ($sellNow <= 0 && $costNow <= 0) {
                    $rate = $this->quote->transportRate((string) (($row['route'] ?? '') ?: ($row['serviceType'] ?? '')), (string) ($row['vehicleType'] ?? ''), $date, (string) $voucher->get('agentName'), (int) $voucher->get('pax'));

                    if ($rate) {
                        $sellNow = $this->accounts->convert($rate[0], $rate[1], (string) ($voucher->get('sellCurrency') ?: 'PKR'));
                        $costNow = $this->accounts->convert($rate[2], $rate[3], (string) ($voucher->get('buyCurrency') ?: 'SAR'));
                    }
                }

                /* a transport line inside the Visa + Transport package is billed in the package price, not again here */
                if (!empty($covered[$ri]) && ($row['priceSelling'] ?? '') === '') {
                    $sellNow = 0.0;
                }

                $transport->set([
                    'voucherId' => $voucher->getId(),
                    'vehicleType' => mb_substr((string) ($row['vehicleType'] ?? ''), 0, 100),
                    'route' => mb_substr((string) ($row['route'] ?? ''), 0, 200),
                    'confirmed' => ($row['confirmed'] ?? '') === 'Yes' ? 'Yes' : 'No',
                    'serviceType' => in_array(($row['serviceType'] ?? ''), self::SERVICES, true) ? $row['serviceType'] : 'Other',
                    'pickupLocation' => (string) ($row['pickupLocation'] ?? ''),
                    'dropoffLocation' => (string) ($row['dropoffLocation'] ?? ''),
                    'travelDate' => $date !== '' ? $date : null,
                    'pickupTime' => (string) ($row['pickupTime'] ?? ''),
                    'supplierName' => (string) ($row['supplierName'] ?? ''),
                    'status' => in_array((string) $transport->get('status'), ['Completed', 'Cancelled'], true) ? $transport->get('status') : (($row['confirmed'] ?? '') === 'Yes' ? 'Confirmed' : (in_array(($row['status'] ?? ''), self::STATUSES, true) && !isset($row['confirmed']) ? $row['status'] : 'Planned')),
                    'priceSelling' => $sellNow,
                    'costBuying' => $costNow,
                ]);

                if ($transport->isNew()) {
                    $transport->set('name', '');
                }

                $this->entityManager->saveEntity($transport);
                try {
                    TransportFeed::mirror($this->entityManager, $transport, $voucher);
                } catch (\Throwable $e) {
                    // the board feed must never stop a voucher from saving
                }

                $keep[$transport->getId()] = true;
            }

            foreach ($existing as $id => $t) {
                if (!isset($keep[$id])) {
                    try {
                        TransportFeed::drop($this->entityManager, $id);
                    } catch (\Throwable $e) {
                    }

                    $this->entityManager->removeEntity($t);
                }
            }
        } finally {
            VoucherAccounts::$suspend = false;
        }

        $this->accounts->refresh($voucher->getId());
    }

    private static bool $filling = false;

    /** Prices services that still have no price (rates entered after the voucher was made, or a voucher approved later). */
    public function fillPrices(string $voucherId): void
    {
        if (self::$filling) {
            return;
        }

        $voucher = $this->entityManager->getEntityById('CHotelVoucher', $voucherId);

        if (!$voucher) {
            return;
        }

        self::$filling = true;

        try {
            /* hotel lines saved before their rate existed: saving runs the rate-sheet lookup again */
            foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $voucherId])->find() as $s) {
                if ((float) $s->get('rateSelling') <= 0 && (float) $s->get('rateBuying') <= 0) {
                    $this->entityManager->saveEntity($s);
                }
            }

            $covered = (new Accounting\VisaPricing($this->entityManager))->coveredFor($voucher);

            foreach ($this->entityManager->getRDBRepository('CTransport')->where(['voucherId' => $voucherId, 'status!=' => 'Cancelled'])->find() as $t) {
                if ((float) $t->get('priceSelling') > 0 || (float) $t->get('costBuying') > 0 || !empty($covered[$t->getId()])) {
                    continue;
                }

                $rate = $this->quote->transportRate((string) ($t->get('route') ?: $t->get('serviceType')), (string) $t->get('vehicleType'), substr((string) $t->get('travelDate'), 0, 10), (string) $voucher->get('agentName'), (int) $voucher->get('pax'));

                if ($rate) {
                    $t->set([
                        'priceSelling' => $this->accounts->convert($rate[0], $rate[1], (string) ($voucher->get('sellCurrency') ?: 'PKR')),
                        'costBuying' => $this->accounts->convert($rate[2], $rate[3], (string) ($voucher->get('buyCurrency') ?: 'SAR')),
                    ]);
                    $this->entityManager->saveEntity($t);
                }
            }
        } finally {
            self::$filling = false;
        }
    }

    public static function rowsOf(EntityManager $entityManager, string $voucherId): string
    {
        $rows = [];

        foreach ($entityManager->getRDBRepository('CTransport')->where(['voucherId' => $voucherId])->order('travelDate')->find() as $t) {
            $rows[] = [
                'id' => $t->getId(),
                'vehicleType' => (string) $t->get('vehicleType'),
                'route' => (string) $t->get('route'),
                'confirmed' => (string) $t->get('confirmed') ?: ((string) $t->get('status') === 'Confirmed' ? 'Yes' : 'No'),
                'serviceType' => (string) $t->get('serviceType'),
                'pickupLocation' => (string) $t->get('pickupLocation'),
                'dropoffLocation' => (string) $t->get('dropoffLocation'),
                'travelDate' => (string) $t->get('travelDate'),
                'pickupTime' => (string) $t->get('pickupTime'),
                'supplierName' => (string) $t->get('supplierName'),
                'status' => (string) $t->get('status'),
                'priceSelling' => (float) $t->get('priceSelling') ?: '',
                'costBuying' => (float) $t->get('costBuying') ?: '',
            ];
        }

        return $rows ? json_encode($rows, JSON_UNESCAPED_UNICODE) : '';
    }
}
