<?php

namespace Espo\Custom\Hooks\CTripExpense;

use Espo\Core\Hook\Hook\AfterRemove;
use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** Names the expense and keeps the trip's Extra Expenses total up to date. */
class ExpenseSync implements BeforeSave, BeforeRemove, AfterSave, AfterRemove
{
    public static int $order = 20;

    public function __construct(private EntityManager $em, private \Espo\Entities\User $user) {}

    /** An expense is locked once it is added: only an administrator can change or remove it. */
    public function beforeRemove(Entity $entity, \Espo\ORM\Repository\Option\RemoveOptions $options): void
    {
        if (!$this->user->isAdmin() && !$this->user->isSystem()) {
            throw new Forbidden('An expense cannot be removed once it is added. Ask an administrator.');
        }
    }

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if (!$entity->isNew() && !$this->user->isAdmin() && !$this->user->isSystem() && !$entity->isAttributeChanged('createdAt')) {
            throw new Forbidden('An expense cannot be changed once it is added. Ask an administrator.');
        }

        if ($entity->isNew()) {
            if (!$entity->get('expenseDate')) {
                $entity->set('expenseDate', (new \DateTime('now', new \DateTimeZone('Asia/Riyadh')))->format('Y-m-d'));
            }

            if (!$entity->get('addedFrom')) {
                $entity->set('addedFrom', 'CRM');
            }
        }

        $entity->set('name', trim((string) $entity->get('expenseType') . ' - SAR ' . rtrim(rtrim(number_format((float) $entity->get('amount'), 2, '.', ''), '0'), '.')));
    }

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $this->sync((string) $entity->get('tripId'));

        if ($entity->isAttributeChanged('tripId') && $entity->getFetched('tripId')) {
            $this->sync((string) $entity->getFetched('tripId'));
        }
    }

    public function afterRemove(Entity $entity, RemoveOptions $options): void
    {
        $this->sync((string) $entity->get('tripId'));
    }

    private function sync(string $tripId): void
    {
        if ($tripId === '') {
            return;
        }

        $trip = $this->em->getEntityById('CTransportTrip', $tripId);

        if (!$trip) {
            return;
        }

        $sum = 0.0;

        foreach ($this->em->getRDBRepository('CTripExpense')->where(['tripId' => $tripId])->find() as $x) {
            $sum += (float) $x->get('amount');
        }

        $trip->set('extraCost', $sum);
        $this->em->saveEntity($trip); // the Trip hook adds it to the total cost
    }
}
