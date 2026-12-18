<?php

namespace Espo\Custom\Hooks\CTravelAgent;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\SaveOptions;

/** The opening balances typed on the agent (balance brought forward) become the first lines of its ledger. */
class Opening implements AfterSave
{
    public static int $order = 9;

    public function __construct(private AgentLedger $ledger) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if ($options->get('skipHooks')) {
            return;
        }

        foreach (['PKR' => 'openingBalancePkr', 'SAR' => 'openingBalanceSar'] as $currency => $field) {
            if ($entity->isNew() && (float) $entity->get($field) == 0.0) {
                continue;
            }

            if (!$entity->isNew() && !$entity->isAttributeChanged($field) && !$entity->isAttributeChanged('openingDate')) {
                continue;
            }

            $this->ledger->reconcile('OPEN:' . $entity->getId() . ':' . $currency, $entity->getId(), $currency, (float) $entity->get($field), [
                'kind' => 'opening',
                'date' => $entity->get('openingDate') ?: date('Y-m-d'),
                'narration' => 'Balance brought forward',
            ]);
        }
    }
}
