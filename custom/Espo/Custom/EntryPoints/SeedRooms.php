<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\Rebuild\SeedRooms as Seeder;
use Espo\Entities\User;
use Espo\ORM\EntityManager;

/**
 * Admin page: ?entryPoint=seedRooms
 * Gives every hotel that has no rooms a copy of the rooms of the biggest hotel (same as the rebuild does) and lists the rooms of every hotel.
 */
class SeedRooms implements EntryPoint
{
    public function __construct(private User $user, private EntityManager $entityManager) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->user->isAdmin()) {
            throw new Forbidden();
        }

        (new Seeder($this->entityManager))->process();

        $rows = '';

        foreach ($this->entityManager->getRDBRepository('CHotel')->order('name')->find() as $h) {
            $n = $this->entityManager->getRDBRepository('CRoom')->where(['hotelId' => $h->getId()])->count();
            $rows .= '<tr><td>' . htmlspecialchars((string) $h->get('name')) . '</td><td>' . htmlspecialchars((string) $h->get('city')) . '</td><td style="text-align:right;color:' . ($n ? '#0a6a2f' : '#b00020') . '"><b>' . $n . '</b></td></tr>';
        }

        $response->setHeader('Content-Type', 'text/html; charset=utf-8');
        $response->writeBody('<!doctype html><meta charset="utf-8"><link rel="icon" type="image/png" href="?entryPoint=hkFavicon"><title>Seed rooms</title><body style="font-family:Segoe UI,Arial;margin:24px"><h2>Rooms per hotel</h2>'
            . '<p>Hotels without rooms were given a copy of the rooms of the biggest hotel. Hotels with 0 rooms below still have none.</p>'
            . '<table border="1" cellpadding="6" style="border-collapse:collapse"><tr><th>Hotel</th><th>City</th><th>Rooms</th></tr>' . $rows . '</table></body>');
    }
}
