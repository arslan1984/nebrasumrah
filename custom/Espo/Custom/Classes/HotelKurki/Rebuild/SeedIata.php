<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/** Fills the IATA of travel agents whose name matches an IATA of the list (only where the IATA is still empty). */
class SeedIata implements RebuildAction
{
    private const IATA = ['A TWO A Aviation', 'AL MUSA TRAVEL AND TOURS PVT LTD', 'AL ZOHRA TRAVEL AND TOURS PVT LTD', 'AL-QADIR TRAVEL AND TOURS', 'AZAM TRAVEL AND TOURS PVT LTD', 'CHAUDHARY AVIATION', 'DATA TRAVEL AND TOURS', 'DESTINATIONS ANYWHERE PRIVATE LIMITED', 'FLYING ZONE INTERNATIONAL', 'GP Package / Only Accommodation', 'GULF AVIATION (MAHTAT)', 'GULF AVIATION TRAVEL AND TOURS SERVICES', 'HANI TRAVEL & TOURISM (Sky Pass)', 'MEEQAT AL HARMAIN HAJJ UMRAH SERVICES(Up Sky)', 'NABEEL TRAVELS AND TOURS (KSA)', 'NEW CHOUDHARY TRAVELS (Visa Compney)', 'QUTBAIN INTERNATIONAL PRIVATE LIMITED', 'SANG E ASWAD TRAVEL & TOURS PVT LTD', 'SHAH WAZIR PVT', 'SILVER SKY TRAVEL AND TOURS (Up sky)', 'SKYPASS TRAVEL AND TOURS', 'TRIP TRAVEL KSA'];

    public function __construct(private EntityManager $entityManager) {}

    private function key(string $s): string
    {
        $s = strtolower(preg_replace('/\(.*?\)/', ' ', $s));
        $s = preg_replace('/\b(pvt|private|ltd|limited|and|the|rwp)\b/', ' ', $s);

        return preg_replace('/[^a-z0-9]/', '', str_replace('&', ' ', $s));
    }

    public function process(): void
    {
        try {
            $map = [];

            foreach (self::IATA as $name) {
                $map[$this->key($name)] = $name;
            }

            foreach ($this->entityManager->getRDBRepository('CTravelAgent')->find() as $agent) {
                if ((string) $agent->get('iata') !== '') {
                    continue;
                }

                $k = $this->key((string) $agent->get('name'));

                if ($k === '') {
                    continue;
                }

                $hit = $map[$k] ?? null;

                if (!$hit) {
                    foreach ($map as $mk => $mn) {
                        if ($mk !== '' && strlen($mk) >= 8 && strlen($k) >= 8 && (str_contains($k, $mk) || str_contains($mk, $k))) {
                            $hit = $mn;
                            break;
                        }
                    }
                }

                if ($hit) {
                    $agent->set('iata', $hit);
                    $this->entityManager->saveEntity($agent);
                }
            }
        } catch (\Throwable $e) {
            error_log('SeedIata: ' . $e->getMessage());
        }
    }
}
