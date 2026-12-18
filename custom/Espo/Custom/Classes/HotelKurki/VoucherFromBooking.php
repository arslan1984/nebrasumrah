<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\Utils\Metadata;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Fills a Travel Voucher (CHotelVoucher) from the reservation (CBooking) picked on it:
 * agent / company, family head, package, adults / children / infants, PAX, beds, guests,
 * and the first hotel line (hotel, city, dates, rooms, confirmation number).
 *
 * The voucher details of a booking (Company, Agent, Family Head, Package, PAX line) are
 * read from the booking notes, where the voucher scanner / portal importer saves them.
 */
class VoucherFromBooking
{
    public function __construct(private EntityManager $entityManager, private Metadata $metadata) {}

    /** Makkah / Madinah / Jeddah / Taif / Other from a hotel name or city. */
    public static function cityOf(string $text): string
    {
        if (preg_match('/madin|medin|madina|hamoud|nebras|burj\s*hak/i', $text)) {
            return 'Madinah';
        }

        if (preg_match('/makk|mecca|makka|masarat|wedam|white\s*lion|nada\s*hijra|khalil/i', $text)) {
            return 'Makkah';
        }

        if (preg_match('/jedd|jidd/i', $text)) {
            return 'Jeddah';
        }

        if (preg_match('/taif/i', $text)) {
            return 'Taif';
        }

        return $text === '' ? '' : 'Other';
    }

    private function line(string $notes, string $label): string
    {
        return preg_match('/^\s*' . $label . '\s*[:=]\s*(.+?)\s*$/mi', $notes, $m) ? trim($m[1]) : '';
    }

    /** Sets the voucher fields from its booking (does not save). */
    public function fill(Entity $voucher): void
    {
        $bookingId = (string) $voucher->get('bookingId');

        if ($bookingId === '') {
            return;
        }

        $booking = $this->entityManager->getEntityById('CBooking', $bookingId);

        if (!$booking) {
            return;
        }

        $changed = $voucher->isNew() || $voucher->isAttributeChanged('bookingId');

        $set = function (string $field, $value) use ($voucher, $changed): void {
            if ($value === null || $value === '' || $value === 0) {
                return;
            }

            if ($changed || !$voucher->get($field)) {
                $voucher->set($field, $value);
            }
        };

        $notes = (string) $booking->get('notes');

        $set('agentName', $this->line($notes, 'Company') ?: ($this->line($notes, 'Agent') ?: $this->line($notes, 'Customer')));

        $head = $this->line($notes, 'Family Head');

        if ($head === '' && $booking->get('guestId')) {
            $guest = $this->entityManager->getEntityById('CGuest', (string) $booking->get('guestId'));
            $head = $guest ? (string) $guest->get('name') : '';
        }

        $set('familyHead', $head);
        $set('manualNo', (string) $booking->get('voucherNo'));

        /* PAX line:  4 (A:4,C:0,I:0,Beds=4) */
        $paxLine = $this->line($notes, 'PAX');
        $adults = preg_match('/\bA\s*:\s*(\d+)/i', $paxLine, $m) ? (int) $m[1] : 0;
        $children = preg_match('/\bC\s*:\s*(\d+)/i', $paxLine, $m) ? (int) $m[1] : 0;
        $infants = preg_match('/\bI\s*:\s*(\d+)/i', $paxLine, $m) ? (int) $m[1] : 0;
        $beds = preg_match('/Beds\s*=\s*(\d+)/i', $paxLine, $m) ? (int) $m[1] : 0;
        $pax = $adults + $children + $infants;

        if ($pax === 0) {
            $pax = (int) $booking->get('pax');
            $adults = $pax;
        }

        if ($changed) {
            $voucher->set(['adults' => $adults, 'children' => $children, 'infants' => $infants]);
        }

        $set('pax', $pax);
        $set('beds', $beds ?: $pax);

        /* package: matched to our package list */
        $package = $this->line($notes, 'Package') ?: (string) $booking->get('package');
        $options = (array) $this->metadata->get(['entityDefs', 'CHotelVoucher', 'fields', 'packageName', 'options'], []);

        if ($package !== '' && (!$voucher->get('packageName'))) {
            foreach ($options as $option) {
                if ($option !== '' && (stripos($package, $option) !== false || stripos($option, $package) !== false)) {
                    $voucher->set('packageName', $option);

                    break;
                }
            }
        }

        /* guests, in serial order */
        if ($changed || !trim((string) $voucher->get('guestNames'))) {
            $names = [];

            try {
                $guests = $this->entityManager->getRDBRepository('CBooking')->getRelation($booking, 'guests')->order('serialNo')->find();

                foreach ($guests as $guest) {
                    $names[] = (string) $guest->get('name');
                }
            } catch (\Throwable $e) {
                // link not available
            }

            if (!$names && $booking->get('guestName')) {
                $names[] = (string) $booking->get('guestName');
            }

            if (!$names && $booking->get('guestId')) {
                $guest = $this->entityManager->getEntityById('CGuest', (string) $booking->get('guestId'));

                if ($guest) {
                    $names[] = (string) $guest->get('name');
                }
            }

            if ($names) {
                $voucher->set('guestNames', implode("\n", $names));
            }
        }

        /* mutamers table: passport number, name, gender, type, bed - in serial order */
        if ($changed || !trim((string) $voucher->get('mutamers'))) {
            $rows = [];

            try {
                $guests = $this->entityManager->getRDBRepository('CBooking')->getRelation($booking, 'guests')->order('serialNo')->find();

                foreach ($guests as $guest) {
                    $rows[] = [
                        'passport' => (string) $guest->get('passportNumber'),
                        'name' => (string) $guest->get('name'),
                        'gender' => (string) $guest->get('gender'),
                        'paxType' => (string) ($guest->get('paxType') ?: 'Adult'),
                        'bed' => (string) ($guest->get('bed') ?: 'Yes'),
                    ];
                }
            } catch (\Throwable $e) {
                // link not available
            }

            if (!$rows && $booking->get('guestId')) {
                $guest = $this->entityManager->getEntityById('CGuest', (string) $booking->get('guestId'));

                if ($guest) {
                    $rows[] = [
                        'passport' => (string) ($guest->get('passportNumber') ?: $booking->get('passportRef')),
                        'name' => (string) $guest->get('name'), 'gender' => (string) $guest->get('gender'),
                        'paxType' => 'Adult', 'bed' => 'Yes',
                    ];
                }
            }

            if ($rows) {
                $voucher->set('mutamers', json_encode($rows, JSON_UNESCAPED_UNICODE));
            }
        }

        foreach (['departureFlight', 'returnFlight', 'transporterName', 'transportDescription', 'transportType'] as $field) {
            $set($field, $booking->get($field === 'transportType' ? 'transporterType' : $field));
        }
    }

