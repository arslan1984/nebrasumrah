<?php

namespace Espo\Custom\EntryPoints;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\EntryPoint\EntryPoint;
use Espo\Core\Exceptions\Forbidden;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\ORM\EntityManager;

/**
 * Availability check used by the voucher form:
 *   ?entryPoint=hotelAvailability&hotel=<name>&hotelId=<id>&checkIn=Y-m-d&checkOut=Y-m-d&roomType=Double Bed&qty=2&voucher=<id to ignore>
 * JSON: ok (enough), free (units free on the tightest night), need, unit (rooms|beds), full dates, per night list, other-type summary.
 */
class HotelAvailability implements EntryPoint
{
    private const TYPE_MAP = ['Sharing Bed' => 'Sharing', 'Double Bed' => 'Double', 'Triple Bed' => 'Triple', 'Quad Bed' => 'Quad', 'Family Room' => 'Family Suite', 'Suite' => 'Family Suite'];

    public function __construct(private EntityManager $entityManager, private Acl $acl, private RoomService $rooms) {}

    public function run(Request $request, Response $response): void
    {
        if (!$this->acl->checkScope('CRoom', 'read')) {
            throw new Forbidden();
        }

        $in = (string) $request->getQueryParam('checkIn');
        $out = (string) $request->getQueryParam('checkOut');
        $qty = max(1, (int) $request->getQueryParam('qty'));
        $type = (string) $request->getQueryParam('roomType');
        $name = trim((string) $request->getQueryParam('hotel'));
        $hid = (string) $request->getQueryParam('hotelId');
        $result = fn(array $r) => $this->json($response, $r);

        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $in) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $out) || $out <= $in) {
            $result(['status' => 'info', 'message' => 'Enter the check-in and check-out dates first.']);

            return;
        }

        $hotel = $hid ? $this->entityManager->getEntityById('CHotel', $hid) : null;

        if (!$hotel && $name !== '') {
            $hotel = $this->entityManager->getRDBRepository('CHotel')->where(['name' => $name])->findOne();
        }

        if (!$hotel) {
            $result(['status' => 'info', 'message' => 'Choose a hotel from the list to check it (own / typed hotels have no rooms in the CRM).']);

            return;
        }

        $sep = [];
        $shr = [];

        foreach ($this->entityManager->getRDBRepository('CRoom')->where(['hotelId' => $hotel->getId()])->find() as $r) {
            if (in_array((string) $r->get('roomStatus'), ['Maintenance', 'Out of Order'], true)) {
                continue;
            }

            $row = ['id' => $r->getId(), 'type' => (string) $r->get('roomType'), 'beds' => max(1, (int) $r->get('bedCapacity'))];
            (string) $r->get('roomType') === 'Sharing' ? $shr[] = $row : $sep[] = $row;
        }

        if (!$sep && !$shr) {
            $result(['status' => 'info', 'message' => 'No rooms are set up for ' . $hotel->get('name') . ' in the CRM, so availability cannot be checked.']);

            return;
        }

        $nights = [];

        for ($d = $in; $d < $out; $d = date('Y-m-d', strtotime($d . ' +1 day'))) {
            $nights[] = $d;
        }

        $taken = [];
        $ignore = (string) $request->getQueryParam('voucher');

        foreach ($this->entityManager->getRDBRepository('CBooking')->where([
            'bookingStatus' => RoomService::ACTIVE_STATUSES, 'checkIn<' => $out, 'checkOut>' => $in,
        ])->find() as $b) {
            if ($ignore !== '' && (string) $b->get('voucherNo') === $ignore) {
                continue;
            }

            $bi = substr((string) $b->get('checkIn'), 0, 10);
            $bo = substr((string) $b->get('checkOut'), 0, 10);

            foreach ($this->rooms->roomIdsOf($b) as $rid) {
                foreach ($nights as $d) {
                    if ($d >= $bi && $d < $bo) {
                        $taken[$rid][$d] = true;
                    }
                }
            }
        }

        $free = function (array $list, ?string $only = null, bool $beds = false) use ($nights, $taken) {
            $per = [];

            foreach ($nights as $d) {
                $n = 0;

                foreach ($list as $r) {
                    if ($only !== null && $r['type'] !== $only) {
                        continue;
                    }

                    if (empty($taken[$r['id']][$d])) {
                        $n += $beds ? $r['beds'] : 1;
                    }
                }

                $per[$d] = $n;
            }

            return $per;
        };

        $share = (string) $request->getQueryParam('sharing');
        $bedsAsked = max(0, (int) $request->getQueryParam('beds'));
        $bedShare = in_array($share, ['Male Sharing', 'Female Sharing'], true);

        if ($bedShare) {
            $type = 'Sharing Bed'; // gender sharing is booked bed by bed in the sharing rooms
            $qty = $bedsAsked ?: $qty;
        }

        $sharing = $type === 'Sharing Bed';
        $mapped = self::TYPE_MAP[$type] ?? null;
        $pool = $sharing ? $shr : $sep;
        $per = $free($pool, $sharing ? null : $mapped, $sharing);

        if (!$sharing && $mapped && !array_filter($pool, fn($r) => $r['type'] === $mapped)) {
            $per = $free($pool); // that exact type is not set up: any separate room
            $mapped = null;
        }

        $min = $per ? min($per) : 0;
        $unit = $sharing ? 'beds' : 'rooms';
        $fullDays = array_keys(array_filter($per, fn($v) => $v <= 0));
        $short = array_keys(array_filter($per, fn($v) => $v < $qty));
        $d8 = fn($d) => date('d-M', strtotime($d));
        $label = $hotel->get('name') . ' · ' . ($type ?: ($sharing ? 'Sharing' : 'rooms'));

        if ($min >= $qty) {
            $status = 'ok';
            $msg = '✔ Available — ' . $min . ' ' . $unit . ' free on the tightest night (you need ' . $qty . ').' . ($share === 'Family' ? ' Family needs a whole empty room.' : ($bedShare ? ' ' . $share . ': ' . ($share === 'Male Sharing' ? 'men' : 'women') . ' only in these beds.' : ''));
        } elseif ($min > 0) {
            $status = 'warn';
            $msg = '⚠ Only ' . $min . ' ' . $unit . ' free on the tightest night, you need ' . $qty . '. Short on: ' . implode(', ', array_map($d8, array_slice($short, 0, 6))) . (count($short) > 6 ? ' …' : '') . '.';
        } else {
            $status = 'full';
            $msg = '✖ Not available — full on ' . implode(', ', array_map($d8, array_slice($fullDays, 0, 6))) . (count($fullDays) > 6 ? ' …' : '') . '.';
        }

        $other = $free($sharing ? $sep : $shr, null, !$sharing);

        $result([
            'status' => $status, 'message' => $msg, 'label' => $label, 'free' => $min, 'need' => $qty, 'unit' => $unit, 'nights' => count($nights),
            'other' => ($sharing ? 'Separate rooms' : 'Sharing beds') . ' free on the tightest night: ' . ($other ? min($other) : 0),
            'perNight' => $per,
        ]);
    }

    private function json(Response $response, array $data): void
    {
        $response->setHeader('Content-Type', 'application/json; charset=utf-8');
        $response->writeBody(json_encode($data, JSON_UNESCAPED_UNICODE));
    }
}
