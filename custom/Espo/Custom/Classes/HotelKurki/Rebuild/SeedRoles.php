<?php

namespace Espo\Custom\Classes\HotelKurki\Rebuild;

use Espo\Core\Rebuild\RebuildAction;
use Espo\ORM\EntityManager;

/**
 * Creates one ready-made role per department (only when a role of that name does not exist yet, so later edits are never overwritten).
 * Administrators are not affected: they keep full access everywhere.
 */
class SeedRoles implements RebuildAction
{
    public function __construct(private EntityManager $entityManager) {}

    private static function full(): array
    {
        return ['create' => 'yes', 'read' => 'all', 'edit' => 'all', 'delete' => 'all', 'stream' => 'all'];
    }

    private static function work(): array
    {
        return ['create' => 'yes', 'read' => 'all', 'edit' => 'all', 'delete' => 'no', 'stream' => 'all'];
    }

    private static function view(): array
    {
        return ['create' => 'no', 'read' => 'all', 'edit' => 'no', 'delete' => 'no', 'stream' => 'no'];
    }

    public function process(): void
    {
        try {
            $roles = [
                'Reservations' => [
                    'CHotelVoucher' => self::work(), 'CBooking' => self::work(), 'CGuest' => self::work(), 'CRoom' => self::work(),
                    'CHotel' => self::view(), 'CTravelAgent' => self::view(), 'CFlight' => self::work(), 'CSector' => self::view(),
                    'CTransport' => self::work(), 'CTransportRoute' => self::view(), 'CTransportType' => self::view(), 'CHousekeeping' => self::work(),
                    'CRateCard' => self::view(), 'CTransportRate' => self::view(), 'CServiceRate' => self::view(),
                ],
                'Transport Desk' => [
                    'CHotelVoucher' => self::view(), 'CTransport' => self::work(), 'CTransportRoute' => self::work(), 'CTransportType' => self::work(),
                    'CTransportRate' => self::view(), 'CFlight' => self::work(), 'CSector' => self::view(), 'CGuest' => self::view(), 'CHotel' => self::view(),
                ],
                'Accounts Department' => [
                    'CHotelVoucher' => self::view(), 'CBooking' => self::view(), 'CTravelAgent' => self::work(), 'CHotel' => self::view(),
                    'CPayment' => self::full(), 'CAgentLedger' => self::full(), 'CJournal' => self::full(), 'CAccount' => self::full(),
                    'CCharge' => self::full(), 'CSupplier' => self::full(), 'CSupplierPayment' => self::full(), 'CFinance' => self::full(),
                    'CRateCard' => self::full(), 'CServiceRate' => self::full(), 'CTransportRate' => self::full(),
                    'CTransport' => self::view(), 'CIata' => self::view(),
                ],
            ];

            $roles['Housekeeping'] = ['Housekeeping' => true, 'CRoom' => self::view()];

            foreach ($roles as $name => $data) {
                if ($this->entityManager->getRDBRepository('Role')->where(['name' => $name])->findOne()) {
                    continue;
                }

                $role = $this->entityManager->getNewEntity('Role');
                $role->set(['name' => $name, 'data' => (object) array_map(fn ($v) => is_array($v) ? (object) $v : $v, $data), 'fieldData' => (object) []]);
                $this->entityManager->saveEntity($role);
            }
        } catch (\Throwable $e) {
            // roles can always be made by hand in Administration → Roles
        }
    }
}