    /** Creates the first hotel line of a new voucher from its booking (our hotel, usually Madinah). */
    /** Every hotel row written in the booking notes ("## ACCOMMODATION" section of the scanned voucher). */
    public static function accommodationRows(string $notes): array
    {
        $rows = [];
        $in = false;

        foreach (preg_split('/\r\n|\r|\n/', $notes) as $line) {
            $line = trim($line);

            if (preg_match('/^##\s*(.*)$/', $line, $m)) {
                $in = (bool) preg_match('/accommodation|hotel/i', $m[1]);

                continue;
            }

            if (!$in || !preg_match('/^\d+\s*\|\s*(.+)$/', $line, $m)) {
                continue;
            }

            $row = [];

            foreach (explode(' | ', $m[1]) as $part) {
                $pair = explode(':', $part, 2);

                if (count($pair) === 2) {
                    $row[preg_replace('/[^a-z]/', '', strtolower($pair[0]))] = trim($pair[1]);
                }
            }

            $name = $row['hotelname'] ?? ($row['hotel'] ?? '');
            $in1 = self::parseDate($row['checkin'] ?? '');
            $out1 = self::parseDate($row['checkout'] ?? '');

            if ($in1 && $out1 && $out1 <= $in1 && !preg_match('/\\d{4}/', (string) ($row['checkout'] ?? ''))) {
                $out1 = date('Y-m-d', strtotime($out1 . ' +1 year'));
            }

            if ($name === '' || !$in1 || !$out1) {
                continue;
            }

            $meal = strtolower((string) ($row['mealplan'] ?? ($row['meal'] ?? '')));

            $rows[] = [
                'hotelName' => $name,
                'roomType' => (string) ($row['roomtype'] ?? ''),
                'confirmNo' => (string) ($row['confirmno'] ?? ($row['confirm'] ?? ($row['brn'] ?? ''))),
                'checkIn' => $in1,
                'checkOut' => $out1,
                'view' => (string) ($row['viewtype'] ?? ''),
                'meal' => str_contains($meal, 'b/b') || str_contains($meal, 'breakfast') ? 'BB'
                    : (str_contains($meal, 'h/b') || str_contains($meal, 'half') ? 'HB'
                    : (str_contains($meal, 'f/b') || str_contains($meal, 'full') ? 'FB' : 'RO')),
            ];
        }

        return $rows;
    }

