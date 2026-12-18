<?php

namespace Espo\Custom\Classes\HotelKurki;

use Espo\Core\InjectableFactory;
use Espo\Core\Utils\Log;
use Espo\Custom\Controllers\VoucherScan;
use Espo\ORM\Entity;
use Espo\ORM\EntityManager;

/**
 * Automatic voucher importer.
 *
 * Every run (scheduled job, every minute) it:
 *  1. logs in to the portal and reads the voucher list for your hotel,
 *  2. imports every NEW voucher with an accepted status (default: Approved) into Hotel Kurki,
 *  3. marks bookings as Cancelled when the voucher was cancelled on the portal.
 *
 * Settings:  data/hotel-kurki-portal.json
 * Memory:    data/hotel-kurki-import-state.json   (which vouchers were already handled)
 * Dashboard: data/hotel-kurki-import-status.json  (shown on the Data Center card)
 */
class PortalImporter
{
    public function __construct(
        private InjectableFactory $injectableFactory,
        private EntityManager $entityManager,
        private Log $log
    ) {}

    /* ------------------------------------------------------------------
     * RUN
     * ------------------------------------------------------------------ */

    public function run(bool $manual = false): array
    {
        @set_time_limit(180);

        [$config, $configError] = $this->readConfig();

        if ($config === null) {
            return $this->finish($this->summary(false, 'Settings problem: ' . $configError), false);
        }

        if (($config['enabled'] ?? true) === false) {
            return $this->finish($this->summary(true, 'Auto import is switched off in data/hotel-kurki-portal.json.'), false);
        }

        $lock = fopen($this->path('hotel-kurki-import.lock'), 'c');

        if ($lock === false || !flock($lock, LOCK_EX | LOCK_NB)) {
            return $this->summary(true, 'Another import is still running.');
        }

        try {
            // after a failed login wait 30 minutes (automatic runs), so the portal account is never locked
            $saved = $this->readJson('hotel-kurki-import-status.json');
            $failedAt = (int) ($saved['loginFailedAt'] ?? 0);

            if (!$manual && $failedAt > time() - 1800) {
                return $this->summary(false, 'Waiting before the next login try (the last login failed). Click "Run now" to try again.');
            }

            $result = $this->import($config, $manual);

            if (!empty($saved['loginFailedAt'])) {
                $saved['loginFailedAt'] = 0;
                $this->writeJson('hotel-kurki-import-status.json', $saved);
            }

            return $this->finish($result, true);
        } catch (\Throwable $e) {
            $this->log->error('Hotel Kurki import: ' . $e->getMessage());

            if (str_contains($e->getMessage(), 'did not accept the login')) {
                $saved = $this->readJson('hotel-kurki-import-status.json');
                $saved['loginFailedAt'] = time();
                $this->writeJson('hotel-kurki-import-status.json', $saved);
            }

            return $this->finish($this->summary(false, $e->getMessage()), true);
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    /** The hotels of the portal's voucher search with their ids (for the "hotels" setting). */
    public function portalHotels(): array
    {
        [$config, $problem] = $this->readConfig();

        if ($config === null) {
            throw new \RuntimeException('Not configured: ' . $problem);
        }

        return (new PortalClient($config))->hotelOptions();
    }

    private function import(array $config, bool $manual): array
    {
        $summary = $this->summary(true, '');

        $client = new PortalClient($config);
        $list = $client->listVouchers();

        $state = $this->readJson('hotel-kurki-import-state.json');
        $state['vouchers'] = $state['vouchers'] ?? [];

        $firstRun = empty($state['initialized']);
        $cutoff = $firstRun ? strtotime('-' . max(0, (int) ($config['firstRunDays'] ?? 3)) . ' days') : null;

        $accepted = array_map('strtolower', array_map('strval', (array) ($config['importStatuses'] ?? ['Approved'])));
        $maxPerRun = max(1, (int) ($config['maxPerRun'] ?? 15));
        $started = microtime(true);
        $autoAssign = ($config['autoAssignRooms'] ?? true) !== false;
        $attempts = 0;

        /** @var VoucherScan $scanner */
        $scanner = $this->injectableFactory->create(VoucherScan::class);

        foreach ($list as $row) {
            $oid = (string) ($row['Oid'] ?? '');
            $number = trim((string) ($row['BookingNo'] ?? ''));
            $status = strtolower(trim((string) ($row['VoucherStatusDesc'] ?? '')));

            if ($oid === '') {
                continue;
            }

            $summary['checked']++;

            $known = $state['vouchers'][$oid] ?? null;
            $knownResult = (string) ($known['result'] ?? '');

            // the CRM is the truth: is there a booking for this voucher right now?
            $booking = $number !== '' ? $this->findBooking($number) : null;
            $bookingStatus = $booking ? (string) $booking->get('bookingStatus') : '';

            /* cancelled on the portal -> cancel the booking (its rooms become free) */
            if ($status === 'cancelled') {
                if ($booking && !in_array($bookingStatus, ['Cancelled', 'Checked In', 'Checked Out'], true)) {
                    $booking->set('bookingStatus', 'Cancelled');
                    $this->entityManager->saveEntity($booking);

                    $summary['cancelled']++;

                    $state['vouchers'][$oid] = ['no' => $number, 'result' => 'cancelled', 'by' => 'importer', 'at' => date('c')];
                }

                continue;
            }

            if (!in_array($status, $accepted, true)) {
                continue; // Draft / Pending: wait until it is approved
            }

            /* approved and already in the CRM */
            if ($booking) {
                // cancelled by this importer earlier, approved again on the portal -> back to Confirmed
                if ($bookingStatus === 'Cancelled' && $knownResult === 'cancelled' && ($known['by'] ?? '') === 'importer') {
                    $booking->set('bookingStatus', 'Confirmed');
                    $this->entityManager->saveEntity($booking);

                    $summary['reactivated']++;

                    $state['vouchers'][$oid] = [
                        'no' => $number,
                        'result' => 'imported',
                        'booking' => (string) $booking->get('bookingNumber'),
                        'at' => date('c'),
                    ];
                }

                continue;
            }

            /* approved, but there is no booking (never imported, or it was deleted) -> import it */
            if ($knownResult === 'old') {
                continue;
            }

            // a voucher that failed 3 times is tried again after an hour (or at once with "Run now")
            if ($knownResult === 'failed' && !$manual && strtotime((string) ($known['at'] ?? '')) > time() - 3600) {
                continue;
            }

            if ($firstRun && $cutoff !== null) {
                $date = strtotime((string) ($row['VoucherDate'] ?? ''));

                if ($date !== false && $date < $cutoff) {
                    $state['vouchers'][$oid] = ['no' => $number, 'result' => 'old', 'at' => date('c')];

                    continue;
                }
            }

            /* stop before the web request times out; the rest follows in the next run (or the next click) */
            if ($attempts >= $maxPerRun || (microtime(true) - $started) > ($manual ? 22 : 40)) {
                continue;
            }

            $attempts++;

            $tries = in_array($knownResult, ['error', 'failed'], true) ? (int) ($known['tries'] ?? 0) : 0;

            // try the voucher pages one after the other until one has the passengers
            $result = ['success' => false, 'message' => 'The voucher page could not be opened.'];

            foreach ($client->printUrls($oid) as $printUrl) {
                try {
                    $page = $client->fetchPage($printUrl);
                } catch (\Throwable $e) {
                    $page = '';
                }

                /* a voucher found through a "hotels" entry uses that entry's CRM hotel; an entry without
                   crmHotelName / keyword is matched automatically from the hotel names on the voucher */
                $entry = is_array($row['_hotel'] ?? null) ? $row['_hotel'] : null;
                $crmName = $entry !== null ? (string) ($entry['crmHotelName'] ?? '') : (string) ($config['crmHotelName'] ?? '');
                $keyword = $entry !== null ? (string) ($entry['keyword'] ?? '') : (string) ($config['hotelKeyword'] ?? '');

                $result = $scanner->importUrl($printUrl, $number, $crmName, $keyword, $page, $autoAssign);

                if (!empty($result['success']) || !str_contains((string) ($result['message'] ?? ''), 'No passenger')) {
                    break;
                }
            }

            if (empty($result['success'])) {
                $tries++;

                $state['vouchers'][$oid] = [
                    'no' => $number,
                    'result' => $tries >= 3 ? 'failed' : 'error',
                    'tries' => $tries,
                    'error' => (string) ($result['message'] ?? 'unknown error'),
                    'at' => date('c'),
                ];

                $summary['errors'][] = $number . ': ' . ($result['message'] ?? 'unknown error');

                continue;
            }

            if (!empty($result['alreadyExists'])) {
                $state['vouchers'][$oid] = ['no' => $number, 'result' => 'exists', 'at' => date('c')];
                $summary['skipped']++;

                continue;
            }

            $state['vouchers'][$oid] = [
                'no' => $number,
                'result' => 'imported',
                'booking' => (string) ($result['bookingNumber'] ?? ''),
                'at' => date('c'),
            ];

            $summary['imported']++;

            if ($autoAssign && empty($result['roomNumbers'])) {
                $summary['noRoom']++;
            }

            $summary['imports'][] = [
                'voucher' => $number,
                'booking' => (string) ($result['bookingNumber'] ?? ''),
                'guests' => (int) ($result['guestCount'] ?? 0),
                'rooms' => implode(', ', (array) ($result['roomNumbers'] ?? [])),
                'hotelMatched' => !empty($result['hotelMatched']),
                'at' => date('c'),
            ];
        }

        $state['initialized'] = true;

        $this->writeJson('hotel-kurki-import-state.json', $state);

        $parts = [$summary['checked'] . ' vouchers on the portal'];

        if ($summary['imported']) {
            $parts[] = $summary['imported'] . ' imported';
        }

        if ($summary['noRoom']) {
            $parts[] = $summary['noRoom'] . ' without a free room (assign by hand)';
        }

        if ($summary['cancelled']) {
            $parts[] = $summary['cancelled'] . ' cancelled';
        }

        if ($summary['reactivated']) {
            $parts[] = $summary['reactivated'] . ' reactivated';
        }

        if ($summary['errors']) {
            $parts[] = count($summary['errors']) . ' failed (' . $summary['errors'][0] . ')';
            $summary['ok'] = false;
        }

        if (!$summary['imported'] && !$summary['cancelled'] && !$summary['reactivated'] && !$summary['errors']) {
            $parts[] = 'nothing new';
        }

        $summary['message'] = implode(' - ', $parts);

        return $summary;
    }

    private function findBooking(string $voucherNo): ?Entity
    {
        return $this->entityManager->getRDBRepository('CBooking')->where(['voucherNo' => $voucherNo])->findOne();
    }

    /* ------------------------------------------------------------------
     * STATUS (dashboard)
     * ------------------------------------------------------------------ */

    public function status(): array
    {
        [$config, $configError] = $this->readConfig();
        $saved = $this->readJson('hotel-kurki-import-status.json');

        $today = date('Y-m-d');
        $importedToday = 0;

        foreach ((array) ($saved['recent'] ?? []) as $item) {
            if (str_starts_with((string) ($item['at'] ?? ''), $today)) {
                $importedToday++;
            }
        }

        return [
            'configured' => $config !== null,
            'configError' => $configError,
            'enabled' => $config !== null && ($config['enabled'] ?? true) !== false,
            'lastRun' => $saved['lastRun'] ?? null,
            'lastOk' => $saved['lastOk'] ?? null,
            'lastMessage' => $saved['lastMessage'] ?? '',
            'importedToday' => $importedToday,
            'importedTotal' => (int) ($saved['importedTotal'] ?? 0),
            'recent' => array_slice((array) ($saved['recent'] ?? []), 0, 5),
        ];
    }

    private function finish(array $summary, bool $remember): array
    {
        if (!$remember) {
            return $summary;
        }

        $saved = $this->readJson('hotel-kurki-import-status.json');

        $saved['lastRun'] = date('c');
        $saved['lastOk'] = $summary['ok'];
        $saved['lastMessage'] = $summary['message'];
        $saved['importedTotal'] = (int) ($saved['importedTotal'] ?? 0) + (int) $summary['imported'];

        $recent = array_merge(array_reverse($summary['imports']), (array) ($saved['recent'] ?? []));
        $saved['recent'] = array_slice($recent, 0, 50);

        $this->writeJson('hotel-kurki-import-status.json', $saved);

        return $summary;
    }

    private function summary(bool $ok, string $message): array
    {
        return [
            'ok' => $ok,
            'message' => $message,
            'checked' => 0,
            'imported' => 0,
            'skipped' => 0,
            'cancelled' => 0,
            'reactivated' => 0,
            'noRoom' => 0,
            'errors' => [],
            'imports' => [],
        ];
    }

    /* ------------------------------------------------------------------
     * FILES
     * ------------------------------------------------------------------ */

    private function path(string $name): string
    {
        return dirname(__DIR__, 5) . '/data/' . $name;
    }

    /**
     * Reads data/hotel-kurki-portal.json.
     *
     * @return array{0: ?array, 1: string}  [settings, problem]
     */
    private function readConfig(): array
    {
        $file = $this->path('hotel-kurki-portal.json');

        if (!is_file($file)) {
            $hint = is_file($file . '.txt')
                ? ' The file is called hotel-kurki-portal.json.txt - remove the ".txt" (Windows hides it unless "File name extensions" is switched on).'
                : '';

            return [null, 'file not found at ' . $file . '.' . $hint];
        }

        $raw = (string) file_get_contents($file);

        // Notepad "Unicode" saves UTF-16
        if (str_starts_with($raw, "\xFF\xFE")) {
            $raw = mb_convert_encoding(substr($raw, 2), 'UTF-8', 'UTF-16LE');
        } elseif (str_starts_with($raw, "\xFE\xFF")) {
            $raw = mb_convert_encoding(substr($raw, 2), 'UTF-8', 'UTF-16BE');
        }

        $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw) ?? $raw;

        $data = json_decode($raw, true);

        if (!is_array($data) || !$data) {
            return [null, 'the file is not valid JSON (' . json_last_error_msg() . '). Check the commas and the quotes around each value.'];
        }

        return [$data, ''];
    }

    private function readJson(string $name): array
    {
        $file = $this->path($name);

        if (!is_file($file)) {
            return [];
        }

        $raw = (string) file_get_contents($file);
        $raw = preg_replace('/^\xEF\xBB\xBF/', '', $raw) ?? $raw; // Windows Notepad adds a BOM

        $data = json_decode($raw, true);

        return is_array($data) ? $data : [];
    }

    private function writeJson(string $name, array $data): void
    {
        file_put_contents($this->path($name), (string) json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
    }
}