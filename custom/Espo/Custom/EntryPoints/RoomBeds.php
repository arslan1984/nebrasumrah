<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\RoomOccupancy;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\EntityManager;

/**
 * ?entryPoint=roomBeds[&date=Y-m-d][&hotelId=..] -> beds in use per room for the room status screens.
 * One query for the day's bookings, then a sum per room (the old version asked the database twice for every room).
 */
class RoomBeds implements EntryPoint
{
    public function __construct(private EntityManager $em, private Acl $acl, private RoomService $rooms, private RoomOccupancy $occupancy) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CRoom', 'read')) {
            throw new Forbidden();
        }

        $today = (new \DateTime('now', new \DateTimeZone('Asia/Karachi')))->format('Y-m-d');
        $day = (string) $request->getQueryParam('date');

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $day)) {
            $day = $today;
        }

        if ($day === $today) {
            try {
                $this->occupancy->syncStored(); // keep the Status column the same as the bed count
            } catch (\Throwable $e) {
            }
        }

        $byRoom = [];
        $bookings = $this->em->getRDBRepository('CBooking')->where([
            'bookingStatus' => RoomService::ACTIVE_STATUSES, 'checkIn<=' => $day, 'checkOut>' => $day,
        ])->find();

        foreach ($bookings as $b) {
            foreach ($this->rooms->roomIdsOf($b) as $rid) {
                $byRoom[$rid][] = $b;
            }
        }

        $find = ['hotelId!=' => null];
        $hid = (string) $request->getQueryParam('hotelId');

        if ($hid !== '') {
            $find = ['hotelId' => $hid];
        }

        $out = [];

        foreach ($this->em->getRDBRepository('CRoom')->select(['id', 'bedCapacity', 'sharingType'])->where($find)->find() as $room) {
            $cap = max(0, (int) $room->get('bedCapacity'));
            $list = $byRoom[$room->getId()] ?? [];
            $u = 0;
            $kinds = [];

            foreach ($list as $b) {
                $k = (string) $b->get('sharingType');
                $kinds[$k] = true;
                $u += in_array($k, RoomService::BED_SHARING, true) ? max(1, (int) $b->get('pax')) : max(1, $cap);
            }

            $used = min($cap ?: $u, $u);
            $kind = count($kinds) === 1 ? (string) array_key_first($kinds) : '';

            $out[$room->getId()] = [
                'used' => $used, 'cap' => $cap, 'free' => max(0, $cap - $used),
                'kind' => $kind !== '' ? $kind : (count($kinds) > 1 ? 'Mixed' : ''),
                'sharing' => (string) $room->get('sharingType'),
            ];
        }

        $response->setHeader('Content-Type', 'application/json; charset=utf-8');
        $response->writeBody(json_encode(['date' => $day, 'rooms' => $out]));
    }
}