    private static function parseDate(string $text): ?string
    {
        $text = trim($text);

        if ($text === '') {
            return null;
        }

        if (preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})/', $text, $m)) {
            return sprintf('%04d-%02d-%02d', $m[1], $m[2], $m[3]);
        }

        if (preg_match('/^(\d{1,2})[-\/. ](\d{1,2})[-\/. ](\d{4}|\d{2})(?!\d|:)/', $text, $m)) {
            return sprintf('%04d-%02d-%02d', strlen($m[3]) === 2 ? 2000 + (int) $m[3] : (int) $m[3], $m[2], $m[1]);
        }

        $months = ['jan' => 1, 'feb' => 2, 'mar' => 3, 'apr' => 4, 'may' => 5, 'jun' => 6, 'jul' => 7, 'aug' => 8, 'sep' => 9, 'oct' => 10, 'nov' => 11, 'dec' => 12];

        if (preg_match('/(\d{1,2})[-\/. ]*([A-Za-z]{3})[a-z]*(?:[-\/., ]\s*(\d{4}|\d{2})(?![\d:]))?/', $text, $m) && isset($months[strtolower($m[2])])) {
            $month = $months[strtolower($m[2])];
            $day = (int) $m[1];

            if (!empty($m[3])) {
                $year = strlen($m[3]) === 2 ? 2000 + (int) $m[3] : (int) $m[3];
            } else {
                /* the voucher shows no year (e.g. "26-Nov"): the next such date, up to two months back */
                $year = (int) date('Y');

                if (strtotime(sprintf('%04d-%02d-%02d', $year, $month, $day)) < strtotime('-60 days')) {
                    $year++;
                }
            }

            return checkdate($month, $day, $year) ? sprintf('%04d-%02d-%02d', $year, $month, $day) : null;
        }

        return null;
    }

    /** Creates the hotel lines of every hotel on the reservation (Makkah and Madinah, one line each). */
    private function createStaysFromNotes(Entity $voucher, array $rows): void
    {
        $known = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->find() as $h) {
            $known[] = $h;
        }

        $canon = fn(string $x) => preg_replace('/[^a-z0-9]/', '', strtolower($x));
        $made = [];

        foreach ($rows as $row) {
            $hotel = null;
            $want = $canon($row['hotelName']);

            foreach ($known as $h) {
                $c = $canon((string) $h->get('name'));

                if ($c !== '' && ($c === $want || str_contains($want, $c) || str_contains($c, $want))) {
                    $hotel = $h;
                    break;
                }
            }

            $city = self::cityOf(($hotel ? (string) $hotel->get('city') . ' ' : '') . $row['hotelName']);
            $made[] = [$row, $hotel, $city];
        }

        /* a hotel whose city is unknown is the other city of a Makkah / Madinah trip */
        foreach ($made as $i => [$row, $hotel, $city]) {
            if ($city === '') {
                $others = array_column(array_filter($made, fn($m, $k) => $k !== $i && $m[2] !== '', ARRAY_FILTER_USE_BOTH), 2);
                $city = in_array('Madinah', $others, true) && !in_array('Makkah', $others, true) ? 'Makkah'
                    : (in_array('Makkah', $others, true) && !in_array('Madinah', $others, true) ? 'Madinah' : '');
                $made[$i][2] = $city;
            }
        }

        foreach ($made as [$row, $hotel, $city]) {
            $y1 = (int) substr($row['checkIn'], 0, 4);
            $y2 = (int) substr($row['checkOut'], 0, 4);
            $now = (int) date('Y');

            if ($y1 < $now - 1 || $y1 > $now + 3 || $y2 < $now - 1 || $y2 > $now + 3 || strtotime($row['checkOut']) <= strtotime($row['checkIn'])) {
                continue;
            }

            $stay = $this->entityManager->getNewEntity('CVoucherStay');
            $stay->set([
                'voucherId' => $voucher->getId(),
                'hotelId' => $hotel ? $hotel->getId() : null,
                'name' => $hotel ? (string) $hotel->get('name') : $row['hotelName'],
                'city' => $city,
                'roomType' => $row['roomType'],
                'rooms' => 1,
                'meal' => $row['meal'],
                'view' => $row['view'] !== '' ? $row['view'] : 'No View',
                'confirmationNo' => $row['confirmNo'],
                'checkIn' => $row['checkIn'],
                'checkOut' => $row['checkOut'],
            ]);
            $this->entityManager->saveEntity($stay);
        }
    }

    public function createFirstStay(Entity $voucher): void
    {
        $bookingId = (string) $voucher->get('bookingId');

        if ($bookingId === '') {
            return;
        }

        $has = $this->entityManager->getRDBRepository('CVoucherStay')->where(['voucherId' => $voucher->getId()])->count();

        if ($has > 0) {
            return;
        }

        $booking = $this->entityManager->getEntityById('CBooking', $bookingId);

        if (!$booking || !$booking->get('checkIn') || !$booking->get('checkOut')) {
            return;
        }

        $listed = self::accommodationRows((string) $booking->get('notes'));

        if (count($listed) > 0) {
            $this->createStaysFromNotes($voucher, $listed);

            return;
        }

        $hotel = $booking->get('hotelId') ? $this->entityManager->getEntityById('CHotel', (string) $booking->get('hotelId')) : null;
        $hotelName = $hotel ? (string) $hotel->get('name') : '';

        $roomCount = 0;
        $roomType = '';

        try {
            foreach ($this->entityManager->getRDBRepository('CBooking')->getRelation($booking, 'rooms')->find() as $room) {
                $roomCount++;
                $roomType = $roomType ?: (string) $room->get('roomType');
            }
        } catch (\Throwable $e) {
            // link not available
        }

        $beds = (int) $voucher->get('beds') ?: (int) $booking->get('pax');
        $names = [1 => 'Single', 2 => 'Double', 3 => 'Triple', 4 => 'Quad', 5 => 'Quint'];
        $perRoom = max(1, $beds / max(1, $roomCount ?: 1));

        if ($roomType === '' || $roomType === 'Sharing') {
            $roomType = ($names[(int) round($perRoom)] ?? ((int) round($perRoom) . '-bed')) . ' Bed';
        }

        $city = '';

        if ($hotel) {
            $city = self::cityOf((string) $hotel->get('city') . ' ' . $hotelName);
        }

        $stay = $this->entityManager->getNewEntity('CVoucherStay');
        $stay->set([
            'voucherId' => $voucher->getId(),
            'hotelId' => $hotel ? $hotel->getId() : null,
            'name' => $hotelName ?: 'Hotel',
            'city' => $city,
            'roomType' => $roomType,
            'rooms' => max(1, $roomCount),
            'meal' => 'RO',
            'view' => 'Standard',
            'confirmationNo' => (string) $booking->get('confirmationNumber'),
            'checkIn' => $booking->get('checkIn'),
            'checkOut' => $booking->get('checkOut'),
            'rateSelling' => (float) $booking->get('rateSelling'),
            'rateBuying' => (float) $booking->get('rateBuying'),
        ]);

        $this->entityManager->saveEntity($stay);
    }

    /** The transport written on the booking (from the scanned voucher) becomes the first transport service. */
    public function createTransport(Entity $voucher): void
    {
        $booking = $voucher->get('bookingId') ? $this->entityManager->getEntityById('CBooking', (string) $voucher->get('bookingId')) : null;

        if (!$booking) {
            return;
        }

        $name = trim((string) $booking->get('transporterName'));
        $type = trim((string) $booking->get('transporterType'));
        $text = trim((string) $booking->get('transportDescription'));

        if ($name === '' && $type === '' && $text === '') {
            return;
        }

        if ($this->entityManager->getRDBRepository('CTransport')->where(['voucherId' => $voucher->getId()])->count() > 0) {
            return;
        }

        $t = strtolower($type);
        $vehicle = str_contains($t, 'suv') ? 'SUV'
            : (str_contains($t, 'bus') ? (str_contains($t, 'economy') ? 'Economy Bus' : (str_contains($t, 'vip') ? 'VIP Bus' : 'Bus'))
            : (str_contains($t, 'gmc') ? 'GMC'
            : (str_contains($t, 'coaster') ? 'Coaster'
            : (str_contains($t, 'van') || str_contains($t, 'hiace') ? 'Van (Hiace)'
            : (str_contains($t, 'car') ? 'Car' : 'Other')))));

        $service = stripos($text, 'ziarat') !== false
            ? (stripos($text, 'madin') !== false ? 'Ziarat Madinah' : 'Ziarat Makkah')
            : 'Other';

        $transport = $this->entityManager->getNewEntity('CTransport');
        $transport->set([
            'voucherId' => $voucher->getId(),
            'bookingId' => $booking->getId(),
            'vehicleType' => $vehicle,
            'serviceType' => $service,
            'supplierName' => $name,
            'description' => $text,
            'passengers' => (int) $voucher->get('pax'),
            'travelDate' => $booking->get('checkIn'),
            'status' => 'Confirmed',
        ]);

        $this->entityManager->saveEntity($transport);
    }
}
