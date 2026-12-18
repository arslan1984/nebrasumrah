<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/**
 * Hotels that have no rooms yet get a copy of the rooms of the hotel that has the most rooms
 * (same room numbers, floors, types, rate, bed capacity and sharing type). Hotels that already have rooms are not touched.
 */
class SeedRooms implements RebuildAction
{
    public function __construct(private EntityManager $entityManager) {}

    public function process(): void
    {
        try {
            $repo = $this->entityManager->getRDBRepository('CRoom');
            $counts = [];

            foreach ($repo->find() as $room) {
                $h = (string) $room->get('hotelId');

                if ($h !== '') {
                    $counts[$h] = ($counts[$h] ?? 0) + 1;
                }
            }

            if (!$counts) {
                return;
            }

            arsort($counts);
            $sourceId = (string) array_key_first($counts);
            $source = iterator_to_array($repo->where(['hotelId' => $sourceId])->order('roomNumber')->find(), false);

            foreach ($this->entityManager->getRDBRepository('CHotel')->find() as $hotel) {
                if (isset($counts[$hotel->getId()]) || $hotel->getId() === $sourceId) {
                    continue;
                }

                foreach ($source as $r) {
                    $this->entityManager->createEntity('CRoom', [
                        'name' => $r->get('name'),
                        'roomNumber' => $r->get('roomNumber'),
                        'roomType' => $r->get('roomType'),
                        'floor' => $r->get('floor'),
                        'roomRate' => $r->get('roomRate'),
                        'roomRateCurrency' => $r->get('roomRateCurrency'),
                        'bedCapacity' => $r->get('bedCapacity'),
                        'sharingType' => $r->get('sharingType'),
                        'roomStatus' => 'Available',
                        'hotelId' => $hotel->getId(),
                    ]);
                }
            }
        } catch (\Throwable $e) {
            error_log('SeedRooms: ' . $e->getMessage());
        }
    }
}
