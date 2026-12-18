<?php

namespace Espo\Custom\Classes\HotelKurki\Accounting;

use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Service charges (visa, insurance, ziarat ...) are created by the accounts department's service price list (CServiceRate),
 * never on the voucher: when a voucher is Approved every price-list line that applies to it produces a charge, quantity = guests.
 * The rate is copied onto the charge when it is created and never changes afterwards. A voucher that is cancelled
 * or deleted cancels its charges.
 */
class Charges
{
    public function __construct(private EntityManager $entityManager, private Gl $gl) {}

    public function paxOf(Entity $v): int
    {
        $rows = json_decode((string) $v->get('mutamers'), true);
        $n = is_array($rows) ? count(array_filter($rows, fn($r) => is_array($r) && trim((string) ($r['name'] ?? $r['passport'] ?? '')) !== '')) : 0;

        return max(1, (int) $v->get('pax') ?: $n);
    }

    public function sync(string $voucherId): void
    {
        $v = $this->entityManager->getEntityById('CHotelVoucher', $voucherId);

        if (!$v) {
            return;
        }

        $repo = $this->entityManager->getRDBRepository('CCharge');
        $existing = [];

        foreach ($repo->where(['voucherId' => $voucherId])->find() as $c) {
            $existing[] = $c;
        }

        if ($v->get('status') !== 'Approved') {
            /* automatic charges follow the voucher; a manual one just stops counting until the voucher is Approved again */
            foreach ($existing as $c) {
                if ($c->get('auto') && $c->get('status') !== 'Cancelled') {
                    $c->set('status', 'Cancelled');
                    $this->entityManager->saveEntity($c);
                }
            }

            return;
        }

        $date = (string) ($v->get('voucherDate') ?: date('Y-m-d'));
        $agent = trim((string) $v->get('agentName'));
        $pax = $this->paxOf($v);

        foreach ($this->entityManager->getRDBRepository('CServiceRate')->where(['active' => true, 'autoApply' => true])->find() as $r) {
            if ($r->get('visaKind')) {
                continue;
            }

            /* e.g. Ziarat: only for the Visa + Transport + Accommodation package */
            if ($r->get('packageOnly') && (string) $v->get('packageName') !== VisaPricing::PACKAGE) {
                continue;
            }

            if ($r->get('customer') && strcasecmp(trim((string) $r->get('customer')), $agent) !== 0) {
                continue;
            }

            if (($r->get('effectiveFrom') && $date < $r->get('effectiveFrom')) || ($r->get('effectiveTo') && $date > $r->get('effectiveTo'))) {
                continue;
            }

            $qty = $r->get('perPerson') ? $pax : 1;
            $mine = null;

            foreach ($existing as $c) {
                if ($c->get('rateId') === $r->getId()) {
                    $mine = $c;
                }
            }

            if ($mine) {
                $changed = false;

                if ((int) $mine->get('qty') !== $qty && $mine->get('auto')) {
                    $mine->set('qty', $qty);
                    $changed = true;
                }

                if ($mine->get('status') === 'Cancelled' && $mine->get('auto')) {
                    $mine->set('status', 'Active');
                    $changed = true;
                }

                if ($changed) {
                    $this->entityManager->saveEntity($mine);
                }

                continue;
            }

            $c = $this->entityManager->getNewEntity('CCharge');
            $c->set([
                'voucherId' => $voucherId, 'chargeDate' => $date, 'chargeType' => $r->get('chargeType'), 'detail' => $r->get('name'),
                'qty' => $qty, 'sellRate' => $r->get('sellRate'), 'sellCurrency' => $r->get('sellCurrency'),
                'costRate' => $r->get('costRate'), 'costCurrency' => $r->get('costCurrency'), 'supplierId' => $r->get('supplierId'),
                'rateId' => $r->getId(), 'auto' => true, 'status' => 'Active',
            ]);
            $this->entityManager->saveEntity($c);
        }

        $this->syncVisa($v, $existing);

        /* manual charges follow the voucher's status too */
        foreach ($existing as $c) {
            if (!$c->get('auto')) {
                $this->gl->charge((string) $c->getId());
            }
        }
    }

    /** Visa (by hotel nights) and the Visa + Transport package: one charge per priced line, quantity = guests */
    private function syncVisa(Entity $v, array $existing): void
    {
        $date = (string) ($v->get('voucherDate') ?: date('Y-m-d'));
        $res = (new VisaPricing($this->entityManager))->price((new VisaPricing($this->entityManager))->contextFromVoucher($v));
        $wanted = [];

        foreach ($res['lines'] as $l) {
            $r = $l['rate'];
            $wanted[$r->getId()] = true;
            $mine = null;

            foreach ($existing as $c) {
                if ($c->get('rateId') === $r->getId()) {
                    $mine = $c;
                }
            }

            if ($mine) {
                if ($mine->get('auto') && ((int) $mine->get('qty') !== (int) $l['qty'] || $mine->get('status') === 'Cancelled' || $mine->get('detail') !== $l['label'])) {
                    $mine->set(['qty' => $l['qty'], 'status' => 'Active', 'detail' => $l['label']]);
                    $this->entityManager->saveEntity($mine);
                }

                continue;
            }

            $c = $this->entityManager->getNewEntity('CCharge');
            $c->set([
                'voucherId' => $v->getId(), 'chargeDate' => $date, 'chargeType' => 'Visa', 'detail' => $l['label'],
                'qty' => $l['qty'], 'sellRate' => $r->get('sellRate'), 'sellCurrency' => $r->get('sellCurrency'),
                'costRate' => $r->get('costRate'), 'costCurrency' => $r->get('costCurrency'), 'supplierId' => $r->get('supplierId'),
                'rateId' => $r->getId(), 'auto' => true, 'status' => 'Active',
            ]);
            $this->entityManager->saveEntity($c);
        }

        /* a visa line that no longer applies (nights or package changed) is cancelled */
        foreach ($existing as $c) {
            if (!$c->get('auto') || $c->get('status') === 'Cancelled' || !$c->get('rateId') || isset($wanted[$c->get('rateId')])) {
                continue;
            }

            $rate = $this->entityManager->getEntityById('CServiceRate', (string) $c->get('rateId'));

            if ($rate && $rate->get('visaKind')) {
                $c->set('status', 'Cancelled');
                $this->entityManager->saveEntity($c);
            }
        }
    }

    public function cancelAll(string $voucherId): void
    {
        foreach ($this->entityManager->getRDBRepository('CCharge')->where(['voucherId' => $voucherId, 'status' => 'Active'])->find() as $c) {
            $c->set('status', 'Cancelled');
            $this->entityManager->saveEntity($c);
        }
    }
}
