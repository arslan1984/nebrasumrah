<?php

namespace Espo\Custom\Classes\HotelKurki\Umrah;

use Espo\ORM\EntityManager;

/**
 * Live Umrah packages feed. When "Use live API" is ON, every row of the feed is a CRM package (key API|PackageOid):
 * prices, seats, hotels, dates and flights follow the feed. When OFF, the sheet (Pricer) is used again.
 */
class ApiSync
{
    public static function dir(): string { return dirname(__DIR__, 6) . '/data'; }

    public static function cfg(): array
    {
        $f = self::dir() . '/umrah-api.json';
        $c = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;

        return is_array($c) ? $c + ['url' => '', 'enabled' => false] : ['url' => '', 'enabled' => false];
    }

    public static function saveCfg(array $c): void { file_put_contents(self::dir() . '/umrah-api.json', json_encode($c)); }

    public static function active(): bool { $c = self::cfg(); return !empty($c['enabled']) && $c['url'] !== ''; }

    public static function status(): array
    {
        $f = self::dir() . '/umrah-api-status.json';
        $s = is_file($f) ? json_decode((string) file_get_contents($f), true) : null;
        $c = self::cfg();

        return ['enabled' => !empty($c['enabled']), 'configured' => $c['url'] !== ''] + (is_array($s) ? $s : ['at' => '', 'ok' => null, 'message' => 'Not synced yet.']);
    }

    private static function setStatus(bool $ok, string $msg, array $n = []): void
    {
        file_put_contents(self::dir() . '/umrah-api-status.json', json_encode(['at' => date('Y-m-d H:i:s'), 'ts' => time(), 'ok' => $ok, 'message' => $msg, 'counts' => $n]));
    }

    /** HKCHG75: true when two values mean the same thing (1 = 1.00, "5" = 5, equal json) so unchanged packages are not counted as changed */
    private static function same($x, $y): bool
    {
        if (($x === null || $x === '') && ($y === null || $y === '')) { return true; }
        if (is_numeric($x) && is_numeric($y)) { return abs((float) $x - (float) $y) < 0.005; }
        if (is_array($x) || is_object($x)) { $x = json_encode($x); }
        if (is_array($y) || is_object($y)) { $y = json_encode($y); }

        return (string) $x === (string) $y;
    }

