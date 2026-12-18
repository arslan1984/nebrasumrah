<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/** Fills the IATA list with the companies of the shared file (only when the list is still empty, later additions are never touched). */
class SeedIataList implements RebuildAction
{
    private const IATA = [
        'A TWO A Aviation',
        'AL MUSA TRAVEL AND TOURS PVT LTD',
        'AL ZOHRA TRAVEL AND TOURS PVT LTD',
        'AL-QADIR TRAVEL AND TOURS',
        'AZAM TRAVEL AND TOURS PVT LTD',
        'CHAUDHARY AVIATION',
        'DATA TRAVEL AND TOURS',
        'DESTINATIONS ANYWHERE PRIVATE LIMITED',
        'FLYING ZONE INTERNATIONAL',
        'GP Package / Only Accommodation',
        'GULF AVIATION (MAHTAT)',
        'GULF AVIATION TRAVEL AND TOURS SERVICES',
        'HANI TRAVEL & TOURISM (Sky Pass)',
        'MEEQAT AL HARMAIN HAJJ UMRAH SERVICES(Up Sky)',
        'NABEEL TRAVELS AND TOURS (KSA)',
        'NEW CHOUDHARY TRAVELS (Visa Compney)',
        'QUTBAIN INTERNATIONAL PRIVATE LIMITED',
        'SANG E ASWAD TRAVEL & TOURS PVT LTD',
        'SHAH WAZIR PVT',
        'SILVER SKY TRAVEL AND TOURS (Up sky)',
        'SKYPASS TRAVEL AND TOURS',
        'TRIP TRAVEL KSA',
    ];

    public function __construct(private EntityManager $entityManager) {}

    public function process(): void
    {
        try {
            $repo = $this->entityManager->getRDBRepository('CIata');

            if ($repo->count() > 0) {
                return;
            }

            foreach (self::IATA as $name) {
                $e = $this->entityManager->getNewEntity('CIata');
                $e->set(['name' => $name, 'status' => 'Active']);
                $this->entityManager->saveEntity($e);
            }
        } catch (\Throwable $e) {
            error_log('SeedIataList: ' . $e->getMessage());
        }
    }
}
