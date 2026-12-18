<?php

namespace Espo\Custom\Hooks\CTravelAgent;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\SaveOptions;

class GlOpening implements AfterSave
{
    public static int $order = 30;

    public function __construct(private Gl $gl) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if ($options->get('skipHooks')) {
            return;
        }

        if ($entity->isNew() || $entity->isAttributeChanged('openingBalancePkr') || $entity->isAttributeChanged('openingBalanceSar') || $entity->isAttributeChanged('openingDate')) {
            $this->gl->openingAgent($entity);
        }
    }
}
