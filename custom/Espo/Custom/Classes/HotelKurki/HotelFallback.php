<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Custom\Classes\HotelKurki\Accounting\AgentLedger;
use Espo\Custom\Classes\HotelKurki\Accounting\RateBook;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * A hotel is full: every other Hotel Kurki hotel of the SAME city that has room, with its price and distance,
 * so the staff can offer it to the agent / customer. Nothing is moved here.
 */
class HotelFallback
{
    public function __construct(
        private EntityManager $entityManager,
        private RoomService $rooms,
        private RateBook $rates,
        private VoucherAccounts $accounts,
        private AgentLedger $ledger
    ) {}

    /**
     * @return array<int, array<string, mixed>> available hotels of the same city (empty when the city is unknown)
     */
    public function options(Entity $voucher, string $fromHotelId, string $in, string $out, int $beds, string $roomType, string $meal, float $originalRate): array
    {
        $from = $this->entityManager->getEntityById('CHotel', $fromHotelId);

        if (!$from) {
            return [];
        }

        $city = RoomOccupancy::cityOf((string) $from->get('city'), (string) $from->get('name'));

        if ($city === 'Other') {
            return []; // the city is not known: never guess
        }

        $sell = (string) ($voucher->get('sellCurrency') ?: 'PKR');
        $nights = max(1, (int) round((strtotime($out) - strtotime($in)) / 86400));
        $result = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->order('name')->find() as $h) {
            if ($h->getId() === $fromHotelId || !HouseHotels::isHouse($this->entityManager, $h->getId())
                || RoomOccupancy::cityOf((string) $h->get('city'), (string) $h->get('name')) !== $city) {
                continue;
            }

            $free = $this->rooms->suggest($h->getId(), $in, $out, $beds);

            if (!$free) {
                continue;
            }

            $rate = $this->sellingRate($voucher, $h->getId(), $in, $out, $roomType, $meal, $sell);

            $result[] = [
                'hotelId' => $h->getId(),
                'name' => (string) $h->get('name'),
                'stars' => (string) $h->get('starRating'),
                'distance' => trim((string) $h->get('distanceNote')),
                'rooms' => implode(', ', array_map(fn($r) => (string) $r->get('roomNumber'), $free)),
                'rate' => $rate,
                'currency' => $sell,
                'diffPerNight' => ($rate !== null && $originalRate > 0) ? round($rate - $originalRate, 2) : null,
                'diffTotal' => ($rate !== null && $originalRate > 0) ? round(($rate - $originalRate) * $nights, 2) : null,
            ];
        }

        return $result;
    }

    /** Selling rate per room per night of a hotel from the rate sheets (same rule as the hotel line), or null when none is entered. */
    public function sellingRate(Entity $voucher, string $hotelId, string $in, string $out, string $roomType, string $meal, string $sell): ?float
    {
        try {
            $agent = $this->ledger->agentByName((string) $voucher->get('agentName'), false);
            $direct = !$agent || $agent->get('name') === AgentLedger::DIRECT;
            $ctx = [
                'agentId' => $direct ? null : (string) $agent->getId(),
                'customerType' => $direct ? 'Direct' : 'Sale Agent',
                'package' => (string) $voucher->get('packageName'),
                'meal' => $meal !== '' ? $meal : 'RO',
            ];

            $nights = $this->rates->stay($hotelId, 'Selling', $in, $out, $roomType, $ctx);

            if (!$nights) {
                return null;
            }

            $total = 0.0;

            foreach ($nights as $n) {
                $v = $this->accounts->convert($n['rate'], $n['currency'], $sell);

                if ($v <= 0) {
                    return null;
                }

                $total += $v;
            }

            return round($total / count($nights), 2);
        } catch (\Throwable $e) {
            return null;
        }
    }

    /** Notification for the staff of this voucher (the user it is assigned to and the one who made it). */
    public function alertStaff(Entity $voucher, string $text): void
    {
        $ids = array_unique(array_filter([(string) $voucher->get('assignedUserId'), (string) $voucher->get('createdById')]));

        foreach ($ids as $userId) {
            $n = $this->entityManager->getNewEntity('Notification');
            $n->set(['type' => 'System', 'userId' => $userId, 'message' => $text]);
            $this->entityManager->saveEntity($n);
        }
    }
}
