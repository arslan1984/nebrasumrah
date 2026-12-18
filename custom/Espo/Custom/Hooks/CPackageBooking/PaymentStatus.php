<?php

namespace Espo\Custom\Hooks\CPackageBooking;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\SaveOptions;

/** Payment column for the office: Unpaid / Part Paid / Paid / On Account (blank once cancelled or expired). */
class PaymentStatus implements BeforeSave
{
    public static int $order = 25;

    public function beforeSave(Entity $e, SaveOptions $o): void
    {
        $st = (string) $e->get('status');
        $total = (float) $e->get('totalAmount');
        $paid = (float) $e->get('paidAmount');

        if (in_array($st, ['Cancelled', 'Expired'], true)) {
            $v = null;
        } elseif ($total > 0 && $paid >= $total) {
            $v = 'Paid';
        } elseif ($paid > 0) {
            $v = 'Part Paid';
        } elseif ($st === 'Confirmed' && $e->get('paymentMethod') === 'On Account') {
            $v = 'On Account';
        } else {
            $v = 'Unpaid';
        }

        $e->set('paymentStatus', $v);
    }
}
