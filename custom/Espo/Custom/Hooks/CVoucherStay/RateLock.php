<?php

namespace Espo\Custom\Hooks\CVoucherStay;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\Custom\Classes\HotelKurki\Accounting\RateBook;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * A new hotel line without typed rates gets its rates from the hotel rate sheets: for every night of the stay the
 * row valid on that date (for this customer, package and meal) is used. The result is copied onto the line and kept:
 * changing a rate sheet later never reaches vouchers that already exist.
 */
class RateLock implements BeforeSave
{
    public static int $order = 5;

    public function __construct(
        private EntityManager $entityManager,
        private RateBook $rates,
        private VoucherAccounts $accounts,
        private AgentLedger $ledger
    ) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        $unpriced = (float) $entity->get('rateSelling') <= 0 && (float) $entity->get('rateBuying') <= 0;

        if (!$entity->isNew() && !$unpriced) {
            /* a rate changed by hand on a saved line is no longer "from the rate sheet" */
            if ($entity->get('rateSource') === 'Rate Card' && ($entity->isAttributeChanged('rateSelling') || $entity->isAttributeChanged('rateBuying'))) {
                $entity->set(['rateSource' => 'Manual', 'rateCardId' => null, 'costCardId' => null]);
            }

            return;
        }

        if ((float) $entity->get('rateSelling') > 0 || (float) $entity->get('rateBuying') > 0) {
            $entity->set('rateSource', 'Manual');

            return;
        }

        $voucher = $entity->get('voucherId') ? $this->entityManager->getEntityById('CHotelVoucher', (string) $entity->get('voucherId')) : null;
        $in = substr((string) $entity->get('checkIn'), 0, 10);
        $out = substr((string) $entity->get('checkOut'), 0, 10);

        if (!$voucher || $in === '' || $out === '' || $out <= $in) {
            return;
        }

        $hotelId = $this->rates->hotelIdByName($entity->get('hotelId') ? (string) $entity->get('hotelId') : null, (string) $entity->get('name'));

        if (!$hotelId) {
            return;
        }

        $agent = $this->ledger->agentByName((string) $voucher->get('agentName'), false);
        $direct = !$agent || $agent->get('name') === AgentLedger::DIRECT;
        $ctx = [
            'agentId' => $direct ? null : (string) $agent->getId(),
            'customerType' => $direct ? 'Direct' : 'Sale Agent',
            'package' => (string) $voucher->get('packageName'),
            'meal' => (string) ($entity->get('meal') ?: 'RO'),
        ];

        $sell = (string) ($voucher->get('sellCurrency') ?: 'PKR');
        $buy = (string) ($voucher->get('buyCurrency') ?: 'SAR');
        $roomType = (string) $entity->get('roomType');
        $set = [];

        foreach (['Selling' => [$sell, 'rateSelling', 'rateCardId'], 'Cost' => [$buy, 'rateBuying', 'costCardId']] as $kind => [$currency, $field, $cardField]) {
            $nights = $this->rates->stay($hotelId, $kind, $in, $out, $roomType, $ctx);

            if (!$nights) {
                continue;
            }

            $total = 0.0;

            foreach ($nights as $n) {
                $v = $this->accounts->convert($n['rate'], $n['currency'], $currency);

                if ($v <= 0) {
                    continue 2; // no exchange rate entered for this currency pair
                }

                $total += $v;
            }

            $set[$field] = round($total / count($nights), 2);
            $set[$cardField] = $nights[0]['card']->getId();
        }

        if ($set) {
            $set['rateSource'] = 'Rate Card';
            $entity->set($set);
        }
    }
}
