<?php

namespace Espo\Custom\Hooks\CBooking;

use Espo\Core\Hook\Hook\AfterRemove;
use Espo\Core\Hook\Hook\BeforeRemove;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\Custom\Classes\HotelKurki\Sequence;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;
use Espo\ORM\Repository\Option\RemoveOptions;

/**
 * When a booking is deleted:
 *  - its guests are deleted too (unless the guest still belongs to another booking)
 *  - its rooms are freed (room status is recalculated from the remaining bookings)
 */
class BookingCleanup implements BeforeRemove, AfterRemove
{
    public static int $order = 9;

    /** @var array<string, array{guests: string[], rooms: string[]}> */
    private static array $pending = [];

    public function __construct(
    private EntityManager $entityManager,
    private RoomService $rooms,
    private Sequence $sequence
) {}

    public function beforeRemove(Entity $entity, RemoveOptions $options): void
    {
        $guestIds = [];

        if ($entity->get('guestId')) {
            $guestIds[] = (string) $entity->get('guestId');
        }

        /* all passengers linked to the booking */
        if ($entity->hasRelation('guests')) {
            try {
                $guests = $this->entityManager->getRDBRepository('CBooking')->getRelation($entity, 'guests')->select(['id'])->find();

                foreach ($guests as $guest) {
                    $guestIds[] = (string) $guest->getId();
                }
            } catch (\Throwable $e) {
                // link not available
            }
        }

        /* bookings saved before the guests link existed: passports are listed in the notes */
        foreach ($this->passportsFromNotes((string) $entity->get('notes')) as $passport) {
            $guest = $this->entityManager->getRDBRepository('CGuest')->where(['passportNumber' => $passport])->findOne();

            if ($guest) {
                $guestIds[] = (string) $guest->getId();
            }
        }

        self::$pending[$entity->getId()] = [
            'guests' => array_values(array_unique($guestIds)),
            'rooms' => $this->rooms->roomIdsOf($entity),
        ];
    }

    public function afterRemove(Entity $entity, RemoveOptions $options): void
    {
        $data = self::$pending[$entity->getId()] ?? ['guests' => [], 'rooms' => []];
        unset(self::$pending[$entity->getId()]);

        foreach ($data['guests'] as $guestId) {
            $guest = $this->entityManager->getEntityById('CGuest', $guestId);

            if ($guest && !$this->stillUsed($guest, $entity->getId())) {
                $this->entityManager->removeEntity($guest);
            }
        }

        $this->rooms->refresh($data['rooms']);

// Close any gaps left by deleting this booking.
if (method_exists($this->sequence, 'renumberActiveBookings')) {
    $this->sequence->renumberActiveBookings();
}
    }

    private function stillUsed(Entity $guest, string $removedBookingId): bool
    {
        $other = $this->entityManager
            ->getRDBRepository('CBooking')
            ->where(['guestId' => $guest->getId(), 'id!=' => $removedBookingId])
            ->findOne();

        if ($other) {
            return true;
        }

        try {
            $linked = $this->entityManager
                ->getRDBRepository('CGuest')
                ->getRelation($guest, 'bookingsAll')
                ->where(['id!=' => $removedBookingId])
                ->findOne();

            return (bool) $linked;
        } catch (\Throwable $e) {
            return false;
        }
    }

    /** Passport numbers written by the voucher scan in the "## MUTAMERS" part of the notes. */
    private function passportsFromNotes(string $notes): array
    {
        $passports = [];
        $inside = false;

        foreach (preg_split('/\R/u', $notes) ?: [] as $line) {
            if (preg_match('/^##\s*MUTAMERS?/i', $line)) {
                $inside = true;

                continue;
            }

            if ($inside && str_starts_with($line, '##')) {
                break;
            }

            if ($inside && preg_match('/Passport[^:|]*:\s*([A-Za-z0-9]+)/i', $line, $m)) {
                $passports[] = $m[1];
            }
        }

        return $passports;
    }
}