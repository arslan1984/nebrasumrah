<?php

namespace Espo\Custom\Controllers;

use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\InjectableFactory;
use Espo\Custom\Classes\HotelKurki\PortalImporter;
use Espo\Custom\Classes\HotelKurki\RoomService;
use Espo\Custom\Classes\HotelKurki\Sequence;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Hotel Kurki - voucher scanner (EspoCRM 9.x)
 *
 * What changed compared with the old version:
 *  - Header matching ignores spaces/punctuation ("Check In" = "CheckIn" = "check-in").
 *  - Voucher summary is parsed here ONCE and sent to the browser (the browser no longer guesses).
 *  - Status is no longer swallowing the whole page (this made bookings "Cancelled" by mistake).
 *  - EVERY table on the voucher is returned and saved (known or unknown columns), nothing is dropped.
 *  - Extra passenger columns are saved to the guest (matching fields, plus description).
 *  - A guest with a passport number that is not found is created (old code merged him with a same-name guest).
 *  - All passengers are linked to the booking if the booking has a guests link.
 *  - Save runs in a transaction; bookingNumber is re-read after save.
 *  - Business errors return HTTP 200 + success:false + message so the dashlet can show the real reason.
 */
class VoucherScan
{
    /** Automatic times for every booking (change here if the hotel rules change). */
    private const DEFAULT_CHECK_IN_TIME = '14:00';   // 2 PM
    private const DEFAULT_CHECK_OUT_TIME = '12:00';  // 12 noon

    private const ALLOWED_HOSTS = [
        'www.nebraspk.com',
        'crm.skypass.pk',
    ];

    /** Labels of the voucher header block (regex, colon/equals required after the label). */
    private const LABELS = [
        'voucherNo'     => 'Voucher\s*(?:No\.?|Number|#)',
        'voucherDate'   => 'Voucher\s*Date',
        'status'        => '(?:Voucher\s*|Booking\s*)?Status',
        'company'       => 'Company(?:\s*Name)?',
        'customer'      => 'Customer(?:\s*Name)?',
        'familyHead'    => 'Family\s*Head',
        'package'       => 'Package(?:\s*Name)?',
        'pax'           => 'PAX',
        'contactNumber' => '(?:Contact|Mobile|Phone|Cell)(?:\s*(?:No\.?|Number))?',
        'agent'         => 'Agent(?:\s*Name)?',
        'email'         => 'E-?mail',
        'remarks'       => 'Remarks?',
    ];

    /** canonical label => summary key (used for line pairs and key/value tables). */
    private const LABEL_MAP = [
        'voucherno' => 'voucherNo', 'vouchernumber' => 'voucherNo',
        'voucherdate' => 'voucherDate',
        'status' => 'status', 'voucherstatus' => 'status', 'bookingstatus' => 'status',
        'company' => 'company', 'companyname' => 'company',
        'customer' => 'customer', 'customername' => 'customer',
        'familyhead' => 'familyHead',
        'package' => 'package', 'packagename' => 'package',
        'pax' => 'pax',
        'contact' => 'contactNumber', 'contactno' => 'contactNumber', 'contactnumber' => 'contactNumber',
        'mobile' => 'contactNumber', 'mobileno' => 'contactNumber', 'phone' => 'contactNumber',
        'agent' => 'agent', 'agentname' => 'agent',
        'email' => 'email',
        'remarks' => 'remarks', 'remark' => 'remarks',
    ];

    /** canonical column names used to recognise a header row. */
    private const KNOWN_HEADERS = [
        'sno', 'sr', 'srno',
        'passport', 'passportno', 'passportnumber', 'mutamername', 'passengername', 'name', 'gender', 'sex', 'g',
        'pax', 'paxtype', 'bed', 'groupno', 'group', 'visa', 'visastatus', 'ticket', 'ticketno', 'pnr',
        'hotelname', 'hotel', 'roomtype', 'checkin', 'checkout', 'checkindate', 'checkoutdate', 'nights',
        'brn', 'confirm', 'confirmno', 'confirmation', 'viewtype', 'mealplan', 'city',
        'type', 'route', 'routedescription', 'description', 'service', 'servicetype',
        'traveldate', 'servicedate', 'transportertype', 'transporter', 'transportername', 'transportcompany', 'transporttype', 'vehicletype',
        'flight', 'flightno', 'sector', 'flightsector', 'departure', 'arrival', 'dep', 'arr',
    ];

    public function __construct(
        private EntityManager $entityManager,
        private Acl $acl,
        private Sequence $sequence,
        private RoomService $roomService,
        private InjectableFactory $injectableFactory
    ) {}

    /* =========================================================
     * ACTIONS
     * ========================================================= */

    public function postActionScan(Request $request, Response $response): array
    {
        $url = $this->getUrl($request);

        if ($url === '') {
            // a PDF sent from the computer: look for the voucher link inside it
            $pdf = $this->getPdf($request);

            if ($pdf !== '') {
                $url = (string) $this->urlFromPdf($pdf);

                if ($url === '') {
                    return $this->fail('No voucher link was found inside this PDF. Take a screenshot of the voucher QR code and press Ctrl+V, or save the voucher as an image.');
                }
            }
        }

        if ($url === '') {
            return $this->fail('Voucher URL is required.');
        }

        $result = $this->readVoucher($url);

        if ($result['success']) {
            // the next confirmation number in sequence (shown on the scan screen)
            $result['nextConfirmation'] = $this->sequence->peekConfirmation();
        }

        return $result;
    }

    public function postActionSave(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CBooking', 'create')) {
            throw new Forbidden('You have no permission to create bookings.');
        }

        $url = $this->getUrl($request);

        if ($url === '') {
            return $this->fail('Voucher URL is required.');
        }

        $voucher = $this->readVoucher($url);

        if (!$voucher['success']) {
            return $voucher;
        }

