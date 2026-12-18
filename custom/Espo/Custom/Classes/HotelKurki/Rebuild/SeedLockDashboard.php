<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/**
 * Sets "dashboard layout locked" in the preferences of every user, once (flag file data/dashboard-locked.done).
 * An administrator can unlock it again in his own Preferences or with the lock link of the dashboard.
 */
class SeedLockDashboard implements RebuildAction
{
    public function __construct(private EntityManager $entityManager) {}

    public function process(): void
    {
        $flag = 'data/dashboard-locked.done';

        if (is_file($flag)) {
            return;
        }

        try {
            foreach ($this->entityManager->getRDBRepository('User')->select(['id'])->find() as $user) {
                $prefs = $this->entityManager->getEntityById('Preferences', (string) $user->getId());

                if ($prefs) {
                    $prefs->set('dashboardLocked', true);
                    $this->entityManager->saveEntity($prefs);
                }
            }

            @file_put_contents($flag, date('c'));
        } catch (\Throwable $e) {
            // the dashboard is also locked by the layout script; nothing else to do
        }
    }
}
