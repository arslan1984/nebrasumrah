<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Walk-in (HV) vouchers: the booking's "Rates & Payment" box follows the voucher (price, paid, balance, status),
 * instead of the room's default price.
 */
class WalkInMoney implements AfterSave
{
    public static int $order = 40;

    private static bool $busy = false;

    public function __construct(private EntityManager $entityManager) {}

    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->get('walkIn')) {
            self::sync($this->entityManager, (string) $entity->getId());
        }
    }

    public static function sync(EntityManager $em, string $voucherId): void
    {
        if (self::$busy) {
            return;
        }

        self::$busy = true;

        try {
            $v = $em->getEntityById('CHotelVoucher', $voucherId);

            if (!$v || !$v->get('walkIn')) {
                return;
            }

            $total = (float) $v->get('totalSelling');
            $paid = (float) $v->get('amountPaid');
            $nights = max(1, (int) $v->get('totalNights'));
            $rooms = 1;

            foreach ($em->getRDBRepository('CVoucherStay')->where(['voucherId' => $voucherId])->find() as $s) {
                $rooms = max(1, (int) $s->get('rooms'));
            }

            $status = $paid <= 0.004 ? 'Unpaid' : ($paid + 0.004 >= $total ? 'Paid' : 'Partially');

            foreach ($em->getRDBRepository('CBooking')->where(['voucherNo' => (string) $v->get('name')])->find() as $b) {
                $b->set([
                    'roomRate' => round($total / $nights / $rooms, 2), 'roomRateCurrency' => 'SAR',
                    'totalAmount' => $total, 'totalAmountCurrency' => 'SAR',
                    'amountPaid' => $paid, 'amountPaidCurrency' => 'SAR',
                    'balance' => max(0, round($total - $paid, 2)), 'balanceCurrency' => 'SAR',
                    'paymentStatus' => $status,
                ]);
                $em->saveEntity($b, ['skipHooks' => true]);
            }
        } finally {
            self::$busy = false;
        }
    }
}