        try {
            return $this->saveVoucher($voucher, $url, $this->getChoice($request));
        } catch (\Throwable $e) {
            return $this->fail('Save failed: ' . $e->getMessage());
        }
    }

    /* =========================================================
     * SAVE
     * ========================================================= */

    /* =========================================================
     * AUTOMATIC IMPORT (portal -> Hotel Kurki)
     * ========================================================= */

    /** Dashboard card: state of the automatic importer. */
    public function getActionImportStatus(Request $request, Response $response): array
    {
        return $this->injectableFactory->create(PortalImporter::class)->status();
    }

    /** "Run now" button: checks the portal immediately. */
    public function postActionImportNow(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CBooking', 'create')) {
            throw new Forbidden('You have no permission to create bookings.');
        }

        return $this->injectableFactory->create(PortalImporter::class)->run(true);
    }

    /**
     * Used by the importer: reads the voucher at $url and saves it as a booking.
     * The hotel is the CRM hotel named in crmHotelName, or the one that matches the voucher.
     */
    public function importUrl(string $url, string $expectedVoucherNo = '', string $crmHotelName = '', string $hotelKeyword = '', string $html = '', bool $autoAssignRooms = false): array
    {
        $voucher = $this->readVoucher($url, $html);

        if (!$voucher['success']) {
            return $voucher;
        }

        if ($voucher['summary']['voucherNo'] === '' && $expectedVoucherNo !== '') {
            $voucher['summary']['voucherNo'] = $expectedVoucherNo;
        }

        $accommodations = $this->normalizeAccommodations($this->collect($voucher['tables'], 'accommodation'));
        $hotel = $this->findCrmHotel($accommodations, $crmHotelName);

        $choice = [
            'hotelId' => $hotel ? $hotel->getId() : '',
            'stayKeyword' => $hotelKeyword,
            'autoAssignRooms' => $autoAssignRooms,
        ];

        try {
            return $this->saveVoucher($voucher, $url, $choice) + ['hotelMatched' => $hotel !== null];
        } catch (\Throwable $e) {
            return $this->fail('Save failed: ' . $e->getMessage());
        }
    }

    private function findCrmHotel(array $accommodations, string $crmHotelName): ?Entity
    {
        $hotels = [];

        foreach ($this->entityManager->getRDBRepository('CHotel')->find() as $hotel) {
            $hotels[] = $hotel;
        }

        $wanted = $this->canon($crmHotelName);

        if ($wanted !== '') {
            foreach ($hotels as $hotel) {
                $c = $this->canon((string) $hotel->get('name'));

                if ($c !== '' && ($c === $wanted || str_contains($c, $wanted) || str_contains($wanted, $c))) {
                    return $hotel;
                }
            }
        }

        // otherwise: a CRM hotel whose name appears in the hotel names written on the voucher
        $voucherNames = [];

        foreach ($accommodations as $a) {
            $v = $this->canon((string) $a['hotelName']);

            if ($v !== '') {
                $voucherNames[] = $v;
            }
        }

        foreach ($hotels as $hotel) {
            $c = $this->canon((string) $hotel->get('name'));

            if ($c === '') {
                continue;
            }

            foreach ($voucherNames as $v) {
                if ($v === $c || str_contains($v, $c) || str_contains($c, $v)) {
                    return $hotel;
                }
            }
        }

        return null;
    }

    private function saveVoucher(array $voucher, string $url, array $choice = []): array
    {
        $summary = $voucher['summary'];
        $tables = $voucher['tables'];

        $mutamers = $this->normalizeMutamers($this->collect($tables, 'mutamers'));

        /* accommodation-only voucher: no passenger rows, only the family head at the top (no visa / transport / flight) -> the family head is the guest */
        if (!$mutamers && trim((string) ($summary['familyHead'] ?? '')) !== '' && $this->collect($tables, 'accommodation')) {
            $mutamers[] = [
                'name' => trim((string) $summary['familyHead']), 'passport' => '', 'gender' => '', 'pax' => '', 'bed' => '', 'groupNo' => '',
                'visa' => '', 'ticket' => '', 'pnr' => '',
                'extra' => ['Note' => 'ACCOMMODATION ONLY - PASSENGER LIST NOT ON VOUCHER'],
            ];
        }

        if (!$mutamers) {
            return $this->fail($this->describeProblem($voucher));
        }

        $accommodations = $this->normalizeAccommodations($this->collect($tables, 'accommodation'));
        $transport = $this->transportRows($tables, $voucher['lines'] ?? []);
        $flights = $this->normalizeFlights($tables);

        $voucherNo = (string) $summary['voucherNo'];

        /* duplicate check */
        if ($voucherNo !== '') {
            $existing = $this->entityManager
                ->getRDBRepository('CBooking')
                ->where(['voucherNo' => $voucherNo])
                ->findOne();

            if ($existing) {
                if (!empty($choice['update'])) {
                    return $this->updateExisting(
                        $existing,
                        $summary,
                        $tables,
                        $flights,
                        $transport,
                        $voucher['finalUrl'] ?: $url,
                        $voucherNo
                    );
                }

                return [
                    'success' => true,
                    'alreadyExists' => true,
                    'message' => 'This voucher is already saved in CBooking.',
                    'bookingId' => $existing->getId(),
                    'bookingNumber' => $existing->get('bookingNumber'),
                    'voucherNo' => $voucherNo,
                ];
            }
        }

        /* hotel / dates / rooms chosen on the scan screen (falls back to voucher data) */
        $hotel = null;

        if (($choice['hotelId'] ?? '') !== '') {
            $hotel = $this->entityManager->getEntityById('CHotel', (string) $choice['hotelId']);

            if (!$hotel) {
                return $this->fail('The selected hotel was not found.');
            }
        }

        // the stay of "your" hotel on the voucher (a keyword wins over the CRM hotel name)
        $stayName = trim((string) ($choice['stayKeyword'] ?? ''));

        if ($stayName === '' && $hotel) {
            $stayName = (string) $hotel->get('name');
        }

        $stay = $stayName !== '' ? $this->stayForHotel($accommodations, $stayName) : null;

        $checkIn = $this->parseVoucherDate((string) ($choice['checkIn'] ?? ''))
            ?? ($stay['checkIn'] ?? null)
            ?? $this->getOverallDate($accommodations, 'checkIn', false);

        $checkOut = $this->parseVoucherDate((string) ($choice['checkOut'] ?? ''))
            ?? ($stay['checkOut'] ?? null)
            ?? $this->getOverallDate($accommodations, 'checkOut', true);

        if ($checkIn && $checkOut && $checkOut < $checkIn) {
            return $this->fail('Check-out date is before check-in date.');
        }

        $nights = $this->calculateNights($checkIn, $checkOut);

        $confirmation = $this->sequence->prepareConfirmation((string) ($choice['confirmationNumber'] ?? ''));

        $checkInTime = $this->extractTime((string) ($choice['checkInTime'] ?? '')) ?: self::DEFAULT_CHECK_IN_TIME;
        $checkOutTime = $this->extractTime((string) ($choice['checkOutTime'] ?? '')) ?: self::DEFAULT_CHECK_OUT_TIME;

        $rooms = [];

        foreach ((array) ($choice['roomIds'] ?? []) as $roomId) {
            $room = $this->entityManager->getEntityById('CRoom', (string) $roomId);

            if ($room) {
                $rooms[] = $room;
            }
        }

        $pax = (int) $summary['pax'];
        if ($pax < 1) {
            $pax = count($mutamers);
        }

        $maleCount = 0;
        $femaleCount = 0;
        foreach ($mutamers as $m) {
            if ($m['gender'] === 'Male') {
                $maleCount++;
            } elseif ($m['gender'] === 'Female') {
                $femaleCount++;
            }
        }

        $sharingType = $this->determineSharingType($accommodations, $maleCount, $femaleCount);

        $bedsNeeded = (int) ($summary['beds'] !== '' ? $summary['beds'] : count($mutamers));

        if ($bedsNeeded < 1) {
            $bedsNeeded = count($mutamers);
        }

        /* automatic import: give the booking free rooms of the hotel for these dates (they are then locked for others) */
        $autoPicked = false;

        if (!$rooms && !empty($choice['autoAssignRooms']) && $hotel && $checkIn && $checkOut) {
            $autoPicked = true;
            $rooms =$this->roomService->suggest($hotel->getId(), $checkIn, $checkOut, $bedsNeeded, $sharingType);
        }

        $roomCapacity = 0;

        foreach ($rooms as $r) {
            $roomCapacity += (int) $r->get('bedCapacity');
        }

        $bedsAssign = (string) ($rooms && $roomCapacity > 0 ? min($bedsNeeded, $roomCapacity) : $bedsNeeded);

        $bedsChoice = trim((string) ($choice['bedsAssign'] ?? ''));

        if ($bedsChoice !== '' && ctype_digit($bedsChoice)) {
            $bedsAssign = (string) (int) $bedsChoice;
        }

        $bookingStatus = $this->determineBookingStatus((string) $summary['status'], $checkIn, $checkOut);

        /* a room that is already booked for these dates cannot be given again */
        if ($rooms && in_array($bookingStatus, RoomService::ACTIVE_STATUSES, true)) {
            /* rooms picked automatically were just checked as free (or half-full with the same gender), so only rooms chosen by hand are re-checked; the pax is passed so a shared room with spare beds is not refused */
            $conflict = $autoPicked ? null : $this->roomService->findConflict(
                array_map(fn($r) => $r->getId(), $rooms),
                $checkIn,
                $checkOut,
                null,
                $sharingType,
                $bedsNeeded
            );

            if ($conflict !== null) {
                return $this->fail($conflict);
            }
        }

        $this->putFamilyHeadFirst($mutamers, (string) $summary['familyHead']);

        $sector = $this->buildSector($flights);
        $notes = $this->buildNotes($summary, $tables, $voucher['finalUrl'] ?: $url);

        $assigned = [];

        if ($hotel) {
            $assigned[] = 'Hotel: ' . $hotel->get('name');
        }

        if ($confirmation !== '') {
            $assigned[] = 'Confirmation #: ' . $confirmation;
        }

        if ($checkIn) {
            $assigned[] = 'Check-in: ' . $checkIn . ($checkInTime !== '' ? ' ' . $checkInTime : '');
        }

        if ($checkOut) {
            $assigned[] = 'Check-out: ' . $checkOut . ($checkOutTime !== '' ? ' ' . $checkOutTime : '');
        }

        if ($rooms) {
            $assigned[] = 'Rooms: ' . implode(', ', array_map(fn($r) => (string) $r->get('roomNumber'), $rooms));
        }

        if ($assigned) {
            $notes = "ASSIGNMENT\n" . implode("\n", $assigned) . "\n\n" . $notes;
        }

        $tm = $this->entityManager->getTransactionManager();
        $tm->start();

        try {
            $primaryGuest = null;
            $guests = [];
            $created = 0;
            $updated = 0;

            foreach ($mutamers as $index => $mutamer) {
                $guest = $this->findOrCreateGuest($mutamer, $index + 1, $voucherNo, $created, $updated);
                $guests[] = $guest;

                if ($primaryGuest === null) {
                    $primaryGuest = $guest; // family head is first
                }
            }

            $booking = $this->entityManager->getNewEntity('CBooking');

            $booking->set('name', $voucherNo !== '' ? $voucherNo : 'Voucher Booking');

            if ($voucherNo !== '') {
                $booking->set('voucherNo', mb_substr($voucherNo, 0, 100));
            }
            if ($primaryGuest) {
                $booking->set('guestId', $primaryGuest->getId());
            }
            if ($checkIn !== null) {
                $booking->set('checkIn', $checkIn);
            }
            if ($checkOut !== null) {
                $booking->set('checkOut', $checkOut);
            }

            $booking->set('nights', $nights);
            $booking->set('pax', $pax);
            $booking->set('guestCount', count($mutamers));
            $booking->set('package', mb_substr((string) $summary['package'], 0, 100));
            $booking->set('passportRef', mb_substr($this->firstPassengerPassport($mutamers), 0, 100));
            $booking->set('sharingType', $sharingType);
            $booking->set('bedsAssign', $bedsAssign);
            $booking->set('bookingStatus', $bookingStatus);
            $booking->set('paymentStatus', 'Unpaid');
            $booking->set('amountPaid', 0);
            $booking->set('sector', mb_substr($sector, 0, 100));
            $booking->set('notes', $notes);

            if ($hotel) {
                $booking->set('hotelId', $hotel->getId());
            }

            if ($confirmation !== '') {
                $booking->set('confirmationNumber', mb_substr($confirmation, 0, 100));
            }

            if ($checkInTime !== '') {
                $booking->set('checkInTime', $checkInTime);
            }

            if ($checkOutTime !== '') {
                $booking->set('checkOutTime', $checkOutTime);
            }

            if ($rooms) {
                // "room" is a single link: first room. All rooms go to the "rooms" many-to-many link (if created) and to Notes.
                $booking->set('roomId', $rooms[0]->getId());

                $this->setIfExists(
                    $booking,
                    'roomNumbers',
                    implode(', ', array_map(fn($r) => (string) $r->get('roomNumber'), $rooms))
                );

                $rate = 0.0;
                $currency = '';

                foreach ($rooms as $room) {
                    $rate += (float) $room->get('roomRate');

                    if ($currency === '') {
                        $currency = (string) $room->get('roomRateCurrency');
                    }
                }

                if ($rate > 0) {
                    $booking->set('roomRate', $rate);

                    if ($currency !== '') {
                        foreach (['roomRate', 'totalAmount', 'balance', 'amountPaid'] as $money) {
                            $booking->set($money . 'Currency', $currency);
                        }
                    }

                    if ($nights > 0) {
                        $booking->set('totalAmount', $rate * $nights);
                        $booking->set('balance', $rate * $nights);
                    }
                }
            }

            if ($summary['contactNumber'] !== '') {
                $booking->set('contactNumber', mb_substr((string) $summary['contactNumber'], 0, 100));
            }

            /*
             * OPTIONAL fields: filled only if you created a field with this exact name
             * on CBooking in Entity Manager. Everything is also in "notes" anyway.
             */
            $this->setIfExists($booking, 'voucherDate', $summary['voucherDateIso'] ?: $summary['voucherDate']);
            $this->setIfExists($booking, 'voucherStatus', $summary['status']);
            $this->setIfExists($booking, 'company', $summary['company']);
            $this->setIfExists($booking, 'customer', $summary['customer']);
            $this->setIfExists($booking, 'familyHead', $summary['familyHead']);
            $this->setIfExists($booking, 'agent', $summary['agent']);
            $this->setIfExists($booking, 'email', $summary['email']);
            $this->setIfExists($booking, 'remarks', $summary['remarks']);
            $this->setIfExists($booking, 'voucherUrl', $voucher['finalUrl'] ?: $url);
            $this->setIfExists($booking, 'hotelName', $this->joinUnique($accommodations, 'hotelName'));
            $this->setIfExists($booking, 'roomType', $this->joinUnique($accommodations, 'roomType'));
            $this->setIfExists($booking, 'mealPlan', $this->joinUnique($accommodations, 'mealPlan'));
            $this->setIfExists($booking, 'viewType', $this->joinUnique($accommodations, 'viewType'));
            $this->setIfExists($booking, 'brn', $this->joinUnique($accommodations, 'brn'));
            $this->setIfExists($booking, 'confirmationNo', $this->joinUnique($accommodations, 'confirmNo'));
            $this->setIfExists($booking, 'departureFlight', $this->flightText($flights, false));
            $this->setIfExists($booking, 'returnFlight', $this->flightText($flights, true));
            $this->setIfExists($booking, 'transportDescription', $this->transportText($transport));
            $this->setIfExists($booking, 'transporterType', $this->joinUnique($transport, 'type'));
            $this->setIfExists($booking, 'transporterName', $this->joinUnique($transport, 'name'));
            $this->setIfExists($booking, 'accommodationDetails', $this->accommodationText($accommodations));
            $this->setIfExists($booking, 'mutamersList', $this->mutamersText($mutamers));

            // text used by the list search: every passenger, passport, hotel, room, voucher
            $searchKeys = [];

            foreach ($mutamers as $m) {
                $searchKeys[] = trim($m['name'] . ' ' . $m['passport']);
            }

            $searchKeys[] = $voucherNo;

            if ($hotel) {
                $searchKeys[] = (string) $hotel->get('name');
            }

            foreach ($rooms as $r) {
                $searchKeys[] = (string) $r->get('roomNumber');
            }

            $this->setIfExists($booking, 'searchKeys', implode(' | ', array_filter($searchKeys, fn($v) => trim((string) $v) !== '')));

            /* rooms the importer picked itself were just checked for availability (shared rooms included) */
            $this->entityManager->saveEntity($booking, $autoPicked ? ['hkAutoRooms' => true] : []);

            $this->linkGuests($booking, $guests);
            $this->linkRooms($booking, $rooms);
            $this->roomService->refresh(array_map(fn($r) => $r->getId(), $rooms));

            $tm->commit();
        } catch (\Throwable $e) {
            $tm->rollback();

            throw $e;
        }

        /* re-read so auto-number fields (bookingNumber) are filled */
        $saved = $this->entityManager->getEntityById('CBooking', $booking->getId()) ?? $booking;

        return [
            'success' => true,
            'alreadyExists' => false,
            'message' => 'Saved Successfully',
            'bookingId' => $saved->getId(),
            'bookingNumber' => $saved->get('bookingNumber'),
            'voucherNo' => $voucherNo,
            'guestId' => $primaryGuest ? $primaryGuest->getId() : null,
            'guestCount' => count($mutamers),
            'guestsCreated' => $created,
            'guestsUpdated' => $updated,
            'guestCreated' => $created,
            'guestExisting' => $updated,
            'maleCount' => $maleCount,
            'femaleCount' => $femaleCount,
            'pax' => $pax,
            'sharingType' => $sharingType,
            'bedsAssign' => $bedsAssign,
            'checkIn' => $checkIn,
            'checkOut' => $checkOut,
            'nights' => $nights,
            'bookingStatus' => $bookingStatus,
            'package' => $summary['package'],
            'sector' => $sector,
            'hotelId' => $hotel ? $hotel->getId() : null,
            'confirmationNumber' => $confirmation,
            'roomNumbers' => array_map(fn($r) => (string) $r->get('roomNumber'), $rooms),
            'counts' => [
                'guests' => count($mutamers),
                'accommodation' => count($accommodations),
                'transport' => count($transport),
                'flights' => count($flights),
                'tables' => count($tables),
            ],
        ];
    }

    /* =========================================================
     * GUESTS
     * ========================================================= */

