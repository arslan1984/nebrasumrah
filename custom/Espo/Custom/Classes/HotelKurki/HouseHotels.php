<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Custom\Classes\HotelKurki\Rebuild\SeedRooms;
use Espo\ORM\EntityManager;

/** Every hotel in the CRM is a Hotel Kurki hotel. A hotel that has no rooms yet gets them on the spot (copy of the biggest hotel's rooms). */
class HouseHotels
{
    private static bool $seeded = false;

    public static function isHouse(EntityManager $em, ?string $hotelId): bool
    {
        if (!$hotelId || !$em->getEntityById('CHotel', $hotelId)) {
            return false;
        }

        $count = fn() => $em->getRDBRepository('CRoom')->where(['hotelId' => $hotelId])->count();

        if ($count() === 0 && !self::$seeded) {
            self::$seeded = true;
            (new SeedRooms($em))->process();
        }

        return $count() > 0;
    }

    /** The hotel record of a hotel line: by id, otherwise by the name written on the line. */
    public static function hotelIdOf(EntityManager $em, ?string $hotelId, string $name): string
    {
        if ($hotelId && $em->getEntityById('CHotel', $hotelId)) {
            return $hotelId;
        }

        $name = trim($name);

        if ($name === '') {
            return '';
        }

        $h = $em->getRDBRepository('CHotel')->where(['name' => $name])->findOne();

        return $h ? (string) $h->getId() : '';
    }
}
