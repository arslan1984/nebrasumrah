<?php

namespace Espo\Custom\Hooks\CTransport;

use Espo\Core\Hook\Hook\AfterRemove;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Transport service: a readable name, the voucher's billing / paying currencies, and the accounts of the
 * voucher are refreshed whenever a service is added, changed or removed.
 */
class Compute implements BeforeSave, AfterSave, AfterRemove
{
    public static int $order = 9;

    public function __construct(private EntityManager $entityManager, private VoucherAccounts $accounts) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        $sell = 'PKR';
        $buy = 'SAR';

        if ($entity->get('voucherId')) {
            $voucher = $this->entityManager->getEntityById('CHotelVoucher', (string) $entity->get('voucherId'));

            if ($voucher) {
                $sell = (string) ($voucher->get('sellCurrency') ?: $sell);
                $buy = (string) ($voucher->get('buyCurrency') ?: $buy);

                if (!$entity->get('bookingId') && $voucher->get('bookingId')) {
                    $entity->set('bookingId', $voucher->get('bookingId'));
                }

                if (!$entity->get('passengers') && $voucher->get('pax')) {
                    $entity->set('passengers', (int) $voucher->get('pax'));
                }
            }
        }

        $entity->set([
            'priceSellingCurrency' => $sell,
            'costBuyingCurrency' => $buy,
        ]);

        if (!trim((string) $entity->get('name'))) {
            $route = trim((string) $entity->get('pickupLocation') . ($entity->get('dropoffLocation') ? ' → ' . $entity->get('dropoffLocation') : ''));

            $entity->set('name', trim((string) $entity->get('vehicleType') . ' — ' . ($route ?: (string) $entity->get('serviceType')), ' —'));
        }
    }

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $this->accounts->refresh($entity->get('voucherId'));

        if ($entity->isAttributeChanged('voucherId') && $entity->getFetched('voucherId')) {
            $this->accounts->refresh((string) $entity->getFetched('voucherId'));
        }
    }

    public function afterRemove(Entity $entity, RemoveOptions $options): void
    {
        $this->accounts->refresh($entity->get('voucherId'));
    }
}