private function findOrCreateGuest(
    array $mutamer,
    int $serialNo,
    string $voucherNo,
    int &$created,
    int &$updated
): Entity {
    $passport = trim((string) $mutamer['passport']);
    $name = trim((string) $mutamer['name']);

    if ($name === '') {
        $name = $passport;
    }

    $repository = $this->entityManager->getRDBRepository('CGuest');
    $guest = null;

    if ($passport !== '') {
        // Passport remains the primary identity for matching guests.
        $guest = $repository
            ->where(['passportNumber' => $passport])
            ->findOne();
    } else {
        $guest = $repository
            ->where(['name' => $name])
            ->findOne();
    }

    $isNew = !$guest;

    if ($isNew) {
        $guest = $this->entityManager->getNewEntity('CGuest');
    }

    $guest->set('name', $name);

    // Preserve the existing serial number for previously saved guests.
    if ($isNew || !$guest->get('serialNo')) {
        $guest->set(
            'serialNo',
            $this->sequence->nextGuestSerial()
        );
    }

    if ($passport !== '') {
        $guest->set('passportNumber', $passport);
    }

    /*
     * Record the voucher number for every passenger.
     * Preserve all previous voucher references and avoid duplicates.
     */
    if ($voucherNo !== '' && $guest->hasAttribute('voucherNumbers')) {
        $existingVoucherNumbers = (string) $guest->get('voucherNumbers');

        $voucherList = preg_split(
            '/[\r\n,;]+/',
            $existingVoucherNumbers
        ) ?: [];

        $voucherList[] = trim($voucherNo);

        $uniqueVoucherNumbers = [];
        $seenVoucherNumbers = [];

        foreach ($voucherList as $existingVoucher) {
            $existingVoucher = trim($existingVoucher);

            if ($existingVoucher === '') {
                continue;
            }

            $key = mb_strtolower($existingVoucher);

            if (isset($seenVoucherNumbers[$key])) {
                continue;
            }

            $seenVoucherNumbers[$key] = true;
            $uniqueVoucherNumbers[] = $existingVoucher;
        }

        $guest->set(
            'voucherNumbers',
            implode("\n", $uniqueVoucherNumbers)
        );
    }

    // Preserve the existing passenger field mapping.
    $map = [
        'gender' => $mutamer['gender'],
        'paxType' => $this->normalizePaxType(
            (string) $mutamer['pax']
        ),
        'bed' => $this->normalizeYesNo(
            (string) $mutamer['bed']
        ),
        'groupNo' => trim((string) $mutamer['groupNo']),
        'visaStatus' => $this->normalizeYesNo(
            (string) $mutamer['visa']
        ),
        'ticketNumber' => trim((string) $mutamer['ticket']),
        'pnr' => trim((string) $mutamer['pnr']),
    ];

    foreach ($map as $attribute => $value) {
        if ($value !== '' && $value !== null) {
            $guest->set($attribute, $value);
        }
    }

    // Preserve additional passenger columns from the voucher.
    $extraLines = [];

    foreach ($mutamer['extra'] as $label => $value) {
        $extraLines[] = $label . ': ' . $value;

        $wanted = $this->canon((string) $label);

        if ($wanted === 'dob') {
            $wanted = 'dateofbirth';
        }

        foreach ($guest->getAttributeList() as $attribute) {
            if (in_array(
                $attribute,
                ['id', 'name', 'deleted'],
                true
            )) {
                continue;
            }

            if ($this->canon($attribute) === $wanted) {
                $this->setIfExists($guest, $attribute, $value);
                break;
            }
        }
    }

    if ($extraLines && $guest->hasAttribute('description')) {
        $line = ($voucherNo !== ''
            ? 'Voucher ' . $voucherNo . ' - '
            : '') . implode('; ', $extraLines);

        $current = trim((string) $guest->get('description'));

        if (!str_contains($current, $line)) {
            $guest->set(
                'description',
                $current === ''
                    ? $line
                    : $current . "\n" . $line
            );
        }
    }

    $this->entityManager->saveEntity($guest);

    if ($isNew) {
        $created++;
    } else {
        $updated++;
    }

    return $guest;
 }

    /** Link all passengers to the booking when the booking has a to-many link to guests. */
    private function linkGuests(Entity $booking, array $guests): void
    {
        foreach (['guests', 'mutamers', 'passengers', 'cGuests'] as $link) {
            if (!$booking->hasRelation($link)) {
                continue;
            }

            if (!in_array($booking->getRelationType($link), ['manyMany', 'hasMany'], true)) {
                continue;
            }

            $relation = $this->entityManager->getRDBRepository('CBooking')->getRelation($booking, $link);

            foreach ($guests as $guest) {
                try {
                    $relation->relate($guest);
                } catch (\Throwable $e) {
                    // already related
                }
            }

            return;
        }
    }

    /* =========================================================
     * READ VOUCHER
     * ========================================================= */

    private function readVoucher(string $url, string $html = ''): array
    {
        $scheme = strtolower((string) (parse_url($url, PHP_URL_SCHEME) ?? ''));
        $host = strtolower((string) (parse_url($url, PHP_URL_HOST) ?? ''));

        if (!in_array($scheme, ['http', 'https'], true)) {
            return $this->fail('Voucher URL must start with http:// or https://');
        }

        if (!in_array($host, self::ALLOWED_HOSTS, true)) {
            return $this->fail('Voucher URL host is not allowed.');
        }

        if ($html === '') {
            $curl = curl_init($url);

            curl_setopt_array($curl, [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => true,
                CURLOPT_MAXREDIRS => 5,
                CURLOPT_CONNECTTIMEOUT => 15,
                CURLOPT_TIMEOUT => 30,
                CURLOPT_ENCODING => '',
                CURLOPT_USERAGENT => 'Mozilla/5.0 (compatible; Hotel-Kurki-Voucher-Scanner/2.0)',
                CURLOPT_HTTPHEADER => [
                    'Accept: text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                ],
            ]);

            $html = curl_exec($curl);
            $curlError = curl_error($curl);
            $httpCode = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
            $finalUrl = (string) curl_getinfo($curl, CURLINFO_EFFECTIVE_URL);
            curl_close($curl);

            if ($html === false || $curlError !== '') {
                return $this->fail('Could not fetch voucher: ' . ($curlError ?: 'Unknown cURL error'));
            }
        } else {
            // the page was already downloaded with the portal session (automatic import)
            $httpCode = 200;
            $finalUrl = $url;
        }

        $finalHost = strtolower((string) (parse_url($finalUrl ?: $url, PHP_URL_HOST) ?? ''));

        if (!in_array($finalHost, self::ALLOWED_HOSTS, true)) {
            return $this->fail('Voucher redirected to a host that is not allowed.');
        }

        if ($httpCode < 200 || $httpCode >= 400) {
            return $this->fail('Voucher server returned HTTP ' . $httpCode . '.');
        }

        $document = new \DOMDocument();
        $previous = libxml_use_internal_errors(true);
        $document->loadHTML('<?xml encoding="UTF-8">' . $html);
        libxml_clear_errors();
        libxml_use_internal_errors($previous);

        $this->removeNoise($document);

        $title = '';
        $titleNodes = $document->getElementsByTagName('title');
        if ($titleNodes->length > 0) {
            $title = $this->clean($titleNodes->item(0)->textContent);
        }

        /* keep line breaks inside table cells as spaces, otherwise date and time get glued together */
        $this->spaceOutCells($document);

        /* tables first (before we add line breaks to the DOM) */
        $tables = $this->parseTables($document);

        $this->prepareDomForText($document);

        $body = $document->getElementsByTagName('body');
        $raw = $body->length > 0 ? $body->item(0)->textContent : strip_tags($html);

        $lines = [];
        foreach (preg_split('/\R/u', (string) $raw) ?: [] as $line) {
            $line = $this->clean($line);
            if ($line !== '') {
                $lines[] = $line;
            }
        }

        $text = implode(' ', $lines);

        $summary = $this->extractSummary($text, $lines, $tables);

        $counts = [];
        foreach ($tables as $t) {
            $counts[$t['type']] = ($counts[$t['type']] ?? 0) + count($t['rows']);
        }

        return [
            'success' => true,
            'url' => $url,
            'finalUrl' => $finalUrl ?: $url,
            'host' => $finalHost,
            'httpCode' => $httpCode,
            'htmlLength' => strlen($html),
            'title' => $title,
            'text' => $text,
            'lines' => $lines,
            'summary' => $summary,
            'tables' => $tables,
            'counts' => $counts,
            'accommodations' => $this->normalizeAccommodations($this->collect($tables, 'accommodation')),
            'preview' => $this->buildPreview($tables, $lines),
        ];
    }

    private function spaceOutCells(\DOMDocument $document): void
    {
        $xp = new \DOMXPath($document);

        foreach (iterator_to_array($xp->query('//td//br|//th//br')) as $node) {
            $node->parentNode->replaceChild($document->createTextNode(' '), $node);
        }

        foreach (iterator_to_array($xp->query('//td//div|//td//p|//td//li|//th//div|//th//p|//th//li')) as $node) {
            $node->appendChild($document->createTextNode(' '));
        }
    }

    private function removeNoise(\DOMDocument $document): void
    {
        foreach (['script', 'style', 'noscript'] as $tag) {
            foreach (iterator_to_array($document->getElementsByTagName($tag)) as $node) {
                if ($node->parentNode) {
                    $node->parentNode->removeChild($node);
                }
            }
        }
    }

    /** Adds line breaks / spaces so textContent keeps the structure of the page. */
    private function prepareDomForText(\DOMDocument $document): void
    {
        $xp = new \DOMXPath($document);

        foreach (iterator_to_array($xp->query('//br')) as $node) {
            $node->parentNode->replaceChild($document->createTextNode("\n"), $node);
        }

        foreach (iterator_to_array($xp->query('//td|//th')) as $node) {
            $node->appendChild($document->createTextNode(' '));
        }

        $blocks = '//tr|//p|//div|//li|//ul|//h1|//h2|//h3|//h4|//h5|//h6|//table|//section|//header|//footer';

        foreach (iterator_to_array($xp->query($blocks)) as $node) {
            $node->appendChild($document->createTextNode("\n"));

            if ($node->parentNode) {
                $node->parentNode->insertBefore($document->createTextNode("\n"), $node);
            }
        }
    }

    /* =========================================================
     * TABLES
     * ========================================================= */

    private function parseTables(\DOMDocument $document): array
    {
        $xp = new \DOMXPath($document);
        $result = [];
        $flightIndex = 0;
        $otherIndex = 0;
        $typeCount = [];

        $titleQuery = 'preceding::*['
            . 'self::h1 or self::h2 or self::h3 or self::h4 or self::h5 or self::h6 or self::p or self::div '
            . 'or self::span or self::strong or self::b or self::legend or self::caption'
            . '][not(ancestor::table)][not(.//table)]'
            . '[string-length(normalize-space(.)) > 0 and string-length(normalize-space(.)) <= 60][1]';

        // innermost tables only (layout wrappers are ignored)
        foreach ($xp->query('//table[not(.//table)]') as $table) {
            $rows = [];

            foreach ($xp->query('.//tr', $table) as $tr) {
                $cells = [];

                foreach ($tr->childNodes as $child) {
                    if (!($child instanceof \DOMElement)) {
                        continue;
                    }

                    $tag = strtolower($child->tagName);

                    if ($tag !== 'td' && $tag !== 'th') {
                        continue;
                    }

                    $cells[] = $this->clean($child->textContent);

                    $span = (int) $child->getAttribute('colspan');
                    for ($k = 1; $k < $span && $k < 20; $k++) {
                        $cells[] = '';
                    }
                }

                if (array_filter($cells, fn($v) => $v !== '')) {
                    $rows[] = $cells;
                }
            }

            if (!$rows) {
                continue;
            }

            /* DOM title (heading above the table) */
            $domTitle = '';
            $caption = $xp->query('./caption', $table);

            if ($caption && $caption->length) {
                $domTitle = $this->clean($caption->item(0)->textContent);
            }

            if ($domTitle === '') {
                $nodes = $xp->query($titleQuery, $table);
                if ($nodes && $nodes->length) {
                    $domTitle = $this->clean($nodes->item(0)->textContent);
                }
            }

            $domTitle = trim((string) preg_replace('/^[#\s]+|[:\s]+$/u', '', $domTitle));

            /* header detection */
            $headerIndex = $this->findHeaderRowIndex($rows);
            $isKv = false;

            if ($headerIndex >= 0) {
                $headers = $rows[$headerIndex];
                $data = array_slice($rows, $headerIndex + 1);
            } elseif ($this->looksLikeKeyValue($rows)) {
                $isKv = true;
                $headers = ['Field', 'Value'];
                $data = [];

                foreach ($rows as $r) {
                    for ($i = 0; $i + 1 < count($r); $i += 2) {
                        $label = rtrim($r[$i], ': ');
                        if ($label !== '' || $r[$i + 1] !== '') {
                            $data[] = [$label, $r[$i + 1]];
                        }
                    }
                }
            } elseif (count($rows) > 1) {
                $headers = $rows[0];
                $data = array_slice($rows, 1);
            } else {
                $headers = [];
                $data = $rows;
            }

            if (!$data) {
                continue;
            }

            /* equal width */
            $cols = count($headers);
            foreach ($data as $r) {
                $cols = max($cols, count($r));
            }

            for ($i = count($headers); $i < $cols; $i++) {
                $headers[] = 'Column ' . ($i + 1);
            }

            foreach ($data as $i => $r) {
                $data[$i] = array_pad(array_values($r), $cols, '');
            }

            /* unique canonical keys */
            $keys = [];
            $seen = [];

            foreach ($headers as $i => $header) {
                $key = $this->canon((string) $header);
                if ($key === '') {
                    $key = 'col' . $i;
                }
                $seen[$key] = ($seen[$key] ?? 0) + 1;
                if ($seen[$key] > 1) {
                    $key .= $seen[$key];
                }
                $keys[] = $key;
            }

            $type = $isKv ? 'kv' : $this->classifyTable($keys);

            if ($type === 'other') {
                if (preg_match('/transport|service/i', $domTitle)) {
                    $type = 'transport';
                } elseif (preg_match('/flight/i', $domTitle)) {
                    $type = 'flight';
                }
            }

            /* display title */
            switch ($type) {
                case 'mutamers':
                    $typeCount[$type] = ($typeCount[$type] ?? 0) + 1;
                    $label = 'Mutamers';
                    break;
                case 'accommodation':
                    $typeCount[$type] = ($typeCount[$type] ?? 0) + 1;
                    $label = 'Accommodation';
                    break;
                case 'transport':
                    $typeCount[$type] = ($typeCount[$type] ?? 0) + 1;
                    $label = 'Transport / Services';
                    break;
                case 'flight':
                    if (preg_match('/return|inbound/i', $domTitle)) {
                        $label = 'Return Flight';
                    } elseif (preg_match('/depart|outbound|onward/i', $domTitle)) {
                        $label = 'Departure Flight';
                    } else {
                        $label = $flightIndex === 0 ? 'Departure Flight' : ($flightIndex === 1 ? 'Return Flight' : 'Flight ' . ($flightIndex + 1));
                    }
                    $flightIndex++;
                    break;
                default:
                    $otherIndex++;
                    $label = $domTitle !== '' ? $domTitle : 'Voucher Information ' . $otherIndex;
            }

            if (in_array($type, ['mutamers', 'accommodation', 'transport'], true) && $typeCount[$type] > 1) {
                $label .= ' ' . $typeCount[$type];
            }

            $result[] = [
                'title' => $label,
                'type' => $type,
                'headers' => $headers,
                'keys' => $keys,
                'rows' => $data,
            ];
        }

        return $result;
    }

    private function looksLikeKeyValue(array $rows): bool
    {
        foreach ($rows as $r) {
            $n = count($r);

            if ($n < 2 || $n % 2 !== 0) {
                return false;
            }

            if ($n !== 2 && !str_ends_with($r[0], ':')) {
                return false;
            }
        }

        return true;
    }

    private function findHeaderRowIndex(array $rows): int
    {
        $bestIndex = -1;
        $bestScore = 1; // need at least 2 known headers

        foreach ($rows as $index => $row) {
            $score = 0;

            foreach ($row as $cell) {
                if (in_array($this->canon((string) $cell), self::KNOWN_HEADERS, true)) {
                    $score++;
                }
            }

            if ($score > $bestScore) {
                $bestScore = $score;
                $bestIndex = $index;
            }
        }

        return $bestIndex;
    }

    private function classifyTable(array $keys): string
    {
        $has = fn(array $list): bool => (bool) array_intersect($keys, $list);

        $hasName = $has(['mutamername', 'passengername', 'mutamer', 'guestname', 'fullname', 'name']);

        // passenger table: SNO | Passport | Mutamer Name | G | PAX | Bed | Group No | Visa # | PNR
        if ($has(['passport', 'passportno', 'passportnumber', 'ppno']) && ($hasName || $has(['gender', 'sex', 'g']))) {
            return 'mutamers';
        }

        if ($hasName && $has(['gender', 'sex', 'g', 'pax', 'bed', 'groupno', 'group', 'visa', 'visano', 'pnr'])) {
            return 'mutamers';
        }

        if ($has(['checkin', 'checkout', 'checkindate', 'checkoutdate'])
            || ($has(['hotelname', 'hotel']) && $has(['roomtype', 'nights']))) {
            return 'accommodation';
        }

        $hasFlight = (bool) array_filter($keys, fn($k) => str_contains($k, 'flight') || str_contains($k, 'sector'));
        $hasDepArr = (bool) array_filter($keys, fn($k) => str_starts_with($k, 'dep') || str_starts_with($k, 'arr'));

        if ($hasFlight && $hasDepArr) {
            return 'flight';
        }

        $typeKeys = ['type', 'service', 'servicetype', 'transportertype', 'transporter', 'transportername', 'transportcompany', 'transporttype', 'vehicletype'];
        $textKeys = ['route', 'routedescription', 'description', 'details'];

        if ($has($typeKeys) && $has($textKeys)) {
            return 'transport';
        }

        if ($has(['traveldate', 'servicedate']) && ($has($textKeys) || $has($typeKeys))) {
            return 'transport';
        }

        return 'other';
    }

    /** Returns [['row' => assoc(canonKey => value), 'labels' => canonKey => header], ...] for a table type. */
    private function collect(array $tables, string $type): array
    {
        $items = [];

        foreach ($tables as $table) {
            if ($table['type'] !== $type) {
                continue;
            }

            $labels = array_combine($table['keys'], $table['headers']);

            foreach ($table['rows'] as $row) {
                $assoc = [];

                foreach ($table['keys'] as $i => $key) {
                    $assoc[$key] = trim((string) ($row[$i] ?? ''));
                }

                if (array_filter($assoc, fn($v) => $v !== '')) {
                    $items[] = ['row' => $assoc, 'labels' => $labels, 'table' => $table];
                }
            }
        }

        return $items;
    }

    private function pick(array $row, array $aliases): string
    {
        foreach ($aliases as $alias) {
            $key = $this->canon($alias);

            if (isset($row[$key]) && $row[$key] !== '') {
                return $row[$key];
            }
        }

        return '';
    }

    private function extras(array $item, array $used): array
    {
        $extra = [];

        foreach ($item['row'] as $key => $value) {
            if ($value !== '' && !in_array($key, $used, true)) {
                $extra[$item['labels'][$key] ?? $key] = $value;
            }
        }

        return $extra;
    }

    /* =========================================================
     * SUMMARY
     * ========================================================= */

    private function extractSummary(string $text, array $lines, array $tables): array
    {
        $s = [
            'voucherNo' => '', 'company' => '', 'customer' => '', 'familyHead' => '', 'package' => '',
            'pax' => 0, 'paxRaw' => '', 'voucherDate' => '', 'voucherDateIso' => null, 'status' => '',
            'contactNumber' => '', 'agent' => '', 'email' => '', 'remarks' => '', 'beds' => '',
            'fields' => [],
        ];

        /* header block = everything before the first "Mutamers" heading */
        $head = $text;

        if (preg_match('/\bMutamers?\b/i', $text, $m, PREG_OFFSET_CAPTURE) && $m[0][1] > 20) {
            $head = mb_strcut($text, 0, $m[0][1]);
        }

        $head = mb_strcut($head, 0, 4000);

        /* 1) label scan on the flattened header text */
        $parts = [];
        foreach (self::LABELS as $key => $regex) {
            $parts[] = '(?P<' . $key . '>' . $regex . ')';
        }

        $pattern = '/(?<![A-Za-z])(?:' . implode('|', $parts) . ')\s*[:=]\s*/i';

        if (preg_match_all($pattern, $head, $mm, PREG_OFFSET_CAPTURE | PREG_SET_ORDER)) {
            $count = count($mm);

            foreach ($mm as $i => $match) {
                $key = null;

                foreach (array_keys(self::LABELS) as $candidate) {
                    if (isset($match[$candidate]) && $match[$candidate][1] >= 0) {
                        $key = $candidate;
                        break;
                    }
                }

                if ($key === null) {
                    continue;
                }

                $start = $match[0][1] + strlen($match[0][0]);
                $end = $i + 1 < $count ? $mm[$i + 1][0][1] : strlen($head);

                $this->setSummary($s, $key, substr($head, $start, max(0, $end - $start)));
            }
        }

        /* 2) fallbacks for labels written without colon */
        if ($s['voucherNo'] === ''
            && preg_match('/HOTEL\s+VOUCHER\s*[:#\-]?\s*((?=[A-Z0-9\-\/]*\d)[A-Z0-9][A-Z0-9\-\/]+)/i', $head, $m)) {
            $this->setSummary($s, 'voucherNo', $m[1]);
        }

        if ($s['voucherNo'] === '' && preg_match('/\b([A-Z]{2,4}-\d{4,8})\b/', $head, $m)) {
            $this->setSummary($s, 'voucherNo', $m[1]);
        }

        if ($s['company'] === '' && preg_match('/Company\s*[:=]?\s*(.+?)\s+Customer\s*[:=]/i', $head, $m)) {
            $this->setSummary($s, 'company', $m[1]);
        }

        if ($s['status'] === ''
            && preg_match('/Status\s*[:=]?\s*(Approved|Confirmed|Cancel+ed|Pending|Rejected|No\s*Show|Unconfirmed|Tentative|On\s*Request)/i', $head, $m)) {
            $this->setSummary($s, 'status', $m[1]);
        }

        /* 3) "Label: value" lines in the header block */
        foreach ($lines as $line) {
            if (preg_match('/^\W*mutamers?\b/i', $line)) {
                break;
            }

            if (mb_strlen($line) <= 200
                && preg_match('/^([A-Za-z][A-Za-z0-9 #\.\/\-]{1,40}?)\s*[:=]\s*(.+)$/u', $line, $m)) {
                $this->applyPair($s, trim($m[1]), trim($m[2]));
            }
        }

        /* 4) key/value tables */
        foreach ($tables as $table) {
            if ($table['type'] !== 'kv') {
                continue;
            }

            foreach ($table['rows'] as $row) {
                $this->applyPair($s, (string) $row[0], (string) $row[1]);
            }
        }

        if (preg_match('/Beds\s*=\s*(\d+)/i', $text, $m)) {
            $s['beds'] = $m[1];
        }

        return $s;
    }

    private function applyPair(array &$s, string $label, string $value): void
    {
        $label = trim(rtrim($label, ': '));

        if ($label === '' || $value === '') {
            return;
        }

        $key = self::LABEL_MAP[$this->canon($label)] ?? null;

        if ($key !== null) {
            $this->setSummary($s, $key, $value);

            return;
        }

        if (!isset($s['fields'][$label])) {
            $s['fields'][$label] = mb_substr($value, 0, 300);
        }
    }

    private function setSummary(array &$s, string $key, string $value): void
    {
        $value = trim((string) preg_replace('/\s+/u', ' ', $value));
        $value = rtrim($value, " #");

        if ($value === '') {
            return;
        }

        switch ($key) {
            case 'pax':
                if ($s['pax'] > 0) {
                    return;
                }
                $s['paxRaw'] = mb_substr($value, 0, 60);
                if (preg_match('/\d+/', $value, $m)) {
                    $s['pax'] = (int) $m[0];
                }
                return;

            case 'voucherDate':
                if ($s['voucherDate'] !== '') {
                    return;
                }
                $s['voucherDate'] = mb_substr($value, 0, 60);
                $s['voucherDateIso'] = $this->parseVoucherDate($value);
                return;

            case 'status':
                if ($s['status'] !== '') {
                    return;
                }
                $pieces = preg_split('/\s+(?:Mutamers?|Passport|Hotel\s*Name|Sr\.?|S#)\b/i', $value);
                $s['status'] = mb_substr(trim((string) ($pieces[0] ?? $value)), 0, 60);
                return;

            default:
                if (($s[$key] ?? '') !== '') {
                    return;
                }
                $s[$key] = mb_substr($value, 0, 255);
        }
    }

    /* =========================================================
     * NORMALIZERS
     * ========================================================= */

    private function normalizeMutamers(array $items): array
    {
        $used = [
            'sno', 'sr', 'srno',
            'mutamername', 'passengername', 'mutamer', 'guestname', 'fullname', 'name',
            'passport', 'passportno', 'passportnumber', 'ppno',
            'gender', 'sex', 'g', 'pax', 'paxtype', 'bed', 'groupno', 'group',
            'visa', 'visano', 'visastatus', 'ticket', 'ticketno', 'ticketnumber', 'pnr',
        ];

        $result = [];
        $seen = [];

        foreach ($items as $item) {
            $row = $item['row'];

            $name = $this->pick($row, ['mutamername', 'passengername', 'mutamer', 'guestname', 'fullname', 'name']);
            $passport = $this->pick($row, ['passport', 'passportno', 'passportnumber', 'ppno']);

            if ($name === '' && $passport === '') {
                continue;
            }

            if ($passport !== '') {
                $dup = mb_strtolower($passport);

                if (isset($seen[$dup])) {
                    continue;
                }

                $seen[$dup] = true;
            }

            $result[] = [
                'name' => $name,
                'passport' => $passport,
                'gender' => $this->normalizeGender($this->pick($row, ['gender', 'sex', 'g'])),
                'pax' => $this->pick($row, ['pax', 'paxtype']),
                'bed' => $this->pick($row, ['bed']),
                'groupNo' => $this->pick($row, ['groupno', 'group']),
                'visa' => $this->pick($row, ['visa', 'visastatus']),
                'ticket' => $this->pick($row, ['ticket', 'ticketno', 'ticketnumber']),
                'pnr' => $this->pick($row, ['pnr']),
                'extra' => $this->extras($item, $used),
            ];
        }

        return $result;
    }

    private function normalizeAccommodations(array $items): array
    {
        $used = [
            'sno', 'sr', 'srno', 'hotelname', 'hotel', 'roomtype', 'brn', 'confirm', 'confirmno',
            'confirmation', 'confirmationno', 'confirmationnumber', 'confno', 'checkin', 'checkindate',
            'checkout', 'checkoutdate', 'nights', 'viewtype', 'mealplan', 'meal',
            'checkintime', 'checkouttime',
        ];

        $result = [];

        foreach ($items as $item) {
            $row = $item['row'];

            $rawIn = $this->pick($row, ['checkin', 'checkindate']);
            $rawOut = $this->pick($row, ['checkout', 'checkoutdate']);

            $checkIn = $this->parseVoucherDate($rawIn);
            $checkOut = $this->parseVoucherDate($rawOut);

            $checkInTime = $this->extractTime($this->pick($row, ['checkintime'])) ?: $this->extractTime($rawIn);
            $checkOutTime = $this->extractTime($this->pick($row, ['checkouttime'])) ?: $this->extractTime($rawOut);

            $nights = $this->pick($row, ['nights']);
            if ($nights === '' && $checkIn && $checkOut) {
                $nights = (string) $this->calculateNights($checkIn, $checkOut);
            }

            $result[] = [
                'hotelName' => $this->pick($row, ['hotelname', 'hotel']),
                'roomType' => $this->pick($row, ['roomtype']),
                'brn' => $this->pick($row, ['brn']),
                'confirmNo' => $this->pick($row, ['confirm', 'confirmno', 'confirmation', 'confirmationno', 'confirmationnumber', 'confno']),
                'checkIn' => $checkIn,
                'checkOut' => $checkOut,
                'checkInTime' => $checkInTime,
                'checkOutTime' => $checkOutTime,
                'nights' => $nights,
                'viewType' => $this->pick($row, ['viewtype']),
                'mealPlan' => $this->pick($row, ['mealplan', 'meal']),
                'extra' => $this->extras($item, $used),
            ];
        }

        return $result;
    }

    private function normalizeTransport(array $items): array
    {
        $result = [];

        foreach ($items as $item) {
            $row = $item['row'];

            $skip = ['sno', 'sr', 'srno', 'brn', 'traveldate', 'servicedate', 'date'];

            $typeKey = $this->pickKey($row, ['transportertype', 'transporttype', 'vehicletype', 'type', 'servicetype'], []);

            $nameKey = $this->pickKey($row, [
                'transportername', 'transportname', 'transporter', 'transportcompany', 'transport',
                'vendorname', 'vendor', 'suppliername', 'supplier', 'provider', 'companyname', 'company', 'name',
            ], [$typeKey]);

            if ($nameKey === null) {
                foreach ($row as $k => $v) {
                    if ($this->meaningful($v) !== '' && str_contains($k, 'transport') && !str_contains($k, 'type')
                        && !str_contains($k, 'date') && $k !== $typeKey) {
                        $nameKey = $k;
                        break;
                    }
                }
            }

            $descKey = $this->pickKey($row, [
                'description', 'servicedescription', 'routedescription', 'details', 'detail',
                'remarks', 'remark', 'route', 'service', 'servicedetails',
            ], [$typeKey, $nameKey]);

            if ($descKey === null) {
                foreach ($row as $k => $v) {
                    if ($this->meaningful($v) !== '' && (str_contains($k, 'desc') || str_contains($k, 'detail')) && !in_array($k, [$typeKey, $nameKey], true)) {
                        $descKey = $k;
                        break;
                    }
                }
            }

            if ($descKey === null) {
                // last resort: the longest remaining text in the row
                $best = '';

                foreach ($row as $k => $v) {
                    if (in_array($k, array_merge($skip, [$typeKey, $nameKey]), true) || str_starts_with($k, 'col')) {
                        continue;
                    }

                    if (mb_strlen($v) > mb_strlen($best)) {
                        $best = $v;
                        $descKey = $k;
                    }
                }
            }

            $used = array_filter(array_merge($skip, [$typeKey, $nameKey, $descKey]), fn($k) => $k !== null);

            $result[] = [
                'name' => $nameKey !== null ? $this->meaningful((string) $row[$nameKey]) : '',
                'type' => $typeKey !== null ? $this->meaningful((string) $row[$typeKey]) : '',
                'route' => $this->meaningful($this->pick($row, ['route', 'routedescription'])),
                'description' => $descKey !== null ? $this->meaningful((string) $row[$descKey]) : '',
                'brn' => $this->pick($row, ['brn']),
                'travelDateRaw' => $this->pick($row, ['traveldate', 'servicedate']),
                'extra' => $this->extras($item, $used),
            ];
        }

        return $result;
    }

    private function normalizeFlights(array $tables): array
    {
        $used = ['sno', 'sr', 'srno', 'flight', 'flightno', 'sector', 'flightsector', 'departure', 'arrival'];

        $result = [];

        foreach ($tables as $table) {
            if ($table['type'] !== 'flight') {
                continue;
            }

            $labels = array_combine($table['keys'], $table['headers']);

            foreach ($table['rows'] as $r) {
                $row = [];

                foreach ($table['keys'] as $i => $key) {
                    $row[$key] = trim((string) ($r[$i] ?? ''));
                }

                if (!array_filter($row, fn($v) => $v !== '')) {
                    continue;
                }

                $item = ['row' => $row, 'labels' => $labels];

                $lineParts = [];

                foreach ($table['headers'] as $j => $header) {
                    $cell = trim((string) ($r[$j] ?? ''));

                    if ($cell !== '' && !in_array($table['keys'][$j], ['sno', 'sr', 'srno'], true)) {
                        $lineParts[] = $header . ': ' . $cell;
                    }
                }

                $result[] = [
                    'direction' => $table['title'],
                    'flight' => $this->pick($row, ['flight', 'flightno']),
                    'sector' => $this->pick($row, ['sector', 'flightsector']),
                    'departure' => $this->pick($row, ['departure', 'dep']),
                    'arrival' => $this->pick($row, ['arrival', 'arr']),
                    'text' => implode(' | ', $lineParts),
                    'extra' => $this->extras($item, $used),
                ];
            }
        }

        return $result;
    }

    /* =========================================================
     * BOOKING HELPERS
     * ========================================================= */

    private function determineBookingStatus(string $voucherStatus, ?string $checkIn, ?string $checkOut): string
    {
        $status = mb_strtolower(trim($voucherStatus));

        if (str_contains($status, 'cancel') || str_contains($status, 'reject')) {
            return 'Cancelled';
        }

        if (str_contains($status, 'no show') || str_contains($status, 'noshow')) {
            return 'No Show';
        }

        if (!empty($checkIn) && !empty($checkOut)) {
            return 'Confirmed';
        }

        if (str_contains($status, 'approved') || str_contains($status, 'confirm')) {
            return 'Confirmed';
        }

        return 'Pending';
    }

    private function determineSharingType(array $accommodations, int $maleCount, int $femaleCount): string
    {
        $hasSharing = false;

        foreach ($accommodations as $row) {
            if (stripos((string) $row['roomType'], 'sharing') !== false) {
                $hasSharing = true;
                break;
            }
        }

        if (!$hasSharing) {
            return 'No Sharing';
        }

        if ($maleCount > 0 && $femaleCount > 0) {
            return 'Gender Sharing';
        }

        if ($maleCount > 0) {
            return 'Male Sharing';
        }

        if ($femaleCount > 0) {
            return 'Female Sharing';
        }

        return 'No Sharing';
    }

    private function getOverallDate(array $accommodations, string $key, bool $latest): ?string
    {
        $dates = [];

        foreach ($accommodations as $row) {
            if (!empty($row[$key])) {
                $dates[] = $row[$key];
            }
        }

        if (!$dates) {
            return null;
        }

        sort($dates);

        return $latest ? $dates[count($dates) - 1] : $dates[0];
    }

    private function calculateNights(?string $checkIn, ?string $checkOut): int
    {
        if (!$checkIn || !$checkOut) {
            return 0;
        }

        try {
            $start = new \DateTimeImmutable($checkIn);
            $end = new \DateTimeImmutable($checkOut);

            return max(0, (int) $start->diff($end)->days);
        } catch (\Throwable) {
            return 0;
        }
    }

    private function buildSector(array $flights): string
    {
        $sectors = [];

        foreach ($flights as $flight) {
            $sector = trim((string) $flight['sector']);

            if ($sector === '') {
                $sector = trim((string) $flight['flight']);
            }

            if ($sector !== '' && !in_array($sector, $sectors, true)) {
                $sectors[] = $sector;
            }
        }

        return implode(' | ', $sectors);
    }

    private function firstPassengerPassport(array $mutamers): string
    {
        foreach ($mutamers as $m) {
            if (trim((string) $m['passport']) !== '') {
                return trim((string) $m['passport']);
            }
        }

        return '';
    }

    private function putFamilyHeadFirst(array &$mutamers, string $familyHead): void
    {
        $head = $this->canon($familyHead);

        if ($head === '') {
            return;
        }

        usort($mutamers, function (array $a, array $b) use ($head): int {
            $aHead = $this->canon((string) $a['name']) === $head;
            $bHead = $this->canon((string) $b['name']) === $head;

            return $aHead === $bHead ? 0 : ($aHead ? -1 : 1);
        });
    }

    /* =========================================================
     * TEXT BUILDERS
     * ========================================================= */

    private function buildNotes(array $summary, array $tables, string $sourceUrl): string
    {
        $lines = ['VOUCHER DETAILS'];

        $map = [
            'Voucher No' => 'voucherNo', 'Company' => 'company', 'Customer' => 'customer',
            'Family Head' => 'familyHead', 'Package' => 'package', 'Voucher Date' => 'voucherDate',
            'Voucher Status' => 'status', 'Contact' => 'contactNumber', 'Agent' => 'agent',
            'Email' => 'email', 'Remarks' => 'remarks',
        ];

        foreach ($map as $label => $key) {
            if (($summary[$key] ?? '') !== '') {
                $lines[] = $label . ': ' . $summary[$key];
            }
        }

        if ($summary['paxRaw'] !== '' || $summary['pax'] > 0) {
            $lines[] = 'PAX: ' . ($summary['paxRaw'] !== '' ? $summary['paxRaw'] : $summary['pax'])
                . ($summary['beds'] !== '' ? ' (Beds=' . $summary['beds'] . ')' : '');
        }

        foreach ($summary['fields'] as $label => $value) {
            $lines[] = $label . ': ' . $value;
        }

        foreach ($tables as $table) {
            $lines[] = '';
            $lines[] = '## ' . mb_strtoupper($table['title']);

            foreach ($table['rows'] as $i => $row) {
                if ($table['type'] === 'kv') {
                    $lines[] = $row[0] . ': ' . $row[1];

                    continue;
                }

                $parts = [];

                foreach ($table['headers'] as $j => $header) {
                    $value = trim((string) ($row[$j] ?? ''));

                    if ($value !== '') {
                        $parts[] = $header . ': ' . $value;
                    }
                }

                $lines[] = ($i + 1) . ' | ' . implode(' | ', $parts);
            }
        }

        $lines[] = '';
        $lines[] = 'Source Voucher URL: ' . $sourceUrl;

        return implode("\n", $lines);
    }

    private function joinUnique(array $rows, string $key): string
    {
        $values = [];

        foreach ($rows as $row) {
            $v = trim((string) ($row[$key] ?? ''));

            if ($v !== '' && !in_array($v, $values, true)) {
                $values[] = $v;
            }
        }

        return implode(' | ', $values);
    }

    private function flightText(array $flights, bool $return): string
    {
        $out = [];

        foreach ($flights as $f) {
            $isReturn = stripos((string) $f['direction'], 'return') !== false;

            if ($isReturn === $return) {
                $out[] = $f['text'];
            }
        }

        return implode("\n", array_filter($out, fn($v) => $v !== ''));
    }

    /** One line per service: route and description as on the voucher. No type, no BRN. */
    private function transportText(array $transport): string
    {
        $out = [];

        foreach ($transport as $t) {
            $parts = array_values(array_unique(array_filter([$t['route'], $t['description']], fn($v) => $v !== '')));

            if ($parts) {
                $out[] = implode(' | ', $parts);
            }
        }

        return implode("\n", $out);
    }

    private function earliestDate(array $rows, string $key): ?string
    {
        $dates = array_values(array_filter(array_column($rows, $key)));

        if (!$dates) {
            return null;
        }

        sort($dates);

        return $dates[0];
    }

    private function accommodationText(array $rows): string
    {
        $out = [];

        foreach ($rows as $a) {
            $out[] = trim(implode(' | ', array_filter([
                $a['hotelName'], $a['roomType'], $a['brn'], $a['confirmNo'],
                $a['checkIn'], $a['checkOut'], $a['nights'], $a['viewType'], $a['mealPlan'],
            ], fn($v) => $v !== '' && $v !== null)));
        }

        return implode("\n", $out);
    }

    private function mutamersText(array $mutamers): string
    {
        $out = [];

        foreach ($mutamers as $i => $m) {
            $out[] = ($i + 1) . ' | ' . trim(implode(' | ', array_filter([$m['name'], $m['passport'], $m['gender'], $m['pax']], fn($v) => $v !== '')));
        }

        return implode("\n", $out);
    }

    /* =========================================================
     * GENERIC HELPERS
     * ========================================================= */

    /** Key of the first non-empty column matching one of the aliases (and not excluded). */
    private function pickKey(array $row, array $aliases, array $exclude): ?string
    {
        foreach ($aliases as $alias) {
            $key = $this->canon($alias);

            if (isset($row[$key]) && $this->meaningful($row[$key]) !== '' && !in_array($key, $exclude, true)) {
                return $key;
            }
        }

        return null;
    }

    /** Transport rows from the transport table; when the voucher has no such table, from the lines under its heading. */
    private function transportRows(array $tables, array $lines): array
    {
        $items = $this->collect($tables, 'transport');

        if (!$items) {
            $items = $this->transportItemsFromLines($lines);
        }

        $rows = $this->normalizeTransport($items);

        $hasName = false;

        foreach ($rows as $r) {
            if ($r['name'] !== '') {
                $hasName = true;
            }
        }

        if ($rows && !$hasName) {
            $name = $this->findTransporter($tables, $lines);

            foreach ($rows as $i => $r) {
                $rows[$i]['name'] = $name;
            }
        }

        return $rows;
    }

    /**
     * Finds the transporter's name anywhere in the voucher:
     *  - a column called Transporter / Transport Name / Transport Company / Vendor / Supplier in the transport table
     *  - a "Transporter | Name" row or "Transporter: Name" cell in any table
     *  - a "Transporter: Name" / "Transporter Name" line, or the label alone with the name on the next line
     */
    private function findTransporter(array $tables, array $lines): string
    {
        $stop = '/^(type|route|description|brn|name|date|travel)\b/i';

        foreach ($tables as $table) {
            if ($table['type'] === 'kv') {
                foreach ($table['rows'] as $row) {
                    $label = (string) $row[0];

                    if (preg_match('/transporter|transport\s*name|transport\s*company/i', $label) && !preg_match('/type|date/i', $label)) {
                        $v = $this->meaningful((string) $row[1]);

                        if ($v !== '') {
                            return $v;
                        }
                    }
                }

                continue;
            }

            if ($table['type'] === 'transport') {
                foreach ($table['headers'] as $j => $header) {
                    if (preg_match('/transporter|transport\s*name|transport\s*company|vendor|supplier/i', (string) $header)
                        && !preg_match('/type|date/i', (string) $header)) {
                        foreach ($table['rows'] as $r) {
                            $v = $this->meaningful((string) ($r[$j] ?? ''));

                            if ($v !== '') {
                                return $v;
                            }
                        }
                    }
                }
            }

            foreach ($table['rows'] as $r) {
                foreach ($r as $j => $cell) {
                    $cell = (string) $cell;

                    if (preg_match('/^\s*Transporter(?:\s*Name)?\s*[:\-]\s*(.+)$/i', $cell, $m)) {
                        $v = $this->meaningful($m[1]);

                        if ($v !== '') {
                            return $v;
                        }
                    }

                    if (preg_match('/^\s*Transporter(?:\s*Name)?\s*:?\s*$/i', $cell) && isset($r[$j + 1])) {
                        $v = $this->meaningful((string) $r[$j + 1]);

                        if ($v !== '' && !preg_match($stop, $v)) {
                            return $v;
                        }
                    }
                }
            }
        }

        $count = count($lines);

        for ($i = 0; $i < $count; $i++) {
            $line = $lines[$i];

            if (preg_match('/^\W*Transporter(?:\s*Name)?\s*[:\-]\s*(.{2,120})$/i', $line, $m)) {
                $v = $this->meaningful(trim($m[1]));

                if ($v !== '' && !preg_match($stop, $v)) {
                    return $v;
                }
            }

            if (preg_match('/^\W*Transporter(?:\s*Name)?\s*:?\s*$/i', $line) && isset($lines[$i + 1])) {
                $v = $this->meaningful($lines[$i + 1]);

                if ($v !== '' && !preg_match($stop, $v)) {
                    return $v;
                }
            }

            if (preg_match('/^\W*Transporter(?:\s*Name)?\s+(.{2,100})$/i', $line, $m)) {
                $v = $this->meaningful(trim($m[1]));

                if ($v !== '' && !preg_match($stop, $v)) {
                    return $v;
                }
            }
        }

        return '';
    }

    /** "---", "-", "N/A", "None" and similar placeholders are treated as empty. */
    private function meaningful(string $value): string
    {
        $value = trim($value);

        if ($value === '' || preg_match('/^[\-\x{2013}\x{2014}_.\s]*$/u', $value) || preg_match('/^(n\/?a|none|null|nil)$/i', $value)) {
            return '';
        }

        return $value;
    }

    private function transportItemsFromLines(array $lines): array
    {
        $items = [];
        $inside = false;

        foreach ($lines as $line) {
            if (!$inside) {
                if (preg_match('/^\W*transport(?:ation)?\s*(?:\/|&|and)?\s*services?\b/i', $line)) {
                    $inside = true;
                }

                continue;
            }

            if (preg_match('/^\W*(?:departure\s+flight|return\s+flight|flights?\b|accommodation|mutamers?|terms|notes?\b|important|signature)/i', $line)) {
                break;
            }

            if (preg_match('/^\W*(?:travel\s*date|transporter|type|description|brn)\b/i', $line) || mb_strlen($line) < 4) {
                continue;
            }

            $items[] = ['row' => ['description' => $line], 'labels' => ['description' => 'Description'], 'table' => []];
        }

        return $items;
    }

    /** What flights and transport will be saved as (shown on the scan screen). */
    private function buildPreview(array $tables, array $lines): array
    {
        $transport = $this->transportRows($tables, $lines);
        $flights = $this->normalizeFlights($tables);

        return [
            'departureFlight' => $this->flightText($flights, false),
            'returnFlight' => $this->flightText($flights, true),
            'transporterName' => $this->joinUnique($transport, 'name'),
            'transporterType' => $this->joinUnique($transport, 'type'),
            'transportDescription' => $this->transportText($transport),
        ];
    }

    /** Re-scan of a voucher that is already saved: refresh its flights, transport and notes. */
    private function updateExisting(
        Entity $booking,
        array $summary,
        array $tables,
        array $flights,
        array $transport,
        string $sourceUrl,
        string $voucherNo
    ): array {
        if (!$this->acl->checkScope('CBooking', 'edit')) {
            throw new Forbidden('You have no permission to edit bookings.');
        }

        $old = (string) $booking->get('notes');
        $header = '';

        if (str_starts_with($old, "ASSIGNMENT\n")) {
            $pos = strpos($old, "\n\n");

            if ($pos !== false) {
                $header = substr($old, 0, $pos) . "\n\n";
            }
        }

        $booking->set('notes', $header . $this->buildNotes($summary, $tables, $sourceUrl));
        $booking->set('sector', mb_substr($this->buildSector($flights), 0, 100));

        $this->setIfExists($booking, 'departureFlight', $this->flightText($flights, false));
        $this->setIfExists($booking, 'returnFlight', $this->flightText($flights, true));
        $this->setIfExists($booking, 'transporterName', $this->joinUnique($transport, 'name'));
        $this->setIfExists($booking, 'transporterType', $this->joinUnique($transport, 'type'));
        $this->setIfExists($booking, 'transportDescription', $this->transportText($transport));

        $this->entityManager->saveEntity($booking);

        return [
            'success' => true,
            'alreadyExists' => true,
            'updated' => true,
            'message' => 'Booking updated from the voucher.',
            'bookingId' => $booking->getId(),
            'bookingNumber' => $booking->get('bookingNumber'),
            'voucherNo' => $voucherNo,
        ];
    }

    /** Voucher hotel rows that belong to the chosen CRM hotel (matched by name). */
    private function stayForHotel(array $accommodations, string $hotelName): ?array
    {
        $wanted = $this->canon($hotelName);

        if ($wanted === '') {
            return null;
        }

        $matches = [];

        foreach ($accommodations as $a) {
            $c = $this->canon((string) $a['hotelName']);

            if ($c !== '' && ($c === $wanted || str_contains($c, $wanted) || str_contains($wanted, $c))) {
                $matches[] = $a;
            }
        }

        if (!$matches) {
            return null;
        }

        usort($matches, fn($x, $y) => strcmp((string) $x['checkIn'], (string) $y['checkIn']));

        $ins = array_values(array_filter(array_column($matches, 'checkIn')));
        $outs = array_values(array_filter(array_column($matches, 'checkOut')));
        sort($ins);
        sort($outs);

        $confirm = [];

        foreach ($matches as $a) {
            $v = trim((string) $a['confirmNo']);

            if ($v !== '' && !in_array($v, $confirm, true)) {
                $confirm[] = $v;
            }
        }

        return [
            'checkIn' => $ins ? $ins[0] : null,
            'checkOut' => $outs ? $outs[count($outs) - 1] : null,
            'confirmNo' => implode(', ', $confirm),
            'checkInTime' => (string) $matches[0]['checkInTime'],
            'checkOutTime' => (string) $matches[count($matches) - 1]['checkOutTime'],
        ];
    }

    /** "2:30 PM", "14:30:00", "14:30" => "14:30". Empty string when there is no time. */
    private function extractTime(string $value): string
    {
        if (!preg_match('/\b(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?/i', $value, $m)) {
            return '';
        }

        $hour = (int) $m[1];
        $minute = (int) $m[2];

        if (!empty($m[3])) {
            $pm = strtolower($m[3]) === 'pm';

            if ($pm && $hour < 12) {
                $hour += 12;
            } elseif (!$pm && $hour === 12) {
                $hour = 0;
            }
        }

        if ($hour > 23 || $minute > 59) {
            return '';
        }

        return sprintf('%02d:%02d', $hour, $minute);
    }

    /** Unique 6-digit confirmation number (100000 - 999999). */
    private function generateConfirmationNumber(): string
    {
        for ($i = 0; $i < 20; $i++) {
            $number = (string) random_int(100000, 999999);

            $exists = $this->entityManager
                ->getRDBRepository('CBooking')
                ->where(['confirmationNumber' => $number])
                ->findOne();

            if (!$exists) {
                return $number;
            }
        }

        return (string) random_int(100000, 999999);
    }

    private function getChoice(Request $request): array
    {
        $data = $request->getParsedBody();
        $data = is_object($data) ? get_object_vars($data) : (is_array($data) ? $data : []);

        $roomIds = $data['roomIds'] ?? [];

        return [
            'hotelId' => trim((string) ($data['hotelId'] ?? '')),
            'confirmationNumber' => trim((string) ($data['confirmationNumber'] ?? '')),
            'checkIn' => trim((string) ($data['checkIn'] ?? '')),
            'checkOut' => trim((string) ($data['checkOut'] ?? '')),
            'checkInTime' => trim((string) ($data['checkInTime'] ?? '')),
            'checkOutTime' => trim((string) ($data['checkOutTime'] ?? '')),
            'bedsAssign' => trim((string) ($data['bedsAssign'] ?? '')),
            'update' => !empty($data['update']),
            'roomIds' => is_array($roomIds) ? array_values(array_unique(array_map('strval', $roomIds))) : [],
        ];
    }

    /** Links every selected room when CBooking has a many-to-many link called "rooms". */
    private function linkRooms(Entity $booking, array $rooms): void
    {
        if (!$rooms || !$booking->hasRelation('rooms')) {
            return;
        }

        if (!in_array($booking->getRelationType('rooms'), ['manyMany', 'hasMany'], true)) {
            return;
        }

        $relation = $this->entityManager->getRDBRepository('CBooking')->getRelation($booking, 'rooms');

        foreach ($rooms as $room) {
            try {
                $relation->relate($room);
            } catch (\Throwable $e) {
                // already related
            }
        }
    }

    /** Sets an attribute only if the entity really has it (so optional fields never break saving). */
    private function setIfExists(Entity $entity, string $attribute, mixed $value): void
    {
        if ($value === null || $value === '' || !$entity->hasAttribute($attribute)) {
            return;
        }

        $type = $entity->getAttributeType($attribute);

        switch ($type) {
            case 'date':
            case 'datetime':
                $date = $this->parseVoucherDate((string) $value);

                if ($date === null) {
                    return;
                }

                $value = $type === 'date' ? $date : $date . ' 00:00:00';
                break;

            case 'int':
                $value = (int) $value;
                break;

            case 'float':
                $value = (float) $value;
                break;

            case 'bool':
                $value = in_array(mb_strtolower(trim((string) $value)), ['1', 'yes', 'y', 'true'], true);
                break;

            case 'varchar':
                $value = mb_substr((string) $value, 0, 255);
                break;

            case 'text':
                $value = (string) $value;
                break;

            default:
                return;
        }

        $entity->set($attribute, $value);
    }

    private function parseVoucherDate(?string $value): ?string
    {
        $value = trim((string) $value);

        if ($value === '') {
            return null;
        }

        $pattern = '/(\d{1,4}[\-\/\.]\d{1,2}[\-\/\.]\d{2,4}|\d{1,2}[\-\/\. ]+[A-Za-z]{3,9}[\-\/\., ]+\d{2,4})/';

        if (!preg_match($pattern, $value, $m)) {
            return null;
        }

        $normalized = trim((string) preg_replace('/[\s,\.\/\-]+/', '-', trim($m[1])), '-');
        $p = explode('-', $normalized);

        if (count($p) !== 3) {
            return null;
        }

        if (strlen($p[0]) === 4) {
            $year = (int) $p[0];
            $month = $this->monthNumber($p[1]);
            $day = (int) $p[2];
        } else {
            $day = (int) $p[0];
            $month = $this->monthNumber($p[1]);
            $year = (int) $p[2];

            if ($year < 100) {
                $year += 2000;
            }
        }

        if ($month === null || !checkdate($month, $day, $year)) {
            return null;
        }

        return sprintf('%04d-%02d-%02d', $year, $month, $day);
    }

    private function monthNumber(string $value): ?int
    {
        if (ctype_digit($value)) {
            $n = (int) $value;

            return $n >= 1 && $n <= 12 ? $n : null;
        }

        $months = ['jan' => 1, 'feb' => 2, 'mar' => 3, 'apr' => 4, 'may' => 5, 'jun' => 6,
            'jul' => 7, 'aug' => 8, 'sep' => 9, 'oct' => 10, 'nov' => 11, 'dec' => 12];

        return $months[strtolower(substr($value, 0, 3))] ?? null;
    }

    private function normalizeGender(string $value): string
    {
        $v = mb_strtolower(trim($value));

        if ($v === '') {
            return '';
        }

        if (preg_match('/^(m|male|man|boy)\b/', $v)) {
            return 'Male';
        }

        if (preg_match('/^(f|female|woman|girl)\b/', $v)) {
            return 'Female';
        }

        return '';
    }

    private function normalizePaxType(string $value): string
    {
        $v = mb_strtolower(trim($value));

        if (str_contains($v, 'infant')) {
            return 'Infant';
        }

        if (str_contains($v, 'child')) {
            return 'Child';
        }

        if (str_contains($v, 'adult')) {
            return 'Adult';
        }

        return '';
    }

    private function normalizeYesNo(string $value): string
    {
        $v = mb_strtolower(trim($value));

        if (in_array($v, ['yes', 'y', '1', 'true'], true)) {
            return 'Yes';
        }

        if (in_array($v, ['no', 'n', '0', 'false'], true)) {
            return 'No';
        }

        return '';
    }

    /** Lower-case letters+digits only: "Check In", "check-in", "CheckIn" => "checkin". */
    private function canon(string $value): string
    {
        return (string) preg_replace('/[^a-z0-9]+/', '', mb_strtolower($this->clean($value)));
    }

    private function clean(?string $value): string
    {
        $value = html_entity_decode((string) $value, ENT_QUOTES | ENT_HTML5, 'UTF-8');
        $value = str_replace("\xC2\xA0", ' ', $value);

        return trim((string) preg_replace('/\s+/u', ' ', $value));
    }

    /** The PDF bytes sent as base64 by the scan window (empty string when none). */
    private function getPdf(Request $request): string
    {
        $data = $request->getParsedBody();
        $raw = is_object($data) ? ($data->pdf ?? '') : (is_array($data) ? ($data['pdf'] ?? '') : '');

        if (!is_string($raw) || $raw === '' || strlen($raw) > 14000000) {
            return '';
        }

        $bytes = base64_decode($raw, true);

        return $bytes === false ? '' : $bytes;
    }

    /** Finds an allowed voucher link in a PDF: link annotations, text, and compressed streams. */
    private function urlFromPdf(string $bytes): ?string
    {
        if (!str_starts_with($bytes, '%PDF')) {
            return null;
        }

        $chunks = [$bytes];

        if (preg_match_all('/stream\r?\n(.*?)\r?\nendstream/s', $bytes, $m)) {
            foreach (array_slice($m[1], 0, 3000) as $stream) {
                $plain = @gzuncompress($stream);

                if ($plain === false && strlen($stream) > 2) {
                    $plain = @gzinflate(substr($stream, 2));
                }

                if (is_string($plain) && $plain !== '') {
                    $chunks[] = $plain;
                }
            }
        }

        foreach ($chunks as $chunk) {
            if (!preg_match_all('~https?://[^\s<>()\\\\"\'\x00-\x1f]+~i', $chunk, $mm)) {
                continue;
            }

            foreach ($mm[0] as $candidate) {
                $host = strtolower((string) parse_url($candidate, PHP_URL_HOST));

                if (in_array($host, self::ALLOWED_HOSTS, true)) {
                    return rtrim($candidate, '.,;');
                }
            }
        }

        return null;
    }

    private function getUrl(Request $request): string
    {
        $data = $request->getParsedBody();

        if (is_object($data)) {
            return trim((string) ($data->url ?? ''));
        }

        if (is_array($data)) {
            return trim((string) ($data['url'] ?? ''));
        }

        return '';
    }

    /** Explains what the voucher page contained when no passengers were found. */
    private function describeProblem(array $voucher): string
    {
        $text = (string) ($voucher['text'] ?? '');

        if (preg_match('/sign\s*in/i', $text) && preg_match('/password/i', $text)) {
            return 'The portal returned its login page instead of the voucher (the voucher needs a login).';
        }

        $seen = [];

        foreach ((array) ($voucher['tables'] ?? []) as $table) {
            $seen[] = $table['type'] . ' (' . count($table['rows']) . ' rows: ' . implode(' | ', array_slice($table['headers'], 0, 8)) . ')';
        }

        return 'No passenger (Mutamer) rows were found in the voucher. Page title: "' . mb_substr((string) ($voucher['title'] ?? ''), 0, 60)
            . '". Tables found: ' . ($seen ? implode('; ', array_slice($seen, 0, 6)) : 'none')
            . '. Page text starts: "' . mb_substr($text, 0, 140) . '".';
    }

    private function fail(string $message): array
    {
        return ['success' => false, 'message' => $message];
    }
}