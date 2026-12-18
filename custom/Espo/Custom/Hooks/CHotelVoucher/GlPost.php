<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Custom\Classes\HotelKurki\Accounting\Charges;
use Espo\Custom\Classes\HotelKurki\Accounting\Gl;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/** Accounts follow the voucher by themselves: service charges are created, then the journal is brought in line. */
class GlPost implements AfterSave, BeforeRemove
{
    public static int $order = 30;

    public function __construct(private Gl $gl, private Charges $charges, private \Espo\Custom\Classes\HotelKurki\VoucherTransports $transports) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        try {
            $this->transports->fillPrices((string) $entity->getId());
            $this->charges->sync((string) $entity->getId());
            $this->gl->voucher((string) $entity->getId());
        } catch (\Throwable $e) {
            error_log('GlPost voucher: ' . $e->getMessage());
        }
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        $this->charges->cancelAll((string) $entity->getId());
        $this->gl->voucher((string) $entity->getId(), true);
    }
}
