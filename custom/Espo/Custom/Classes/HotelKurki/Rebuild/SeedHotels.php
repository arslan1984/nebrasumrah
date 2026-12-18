<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/** Adds the standard hotels on Rebuild (skips ones that already exist). */
class SeedHotels implements RebuildAction
{
    private const HOTELS = [
        ['HAMOUDA AL MASI / SIMILAR', 'Madinah'],
        ['MASARAT GOLDEN', 'Makkah'],
        ['MASARAT KHALIL / NADA HIJRA', 'Makkah'],
        ['WEDAM SIX', 'Makkah'],
        ['WHITE LION', 'Makkah'],
    ];

    public function __construct(private EntityManager $entityManager) {}

    public function process(): void
    {
        try {
            foreach (self::HOTELS as [$name, $city]) {
                $exists = $this->entityManager->getRDBRepository('CHotel')->where(['name' => $name])->findOne();

                if ($exists) {
                    continue;
                }

                $this->entityManager->createEntity('CHotel', [
                    'name' => $name,
                    'hotelName' => $name,
                    'city' => $city,
                    'location' => $city,
                    'country' => 'Saudi Arabia',
                    'hotelType' => 'Standard',
                    'hotelStatus' => 'Active',
                ]);
            }
        } catch (\Throwable $e) {
            error_log('SeedHotels: ' . $e->getMessage());
        }
    }
}