    private static function fetch(string $url): array
    {
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 120, CURLOPT_CONNECTTIMEOUT => 15, CURLOPT_ENCODING => '', CURLOPT_FOLLOWLOCATION => true, CURLOPT_HTTPHEADER => ['Accept: application/json']]);
        $raw = curl_exec($ch);
        $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err = curl_error($ch);
        curl_close($ch);

        if ($raw === false || $code !== 200) {
            throw new \RuntimeException('The API did not answer (' . ($err ?: 'HTTP ' . $code) . ').');
        }

        $d = json_decode($raw, true);

        if (!is_array($d) || ($d && !isset($d[0]['PackageOid']))) {
            throw new \RuntimeException('The API answer was not understood.');
        }

        return $d;
    }

    private static function bag($v): string
    {
        return trim(preg_replace('/\s*KG\s*$/i', '', (string) $v));
    }

    private static function hm(float $s): string
    {
        $s = (int) $s % 86400;

        return sprintf('%02d:%02d', intdiv($s, 3600), intdiv($s % 3600, 60));
    }

    private static function dist($v): string
    {
        $v = trim((string) $v);

        return $v !== '' && is_numeric($v) ? $v . ' M' : strtoupper($v);
    }

    private static function sector(EntityManager $em, string $code): array
    {
        $s = $em->getRDBRepository('CSector')->where(['code' => $code])->findOne();

        return $s ? [$s->getId(), (string) $s->get('name')] : ['', $code];
    }

    private static function leg(EntityManager $em, array $air, string $from, string $to, string $date, $no, $etd, $eta, string $bag): array
    {
        [$ai, $an] = self::sector($em, $from);
        [$bi, $bn] = self::sector($em, $to);
        $nextDay = (float) $eta < (float) $etd;
        $arr = $nextDay ? date('Y-m-d', strtotime($date . ' +1 day')) : $date;

        return ['airlineId' => $air['id'], 'airlineName' => $air['name'], 'flightCode' => $air['code'], 'flightNo' => (string) $no, 'baggage' => $bag, 'meal' => 'No',
            'depId' => $ai, 'depName' => $an, 'depCode' => $from, 'destId' => $bi, 'destName' => $bn, 'destCode' => $to, 'depDate' => $date, 'arrDate' => $arr, 'depTime' => self::hm((float) $etd), 'arrTime' => self::hm((float) $eta)];
    }

    private static function airline(EntityManager $em, string $code, string $label): ?array
    {
        $name = trim(preg_replace('/^[A-Z0-9]{2}\s*-\s*/', '', $label));
        $best = null;

        foreach ($em->getRDBRepository('CFlight')->find() as $f) {
            $fc = strtoupper(trim((string) $f->get('code')));
            $fn = strtoupper(trim((string) $f->get('name')));
            $hit = ($fc !== '' && $fc === strtoupper($code)) || ($name !== '' && ($fn === strtoupper($name) || strpos($fn, strtoupper($name)) !== false || strpos(strtoupper($name), $fn) !== false && $fn !== ''));

            if ($hit && (!$best || ($f->get('logoId') && !$best->get('logoId')))) {
                $best = $f;
            }
        }

        if (!$best) {
            $best = $em->getNewEntity('CFlight');
            $best->set(['name' => $name ?: $code, 'code' => $code]);
            $em->saveEntity($best);
        }

        return ['id' => $best->getId(), 'name' => (string) $best->get('name'), 'code' => (string) $best->get('code')];
    }

    /** @return array{created:int,updated:int,closed:int,rows:int,skipped:int,sample:array} */
    public static function run(EntityManager $em, bool $dry = false): array
    {
        @set_time_limit(600);
        @ini_set('memory_limit', '1024M');
        $c = self::cfg();

        try {
            $rows = self::fetch((string) $c['url']);
            $n = ['created' => 0, 'updated' => 0, 'closed' => 0, 'rows' => count($rows), 'skipped' => 0, 'sample' => []];
            $keep = [];
            $today = date('Y-m-d');
            $airs = [];

            foreach ($rows as $r) {
                $key = 'API|' . $r['PackageOid'];
                $dep = substr((string) ($r['DepartureDate'] ?? $r['TravelDate']), 0, 10);

                if (empty($r['Active']) || !empty($r['DisableForCustomer']) || $dep < $today) {
                    $n['skipped']++;
                    continue;
                }

                $keep[$key] = 1;
                $arrD = substr((string) $r['ArrivalDate'], 0, 10);
                $ac = (string) ($r['AirlineID'] ?? '');
                $air = $airs[$ac] ?? ($dry ? ['id' => '', 'name' => $ac, 'code' => $ac] : ($airs[$ac] = self::airline($em, $ac, (string) ($r['Airline'] ?? $ac))));
                $f = (string) $r['SectorFrom'];
                $out = [self::leg($em, $air, (string) $r['DepartureSectorFrom'], (string) $r['DepartureSectorTo'], $dep, $r['DepartureFligntNo'] ?? '', $r['DepartureETD'] ?? 0, $r['DepartureETA'] ?? 0, self::bag($r['DepartureBaggage'] ?? ''))];
                $in = [self::leg($em, $air, (string) $r['ArrivalSectorFrom'], (string) $r['ArrivalSectorTo'], $arrD, $r['ArrivalFligntNo'] ?? '', $r['ArrivalETD'] ?? 0, $r['ArrivalETA'] ?? 0, self::bag($r['ArrivalBaggage'] ?? ''))];
                $pr = ['Sharing' => (float) $r['Sharing'], 'Quad' => (float) $r['QuadRoom'], 'Triple' => (float) $r['TripleRoom'], 'Double' => (float) $r['DoubleRoom']];
                $child = (float) ($r['ChildWithoutBed'] ?? 0);
                $infant = (float) ($r['InfantPrice'] ?? 0);
                $total = (int) $r['TotalSeats'];
                $avail = max(0, (int) $r['AvailableSeats']);
                $p = $em->getRDBRepository('CPackage')->where(['umrahKey' => $key])->findOne();

                if ($p && $p->get('status') === 'Sold') {
                    continue;
                }

                $isNew = !$p;

                if ($dry) {
                    $n[$isNew ? 'created' : 'updated']++;

                    if (count($n['sample']) < 5) {
                        $n['sample'][] = trim($r['GroupTitle'] . ' | ' . $r['MakkahHotel'] . ' / ' . $r['MedinahHotel'] . ' | Sharing ' . number_format($pr['Sharing']) . ' | seats ' . $avail) . ($isNew ? ' (new)' : ' (update)');
                    }

                    continue;
                }

                if ($isNew) {
                    $p = $em->getNewEntity('CPackage');
                    $p->set('umrahKey', $key);
                    $p->set('groupType', 'Return/Two way');
                }

                $p->set(['airlineId' => $air['id'], 'pnr' => (string) ($r['GroupCode'] ?? ''), 'totalSeats' => max(1, $total), 'maxChildSeat' => min(max(1, $total), 5),
                    'status' => $avail > 0 ? 'Opened' : 'Unopened', 'roe' => 1, 'outbound' => json_encode($out), 'inbound' => json_encode($in),
                    'departureDate' => $dep, 'route' => strtoupper($f . '-' . $r['SectorTo']), 'sectorCount' => 2,
                    'makkahHotel' => strtoupper((string) $r['MakkahHotel']), 'madinahHotel' => strtoupper((string) $r['MedinahHotel']), 'makkahNights' => (int) $r['MakkahNights'], 'madinahNights' => (int) $r['MedinahNights'],
                    'makkahDistance' => self::dist($r['MakkahHotelDistance'] ?? ''), 'madinahDistance' => self::dist($r['MedinahHotelDistance'] ?? ''),
                    'seatsBooked' => (int) $r['ReservedSeats'], 'seatsLeft' => $avail, 'infantTicket' => $infant, 'childTicket' => 0, 'adultTicket' => 0,
                    'adultTotalSharing' => $pr['Sharing'], 'adultTotalQuad' => $pr['Quad'], 'adultTotalTriple' => $pr['Triple'], 'adultTotalDouble' => $pr['Double'], 'adultTotalQuint' => 0,
                    'childTotalSharing' => $pr['Sharing'] ? $child : 0, 'childTotalQuad' => $pr['Quad'] ? $child : 0, 'childTotalTriple' => $pr['Triple'] ? $child : 0, 'childTotalDouble' => $pr['Double'] ? $child : 0,
                    'description' => 'LIVE API ' . ($r['PackageCode'] ?? '')]);
                $changed = $isNew;

                foreach ($p->getAttributeList() as $a) {
                    if ($p->isAttributeChanged($a) && !self::same($p->getFetched($a), $p->get($a))) { $changed = true; break; }
                }

                if ($changed) {
                    $em->saveEntity($p, ['skipHooks' => true]);
                    $n[$isNew ? 'created' : 'updated']++;
                }

                $lot = $em->getRDBRepository('CPackageLot')->where(['packageId' => $p->getId()])->findOne();

                if (!$lot) {
                    $lot = $em->getNewEntity('CPackageLot');
                    $lot->set(['packageId' => $p->getId(), 'minAdultSeat' => 1]);
                }

                $lot->set(['name' => trim((string) $r['GroupTitle']) . ' - ' . $avail . ' SEATS', 'seatsOpened' => $total, 'infantPrice' => $infant,
                    'adultSharing' => $pr['Sharing'] ?: null, 'adultQuad' => $pr['Quad'] ?: null, 'adultTriple' => $pr['Triple'] ?: null, 'adultDouble' => $pr['Double'] ?: null,
                    'childSharing' => $pr['Sharing'] ? $child : null, 'childQuad' => $pr['Quad'] ? $child : null, 'childTriple' => $pr['Triple'] ? $child : null, 'childDouble' => $pr['Double'] ? $child : null]);

                try {
                    $em->saveEntity($lot);
                } catch (\Throwable $e) {
                    /* seats already booked: keep the old seat count */
                }
            }

            if (!$dry) {
                foreach ($em->getRDBRepository('CPackage')->where(['umrahKey*' => 'API|%', 'status' => 'Opened'])->find() as $p) {
                    if (!isset($keep[(string) $p->get('umrahKey')])) {
                        $p->set('status', 'Unopened');
                        $em->saveEntity($p, ['skipHooks' => true]);
                        $n['closed']++;
                    }
                }

                /* the sheet packages stay closed while the API is the source */
                foreach ($em->getRDBRepository('CPackage')->where(['umrahKey!=' => null, 'status' => 'Opened'])->find() as $p) {
                    if (strpos((string) $p->get('umrahKey'), 'API|') !== 0 && (string) $p->get('umrahKey') !== '') {
                        $p->set('status', 'Unopened');
                        $em->saveEntity($p, ['skipHooks' => true]);
                    }
                }

                self::setStatus(true, $n['created'] . ' new, ' . $n['updated'] . ' updated, ' . $n['closed'] . ' closed.', $n);
            }

            return $n;
        } catch (\Throwable $e) {
            if (!$dry) {
                self::setStatus(false, $e->getMessage());
            }

            throw $e;
        }
    }

    /** Switch between the live API and the sheet. */
    public static function mode(EntityManager $em, bool $on): array
    {
        $c = self::cfg();
        $c['enabled'] = $on;
        self::saveCfg($c);

        if ($on) {
            return self::run($em);
        }

        foreach ($em->getRDBRepository('CPackage')->where(['umrahKey*' => 'API|%', 'status' => 'Opened'])->find() as $p) {
            $p->set('status', 'Unopened');
            $em->saveEntity($p, ['skipHooks' => true]);
        }

        $n = Pricer::recalc($em, Pricer::load($em));
        self::setStatus(true, 'Live API is off. The sheet prices are used.', $n);

        return $n;
    }
}
