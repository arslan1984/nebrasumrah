<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/** Tells every guest which voucher and booking it belongs to (from the mutamer lists of the vouchers; the newest voucher wins). */
class SeedGuestLinks implements RebuildAction
{
    public function __construct(private EntityManager $entityManager) {}

    public function process(): void
    {
        try {
            $vouchers = $this->entityManager->getRDBRepository('CHotelVoucher')->where(['status!=' => 'Cancelled'])->order('createdAt', 'ASC')->find();
            $guests = $this->entityManager->getRDBRepository('CGuest');

            foreach ($vouchers as $v) {
                $rows = json_decode((string) $v->get('mutamers'), true);

                if (!is_array($rows) || !$rows) {
                    continue;
                }

                $numbers = [];

                foreach ($this->entityManager->getRDBRepository('CBooking')->where(['hotelVoucherId' => $v->getId()])->find() as $b) {
                    $numbers[] = (string) $b->get('bookingNumber');
                }

                $numbers = implode(', ', array_filter(array_unique($numbers)));
                $headKey = array_key_first($rows);

                foreach ($rows as $k => $r) {
                    if (is_array($r) && !empty($r['head'])) {
                        $headKey = $k;
                        break;
                    }
                }

                $serial = 0;

                foreach ($rows as $k => $r) {
                    $serial++;

                    if (!is_array($r)) {
                        continue;
                    }

                    $passport = trim((string) ($r['passport'] ?? ''));
                    $name = trim((string) ($r['name'] ?? ''));
                    $g = $passport !== '' ? $guests->where(['passportNumber' => $passport])->findOne() : null;
                    $g = $g ?: ($name !== '' ? $guests->where(['name' => $name])->findOne() : null);

                    if (!$g) {
                        continue;
                    }

                    $g->set([
                        'hotelVoucherId' => $v->getId(), 'voucherNo' => (string) $v->get('name'), 'bookingNo' => $numbers,
                        'familyHead' => (string) $v->get('familyHead'), 'agentName' => (string) $v->get('agentName'),
                        'isHead' => $k === $headKey, 'serialNo' => $serial,
                    ]);

                    $this->entityManager->saveEntity($g, ['skipHooks' => true]);
                }
            }
        } catch (\Throwable $e) {
            error_log('SeedGuestLinks: ' . $e->getMessage());
        }
    }
}
