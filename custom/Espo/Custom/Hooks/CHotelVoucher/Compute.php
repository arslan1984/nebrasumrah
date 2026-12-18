<?php

namespace Espo\Custom\Hooks\CHotelVoucher;

use Espo\Core\Hook\Hook\AfterSave;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Custom\Classes\HotelKurki\VoucherAccounts;
use Espo\Custom\Classes\HotelKurki\VoucherFromBooking;
use Espo\Custom\Classes\HotelKurki\VoucherAvailability;
use Espo\Custom\Classes\HotelKurki\VoucherBookingSync;
use Espo\Custom\Classes\HotelKurki\VoucherStays;
use Espo\Custom\Classes\HotelKurki\VoucherTransports;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;
use Espo\ORM\Repository\Option\SaveOptions;

/**
 * Travel Voucher: serial / voucher number (never reused), PAX, beds, accounts,
 * and deleting the voucher deletes its hotel lines.
 */
class Compute implements BeforeSave, AfterSave, BeforeRemove
{
    public static int $order = 9;

    /** @var array<int, bool> objects whose Accommodation table came from the form */
    private array $incoming = [];

    /** @var array<int, bool> objects whose Transport table came from the form */
    private array $incomingTransport = [];

    public function __construct(
        private EntityManager $entityManager,
        private VoucherAccounts $accounts,
        private VoucherFromBooking $fromBooking,
        private VoucherStays $stays,
        private VoucherTransports $transports,
        private VoucherBookingSync $bookingSync,
        private VoucherAvailability $availability
    ) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if ($entity->isNew()) {
            if (!$entity->get('serial')) {
                $entity->set('serial', $entity->get('walkIn') ? (int) preg_replace('/\D/', '', (string) $entity->get('name')) : \Espo\Custom\Classes\HotelKurki\Series::next($this->entityManager, 'tv'));
            }

            if (!trim((string) $entity->get('name'))) {
                $entity->set('name', 'TV-' . str_pad((string) $entity->get('serial'), 5, '0', STR_PAD_LEFT));
            }

            if (!$entity->get('voucherDate')) {
                $entity->set('voucherDate', date('Y-m-d'));
            }
        }

        $this->incoming[spl_object_id($entity)] = $entity->isAttributeChanged('accommodation') && trim((string) $entity->get('accommodation')) !== '';

        $this->incomingTransport[spl_object_id($entity)] = $entity->isAttributeChanged('transportRows') && trim((string) $entity->get('transportRows')) !== '';

        $this->fromBooking->fill($entity);

        $this->availability->check($entity);

        /* the Guests / Mutamers list drives family head, passport, adults / children / infants, PAX and beds */
        if (trim((string) $entity->get('mutamers')) !== '') {
            $rows = json_decode((string) $entity->get('mutamers'), true);
            $rows = is_array($rows) ? array_values(array_filter($rows, fn($r) => is_array($r) && (trim((string) ($r['name'] ?? '')) !== '' || trim((string) ($r['passport'] ?? '')) !== ''))) : [];

            if ($rows) {
                $head = $rows[0];

                foreach ($rows as $r) {
                    if (!empty($r['head'])) {
                        $head = $r;
                        break;
                    }
                }

                $count = ['Adult' => 0, 'Child' => 0, 'Infant' => 0];
                $beds = 0;

                foreach ($rows as $r) {
                    $t = (string) ($r['paxType'] ?? 'Adult');
                    $count[isset($count[$t]) ? $t : 'Adult']++;
                    $beds += (($r['bed'] ?? 'Yes') === 'No') ? 0 : 1;
                }

                $entity->set([
                    'familyHead' => trim((string) ($head['name'] ?? '')) ?: $entity->get('familyHead'),
                    'passportNo' => trim((string) ($head['passport'] ?? '')) ?: $entity->get('passportNo'),
                    'adults' => $count['Adult'], 'children' => $count['Child'], 'infants' => $count['Infant'],
                    'pax' => count($rows), 'beds' => $beds,
                ]);
            }
        }

        $people = (int) $entity->get('adults') + (int) $entity->get('children') + (int) $entity->get('infants');

        if ($people > 0 && (!$entity->get('pax') || $entity->isAttributeChanged('adults') || $entity->isAttributeChanged('children') || $entity->isAttributeChanged('infants'))) {
            $entity->set('pax', $people);
        }

        if (!$entity->get('beds') && $entity->get('pax')) {
            $entity->set('beds', (int) $entity->get('pax'));
        }

        $this->accounts->compute($entity);
    }

    /** A new voucher made from a reservation gets its first hotel line automatically. */
    public function afterSave(Entity $entity, SaveOptions $options): void
    {
        $key = spl_object_id($entity);
        $fromForm = !empty($this->incoming[$key]);

        $transportForm = !empty($this->incomingTransport[$key]);
        $transportCleared = !$entity->isNew() && $entity->isAttributeChanged('transportRows') && trim((string) $entity->get('transportRows')) === '';

        unset($this->incoming[$key], $this->incomingTransport[$key]);

        if ($fromForm) {
            $this->stays->sync($entity);
        }

        if ($transportForm || $transportCleared) {
            $this->transports->sync($entity);
        }

        /* billing / paying currency changed: the hotel lines are recalculated in the new currencies */
        if (!$entity->isNew() && !$fromForm && ($entity->isAttributeChanged('sellCurrency') || $entity->isAttributeChanged('buyCurrency'))) {
            VoucherAccounts::$suspend = true;

            try {
                foreach ($this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $entity->getId()])->find() as $stay) {
                    $this->entityManager->saveEntity($stay);
                }

                foreach ($this->entityManager->getRDBRepository('CTransport')->where(['voucherId' => $entity->getId()])->find() as $transport) {
                    $this->entityManager->saveEntity($transport);
                }
            } finally {
                VoucherAccounts::$suspend = false;
            }

            $this->accounts->refresh($entity->getId());
        }

        if ($entity->isNew() && $entity->get('bookingId')) {
            if (!$fromForm) {
                $this->fromBooking->createFirstStay($entity);
            }

            if (!$transportForm) {
                $this->fromBooking->createTransport($entity);
            }
        }

        /* the Hotel Kurki bookings follow the voucher (Approved / Pending / Cancelled), rooms and confirmation come back - with or without a linked reservation */
        $this->bookingSync->sync($entity);
    }

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        VoucherAccounts::$suspend = true;

        try {
            $stays = $this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $entity->getId()])->find();

            foreach ($stays as $stay) {
                $this->entityManager->removeEntity($stay);
            }

            foreach ($this->entityManager->getRDBRepository('CTransport')->where(['voucherId' => $entity->getId()])->find() as $transport) {
                $this->entityManager->removeEntity($transport);
            }
        } finally {
            VoucherAccounts::$suspend = false;
        }
    }

    /** Highest serial ever used (deleted vouchers included) + 1. */
    private function nextSerial(): int
    {
        $max = 0;
        $builder = $this->entityManager->getRDBRepository('CHotelVoucher')->select(['id', 'serial', 'walkIn']);

        try {
            $builder = $builder->withDeleted();
        } catch (\Throwable $e) {
            // older versions
        }

        foreach ($builder->where(['serial!=' => null])->find() as $row) {
            if ($row->get('walkIn')) {
                continue; // Walk-in (HV) vouchers have their own series
            }

            $max = max($max, (int) $row->get('serial'));
        }

        return $max + 1;
    }
}
