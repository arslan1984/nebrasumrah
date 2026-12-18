<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\ORM\EntityManager;
use Espo\Entities\User;

/**
 * Admin page: ?entryPoint=seedHotels
 * Adds the hotels below to the Hotel entity (skips ones that already exist).
 */
class SeedHotels implements EntryPoint
{
    private const HOTELS = [
        ['HAMOUDA AL MASI / SIMILAR', 'Madinah'],
        ['MASARAT GOLDEN', 'Makkah'],
        ['MASARAT KHALIL / NADA HIJRA', 'Makkah'],
        ['WEDAM SIX', 'Makkah'],
        ['WHITE LION', 'Makkah'],
    ];

    public function __construct(private User $user, private EntityManager $entityManager) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        $out = [];

        foreach (self::HOTELS as [$name, $city]) {
            $existing = $this->entityManager->getRDBRepository('CHotel')->where(['name' => $name])->findOne();

            if ($existing) {
                $out[] = [$name, $city, 'already exists'];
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

            $out[] = [$name, $city, 'added'];
        }

        $rows = '';
        foreach ($out as [$n, $c, $s]) {
            $rows .= '<tr><td>' . htmlspecialchars($n) . '</td><td>' . $c . '</td><td>' . $s . '</td></tr>';
        }

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody(
            '<!doctype html><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><body style="font-family:Arial;padding:24px">'
            . '<h2>Hotels</h2><table border="1" cellpadding="8" style="border-collapse:collapse">'
            . '<tr><th>Hotel</th><th>City</th><th>Result</th></tr>' . $rows . '</table>'
            . '<p><a href="./#CHotel">Open Hotels</a></p></body>'
        );
    }
}
