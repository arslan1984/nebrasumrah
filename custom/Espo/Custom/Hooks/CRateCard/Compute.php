<?php

namespace Espo\Custom\Hooks\CRateCard;

use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/** Hotel rate sheet row: validation, no overlapping periods for the same customer, and a log of every price change. */
class Compute implements BeforeSave
{
    public static int $order = 9;

    private const RATES = ['sharingRate' => 'Sharing', 'doubleRate' => 'Double', 'tripleRate' => 'Triple', 'quadRate' => 'Quad', 'quintRate' => 'Quint', 'sixRate' => 'Six', 'separateRate' => 'Separate'];

    public function __construct(private EntityManager $entityManager, private \Espo\Entities\User $user) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($options->get('skipHooks')) {
            return;
        }

        if (!$entity->get('hotelId')) {
            throw new BadRequest('Choose the hotel for this rate.');
        }

        $from = (string) $entity->get('effectiveFrom');
        $to = (string) $entity->get('effectiveTo');

        if ($from === '' || $to === '') {
            throw new BadRequest('Enter the effective date and the cease date of this rate.');
        }

        if ($to < $from) {
            throw new BadRequest('The cease date cannot be before the effective date.');
        }

        $any = false;

        foreach (array_keys(self::RATES) as $f) {
            $entity->set($f, round((float) $entity->get($f), 2));
            $any = $any || (float) $entity->get($f) > 0;
        }

        if (!$any) {
            throw new BadRequest('Enter at least one room rate.');
        }

        /* the same hotel, kind, basis, package, customer type, customer, meal and currency cannot have two rates for the same day */
        $where = [
            'hotelId' => $entity->get('hotelId'), 'kind' => $entity->get('kind'), 'basis' => $entity->get('basis'),
            'packageName' => (string) $entity->get('packageName'), 'customerType' => $entity->get('customerType'),
            'meal' => (string) $entity->get('meal'), 'currency' => $entity->get('currency'),
            'effectiveFrom<=' => $to, 'effectiveTo>=' => $from,
        ];

        if ($entity->get('customerId')) {
            $where['customerId'] = $entity->get('customerId');
        } else {
            $where['customerId'] = null;
        }

        if (!$entity->isNew()) {
            $where['id!='] = $entity->getId();
        }

        $clash = $this->entityManager->getRDBRepository('CRateCard')->where($where)->findOne();

        if ($clash) {
            throw new BadRequest('This hotel already has the same kind of rate from ' . $clash->get('effectiveFrom') . ' to ' . $clash->get('effectiveTo') . '. Change that row\'s dates first so the periods do not overlap.');
        }

        $hotel = $this->entityManager->getEntityById('CHotel', (string) $entity->get('hotelId'));
        $entity->set('name', trim(($hotel ? $hotel->get('name') : '') . ' · ' . ($entity->get('kind') === 'Cost' ? 'Cost' : 'Rate') . ' ' . ($entity->get('basis') === 'Room Basis' ? 'RB' : 'PP') . ' · ' . $from . ' to ' . $to));

        /* "from this to this" history */
        if (!$entity->isNew()) {
            $changes = [];

            foreach (self::RATES as $f => $label) {
                if ($entity->isAttributeChanged($f)) {
                    $changes[] = $label . ' ' . number_format((float) $entity->getFetched($f), 2) . ' → ' . number_format((float) $entity->get($f), 2);
                }
            }

            foreach (['effectiveFrom' => 'From', 'effectiveTo' => 'Until'] as $f => $label) {
                if ($entity->isAttributeChanged($f)) {
                    $changes[] = $label . ' ' . $entity->getFetched($f) . ' → ' . $entity->get($f);
                }
            }

            if ($changes) {
                $line = date('Y-m-d H:i') . ' · ' . ($this->user->get('name') ?: $this->user->get('userName')) . ' · ' . implode(', ', $changes) . ($entity->get('changeNote') ? ' (' . $entity->get('changeNote') . ')' : '');
                $entity->set('changeLog', $line . ((string) $entity->get('changeLog') !== '' ? "\n" . $entity->get('changeLog') : ''));
            }
        }
    }
}
