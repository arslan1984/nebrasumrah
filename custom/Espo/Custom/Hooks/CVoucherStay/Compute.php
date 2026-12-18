<?php

namespace Espo\Custom\Hooks\CVoucherStay;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\AfterRemove;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\Custom\Classes\HotelKurki\VoucherFromBooking;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Hotel line of a voucher: hotel name from the CRM hotel, nights, amounts,
 * and the voucher accounts are refreshed whenever a line is added, changed or removed.
 */
class Compute implements BeforeSave, AfterSave, AfterRemove
{
    public static int $order = 9;

    public function __construct(
        private EntityManager $entityManager,
        private VoucherAccounts $accounts
    ) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if (!trim((string) $entity->get('name')) && $entity->get('hotelId')) {
            $hotel = $this->entityManager->getEntityById('CHotel', (string) $entity->get('hotelId'));

            if ($hotel) {
                $entity->set('name', (string) $hotel->get('name'));
            }
        }

        if (!$entity->get('city')) {
            $hotelName = (string) $entity->get('name');
            $hotelCity = '';

            if ($entity->get('hotelId')) {
                $hotel = $this->entityManager->getEntityById('CHotel', (string) $entity->get('hotelId'));
                $hotelCity = $hotel ? (string) $hotel->get('city') : '';
            }

            $entity->set('city', VoucherFromBooking::cityOf($hotelCity . ' ' . $hotelName));
        }

        $in = $entity->get('checkIn');
        $out = $entity->get('checkOut');

        if ($in && $out) {
            $days = (int) (new \DateTime($in))->diff(new \DateTime($out))->format('%r%a');
            $datesChanged = $entity->isNew() || $entity->isAttributeChanged('checkIn') || $entity->isAttributeChanged('checkOut');

            if ($datesChanged && $days < 1) {
                throw new BadRequest('Check-out must be after check-in for "' . (string) $entity->get('name') . '" (' . substr((string) $in, 0, 10) . ' to ' . substr((string) $out, 0, 10) . ').');
            }

            if ($datesChanged && $days > 366) {
                throw new BadRequest('Stay of ' . $days . ' nights at "' . (string) $entity->get('name') . '" looks wrong (' . substr((string) $in, 0, 10) . ' to ' . substr((string) $out, 0, 10) . '). Please check the dates.');
            }

            $entity->set('nights', $days);
        }

        $rooms = max(1, (int) $entity->get('rooms'));
        /* Male / Female Sharing is sold per bed; Family, Private and plain rooms are sold per room */
        $units = (in_array((string) $entity->get('sharing'), ['Male Sharing', 'Female Sharing'], true) && (int) $entity->get('beds') > 0)
            ? (int) $entity->get('beds') : $rooms;
        $nights = (int) $entity->get('nights');

        /* the agent is billed in the voucher's sell currency, the hotel is paid in its buy currency */
        $sellCurrency = 'PKR';
        $buyCurrency = 'SAR';

        if ($entity->get('voucherId')) {
            $voucher = $this->entityManager->getEntityById('CHotelVoucher', (string) $entity->get('voucherId'));

            if ($voucher) {
                $sellCurrency = (string) ($voucher->get('sellCurrency') ?: $sellCurrency);
                $buyCurrency = (string) ($voucher->get('buyCurrency') ?: $buyCurrency);
            }
        }

        $entity->set([
            'rooms' => $rooms,
            'rateSellingCurrency' => $sellCurrency,
            'rateBuyingCurrency' => $buyCurrency,
            'amountSelling' => (float) $entity->get('rateSelling') * $units * $nights,
            'amountSellingCurrency' => $sellCurrency,
            'amountBuying' => (float) $entity->get('rateBuying') * $units * $nights,
            'amountBuyingCurrency' => $buyCurrency,
        ]);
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
