<?php

namespace Espo\Custom\Controllers;

use Espo\Custom\Classes\HotelKurki\Mofa\Live;
use Espo\Core\Acl;
use Espo\Core\Api\Request;
use Espo\Core\Api\Response;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\Utils\Metadata;
use Espo\Core\Utils\Util;
use Espo\Custom\Classes\HotelKurki\Mofa\MofaMapper;
use Espo\Custom\Classes\HotelKurki\Mofa\XlsxReader;
use Espo\ORM\EntityManager;

/**
 * MOFA register: reads the MOFA "Mutamers Report" (.xlsx), keeps every mutamer's visa / MoFA / flight data,
 * and builds Travel Vouchers from a MOFA group.
 *   POST /Mofa/Parse         {fileName, data(base64)}          -> rows + preview (nothing saved)
 *   POST /Mofa/Import        {rows[], fileName, update}        -> saves a chunk of rows
 *   GET  /Mofa/Groups                                           -> one line per MOFA group
 *   POST /Mofa/CreateVoucher {groupNumber}                      -> Travel Voucher from the group's mutamers
 */
class MofaRegister
{
    public function __construct(private Acl $acl, private EntityManager $em, private Metadata $metadata, private \Espo\Entities\User $user) {}

    private function body(Request $r): array
    {
        return json_decode(json_encode((array) $r->getParsedBody()), true) ?: [];
    }

    private function check(string $scope, string $action): void
    {
        if (!$this->acl->checkScope($scope, $action)) {
            throw new Forbidden();
        }
    }

    public function postActionParse(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'create');
        $d = $this->body($request);
        $raw = base64_decode((string) ($d['data'] ?? ''), true);

        if (!$raw || strlen($raw) < 100) {
            throw new BadRequest('No file received.');
        }

        $tmp = tempnam(sys_get_temp_dir(), 'mofa');
        file_put_contents($tmp, $raw);

        try {
            $rows = XlsxReader::read($tmp);
        } catch (\Throwable $e) {
            throw new BadRequest($e->getMessage());
        } finally {
            @unlink($tmp);
        }

        $m = MofaMapper::map($rows);

        $existing = [];
        $codes = array_values(array_filter(array_column($m['rows'], 'mutamerCode')));

        foreach (array_chunk($codes, 500) as $chunk) {
            foreach ($this->em->getRDBRepository('CMofaEntry')->select(['mutamerCode', 'hotelVoucherId'])->where(['mutamerCode' => $chunk])->find() as $e) {
                $existing[$e->get('mutamerCode')] = $e->get('hotelVoucherId') ?: true;
            }
        }

        $groups = [];

        foreach ($m['rows'] as &$r) {
            $r['exists'] = isset($existing[$r['mutamerCode'] ?? '']);
            $g = $r['groupNumber'] ?? '-';
            $groups[$g] ??= ['groupNumber' => $g, 'groupName' => $r['groupName'] ?? '', 'pax' => 0, 'male' => 0, 'female' => 0, 'new' => 0, 'entry' => null, 'exit' => null, 'flights' => []];
            $x = &$groups[$g];
            $x['pax']++;
            $x['male'] += ($r['gender'] ?? '') === 'Male' ? 1 : 0;
            $x['female'] += ($r['gender'] ?? '') === 'Female' ? 1 : 0;
            $x['new'] += $r['exists'] ? 0 : 1;

            if (!empty($r['entryDate']) && (!$x['entry'] || $r['entryDate'] < $x['entry'])) {
                $x['entry'] = $r['entryDate'];
            }

            if (!empty($r['exitDate']) && (!$x['exit'] || $r['exitDate'] > $x['exit'])) {
                $x['exit'] = $r['exitDate'];
            }

            foreach (['arrivalFlightNumber', 'departureFlightNumber'] as $f) {
                if (!empty($r[$f])) {
                    $x['flights'][$r[$f]] = true;
                }
            }

            unset($x);
        }

        unset($r);

        foreach ($groups as &$g) {
            $g['flights'] = array_keys($g['flights']);
        }

        unset($g);

        return [
            'rows' => $m['rows'],
            'issues' => $m['issues'],
            'unknownColumns' => $m['unknownColumns'],
            'missingColumns' => $m['missingColumns'],
            'groups' => array_values($groups),
            'total' => count($m['rows']),
            'existing' => count(array_filter($m['rows'], fn($r) => $r['exists'])),
        ];
    }

    public function postActionImport(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'create');
        $d = $this->body($request);
        $update = !isset($d['update']) || $d['update'];
        $batch = mb_substr((string) ($d['fileName'] ?? ''), 0, 200);
        $fields = array_map(fn($c) => $c[0], MofaMapper::COLUMNS);
        $fields = array_merge($fields, ['givenName', 'fatherName']);
        $res = ['created' => 0, 'updated' => 0, 'skipped' => 0, 'errors' => []];
        $run = mb_substr((string) ($d['runId'] ?? ''), 0, 40);
        $touched = [];

        foreach ((array) ($d['rows'] ?? []) as $r) {
            $code = (string) ($r['mutamerCode'] ?? '');

            if ($code === '' || empty($r['name']) || empty($r['groupNumber'])) {
                $res['errors'][] = ['row' => $r['_row'] ?? null, 'error' => 'Mutamer Code, Name and Group Number are required'];
                continue;
            }

            try {
                $e = $this->em->getRDBRepository('CMofaEntry')->where(['mutamerCode' => $code])->findOne();
                $new = !$e;

                if ($e && !$update) {
                    $res['skipped']++;
                    continue;
                }

                $e ??= $this->em->getNewEntity('CMofaEntry');

                foreach ($fields as $f) {
                    if (array_key_exists($f, $r)) {
                        $e->set($f, $r[$f]);
                    }
                }

                $e->set('importBatch', $batch);
                $e->set('importedAt', gmdate('Y-m-d H:i:s'));
                $e->set('importRun', $run);
                $e->set('missingFromLatest', false);
                $this->em->saveEntity($e);

                if (!$new && $e->get('hotelVoucherId')) {
                    $touched[(string) $e->get('hotelVoucherId')] = true;
                }

                $res[$new ? 'created' : 'updated']++;
            } catch (\Throwable $ex) {
                $res['errors'][] = ['row' => $r['_row'] ?? null, 'error' => $ex->getMessage()];
            }
        }

        foreach (array_keys($touched) as $vid) {
            try {
                $this->syncVoucher((string) $vid);
            } catch (\Throwable $ex) {
                $res['errors'][] = ['row' => null, 'error' => 'Voucher ' . $vid . ' could not be refreshed: ' . $ex->getMessage()];
            }
        }

        return $res;
    }

    /** After the last block of a MOFA file: mutamers that are in the register but not in this file are flagged. {runId} */
    public function postActionFinish(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'edit');
        $d = $this->body($request);
        $run = mb_substr((string) ($d['runId'] ?? ''), 0, 40);

        if ($run === '') {
            throw new BadRequest('Run id missing.');
        }

        $pdo = $this->em->getPDO();
        $st = $pdo->prepare("UPDATE c_mofa_entry SET missing_from_latest = (import_run IS NULL OR import_run <> ?) WHERE deleted = 0");
        $st->execute([$run]);
        $n = (int) $pdo->query("SELECT COUNT(*) FROM c_mofa_entry WHERE deleted = 0 AND missing_from_latest = 1")->fetchColumn();

        return ['missing' => $n];
    }

    private function routeOf($e): string
    {
        $t = array_values(array_filter(preg_split('/[\s,\/\-]+/', strtoupper((string) $e->get('groupName'))), fn($x) => in_array($x, ['JED', 'MED', 'RUH', 'DMM', 'ISB', 'LHE', 'KHI', 'PEW', 'MUX', 'LYP', 'SKT', 'UET'], true)));

        return $t ? implode('-', array_slice($t, 0, 3)) : '';
    }

    private function opts(string $field): array
    {
        return (array) $this->metadata->get(['entityDefs', 'CHotelVoucher', 'fields', $field, 'options'], []);
    }

    /** "PK741" -> ["PK", "741"]: the airline code goes to the Flight box, the number to the Flight No box. */
    private static function flightParts(string $s): array
    {
        $s = strtoupper(preg_replace('/[\s\-]+/', '', $s));

        return preg_match('/^([A-Z0-9]{2})(\d{1,5})$/', $s, $m) ? [$m[1], ltrim($m[2], '0') ?: $m[2]] : ['', $s];
    }

    /**
     * Fills the voucher's flight sections from the MOFA mutamers.
     *   Departure Flight (Pakistan -> KSA): airline, flight no, Pakistan airport, arrival in KSA (MOFA entry date + time)
     *   Arrival Flight (KSA -> Pakistan): airline, flight no, departure from KSA (MOFA exit date + time), Pakistan airport
     */
    private function applyTravel($v, array $entries): void
    {
        if (!$entries) {
            return;
        }

        $mode = function (string $f) use ($entries) {
            $c = [];

            foreach ($entries as $e) {
                if ($e->get($f)) {
                    $c[$e->get($f)] = ($c[$e->get($f)] ?? 0) + 1;
                }
            }

            arsort($c);

            return $c ? (string) array_key_first($c) : '';
        };
        $put = function (string $f, $val) use ($v): void {
            if ($val !== null && $val !== '' && $v->hasAttribute($f)) {
                $v->set($f, $val);
            }
        };
        $air = $this->opts('departureFlight');
        $sec = $this->opts('departureSector');

        [$ac, $an] = self::flightParts($mode('arrivalFlightNumber'));
        [$rc, $rn] = self::flightParts($mode('departureFlightNumber'));
        $put('departureFlight', in_array($ac, $air, true) ? $ac : null);
        $put('departureFlightNo', $an);
        $put('returnFlight', in_array($rc, $air, true) ? $rc : null);
        $put('returnFlightNo', $rn);

        $dated = array_values(array_filter($entries, fn($e) => $e->get('entryDate')));
        usort($dated, fn($a, $b) => strcmp((string) $a->get('entryDate'), (string) $b->get('entryDate')));

        if ($dated) {
            $put('travelDate', $dated[0]->get('entryDate'));
            $put('depArrivalAt', $dated[0]->get('entryDate') . ' ' . ($dated[0]->get('entryTime') ?: '00:00') . ':00');
        }

        $exits = array_values(array_filter($entries, fn($e) => $e->get('exitDate')));
        usort($exits, fn($a, $b) => strcmp((string) $b->get('exitDate'), (string) $a->get('exitDate')));

        if ($exits) {
            $put('retDepartureAt', $exits[0]->get('exitDate') . ' ' . ($exits[0]->get('exitTime') ?: '00:00') . ':00');
        }

        /* Pakistan airports come from the group name, e.g. "NEBRAS 17JUL 6AUG SKT JED SKT PF" -> SKT out, SKT back */
        $ksa = ['JED', 'MED', 'RUH', 'DMM', 'ABH', 'TIF', 'YNB', 'ASM', 'SHR', 'GIZ', 'MCT'];
        $codes = [];

        foreach (preg_split('/[\s,\/\-]+/', strtoupper($mode('groupName'))) as $t) {
            if (in_array($t, ['ISB', 'LHE', 'KHI', 'PEW', 'MUX', 'LYP', 'SKT', 'UET'], true) && in_array($t, $sec, true)) {
                $codes[] = $t;
            }
        }

        if ($codes) {
            $put('departureSector', $codes[0]);
            $put('returnSector', end($codes));
        }
    }

    /** Re-reads a voucher's MOFA mutamers: names, passports, flights and dates follow the latest MOFA data. */
    private function syncVoucher(string $voucherId): void
    {
        $v = $this->em->getEntityById('CHotelVoucher', $voucherId);

        if (!$v) {
            return;
        }

        $entries = iterator_to_array($this->em->getRDBRepository('CMofaEntry')->where(['hotelVoucherId' => $voucherId])->order('name')->find(), false);
        $codes = array_map(fn($e) => (string) $e->get('mutamerCode'), $entries);
        $pass = array_map(fn($e) => (string) $e->get('passportNumber'), $entries);
        $old = json_decode((string) $v->get('mutamers'), true);
        $keep = array_values(array_filter(is_array($old) ? $old : [], fn($r) => !in_array($r['code'] ?? '', $codes, true) && !in_array($r['passport'] ?? '', $pass, true)));
        $rows = array_merge($keep, array_map(fn($e) => $this->rowOf($e), $entries));

        if ($entries) {
            $mode = function (string $f) use ($entries) {
                $c = [];

                foreach ($entries as $e) {
                    if ($e->get($f)) {
                        $c[$e->get($f)] = ($c[$e->get($f)] ?? 0) + 1;
                    }
                }

                arsort($c);

                return $c ? (string) array_key_first($c) : '';
            };
            $this->applyTravel($v, $entries);
        }

        $this->writeRows($v, $rows);
    }

    public function getActionGroups(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'read');
        $pdo = $this->em->getPDO();
        $scope = \Espo\Custom\Classes\HotelKurki\Select\ReportScope::mofaSql($this->em, $this->user);
        $sql = "SELECT group_number g, MAX(group_name) n, COUNT(*) pax,
                    SUM(gender = 'Male') male, SUM(gender = 'Female') female,
                    MIN(entry_date) entry_from, MAX(entry_date) entry_to, MIN(exit_date) exit_from, MAX(exit_date) exit_to,
                    GROUP_CONCAT(DISTINCT arrival_flight_number SEPARATOR ', ') arr,
                    GROUP_CONCAT(DISTINCT departure_flight_number SEPARATOR ', ') dep,
                    GROUP_CONCAT(DISTINCT entry_port SEPARATOR ' / ') eport,
                    SUM(mutamer_status = 'Visa Printed') pending,
                    SUM(hotel_voucher_id IS NOT NULL) linked, SUM(hotel_voucher_id IS NULL) unassigned, MAX(hotel_voucher_id) voucher_id, MAX(group_package_id) package_id,
                    MAX(sub_agent_name) sub_agent, MAX(visa_type) visa_type, MAX(agent_name) agent,
                    SUM(" . Live::inside() . ") inside, SUM(" . Live::exited() . ") exited, SUM(" . Live::late() . ") late, SUM(" . Live::notEntered() . ") notentered, SUM(" . Live::leaving() . ") leaving
                FROM c_mofa_entry WHERE deleted = 0" . $scope . " GROUP BY group_number ORDER BY MIN(COALESCE(entry_date, '9999-12-31')) DESC, group_number";
        $out = [];
        $vmap = [];

        $lv = [];

        foreach ($pdo->query("SELECT e.group_number g, MAX(v.created_at) lv FROM c_mofa_entry e JOIN c_hotel_voucher v ON v.id = e.hotel_voucher_id AND v.deleted = 0 WHERE e.deleted = 0 GROUP BY e.group_number")->fetchAll(\PDO::FETCH_ASSOC) as $x) {
            $lv[$x['g']] = $x['lv'];
        }

        foreach ($pdo->query("SELECT e.group_number g, v.id vid, v.name vname, MAX(v.created_at) vc, COUNT(*) n FROM c_mofa_entry e JOIN c_hotel_voucher v ON v.id = e.hotel_voucher_id AND v.deleted = 0 WHERE e.deleted = 0 GROUP BY e.group_number, v.id, v.name ORDER BY v.name")->fetchAll(\PDO::FETCH_ASSOC) as $vr) {
            $vmap[$vr['g']][] = ['id' => $vr['vid'], 'name' => $vr['vname'], 'created' => $vr['vc'], 'pax' => (int) $vr['n']];
        }

        foreach ($pdo->query($sql)->fetchAll(\PDO::FETCH_ASSOC) as $r) {
            $vn = null;

            if ($r['voucher_id']) {
                $v = $this->em->getEntityById('CHotelVoucher', $r['voucher_id']);
                $vn = $v ? $v->get('name') : null;
            }

            $pn = null;

            if ($r['package_id']) {
                $pk = $this->em->getEntityById('CGroupPackage', $r['package_id']);
                $pn = $pk ? $pk->get('name') : null;
            }

            $out[] = [
                'packageId' => $r['package_id'], 'packageNo' => $pn,
                'groupNumber' => $r['g'], 'lastVoucher' => $lv[$r['g']] ?? null, 'groupName' => $r['n'], 'pax' => (int) $r['pax'], 'male' => (int) $r['male'], 'female' => (int) $r['female'],
                'entryFrom' => $r['entry_from'], 'entryTo' => $r['entry_to'], 'exitFrom' => $r['exit_from'], 'exitTo' => $r['exit_to'],
                'arrivalFlights' => $r['arr'], 'departureFlights' => $r['dep'], 'entryPort' => $r['eport'],
                'pending' => (int) $r['pending'], 'linked' => (int) $r['linked'], 'unassigned' => (int) $r['unassigned'], 'vouchers' => $vmap[$r['g']] ?? [], 'voucherId' => $r['voucher_id'], 'voucherNo' => $vn,
                'subAgent' => $r['sub_agent'], 'visaType' => $r['visa_type'], 'agent' => $r['agent'], 'inside' => (int) $r['inside'], 'exited' => (int) $r['exited'], 'late' => (int) $r['late'], 'notEntered' => (int) $r['notentered'], 'leaving' => (int) $r['leaving'],
            ];
        }

        return ['list' => $out, 'total' => (int) $pdo->query('SELECT COUNT(*) FROM c_mofa_entry WHERE deleted = 0' . $scope)->fetchColumn()];
    }

    /** Mutamer rows of a Travel Voucher are kept as JSON; this turns MOFA entries into those rows. */
    private function rowOf($e): array
    {
        return ['code' => (string) $e->get('mutamerCode'), 'groupNo' => (string) $e->get('groupNumber'), 'passport' => $e->get('passportNumber'), 'name' => $e->get('mutamerName') ?: $e->get('name'), 'gender' => $e->get('gender') ?: '', 'paxType' => 'Adult', 'bed' => 'Yes'];
    }

    /** Takes the given passports out of the voucher's mutamer rows and refreshes its pax / names. */
    private function removeFromVoucher(string $voucherId, array $passports): void
    {
        $v = $this->em->getEntityById('CHotelVoucher', $voucherId);

        if (!$v) {
            return;
        }

        $rows = json_decode((string) $v->get('mutamers'), true);
        $rows = is_array($rows) ? array_values(array_filter($rows, fn($r) => !in_array($r['passport'] ?? '', $passports, true))) : [];
        $this->writeRows($v, $rows);
    }

    private function writeRows($v, array $rows): void
    {
        $n = count($rows);
        $v->set('mutamers', json_encode($rows, JSON_UNESCAPED_UNICODE));
        $v->set('guestNames', implode(', ', array_map(fn($r) => $r['name'] ?? '', $rows)));
        $v->set('pax', $n);
        $v->set('adults', $n);
        $v->set('beds', $n);
        $v->set('familyHead', $rows ? (string) ($rows[0]['name'] ?? '') : '');
        $v->set('passportNo', $rows ? (string) ($rows[0]['passport'] ?? '') : '');
        $this->em->saveEntity($v);
    }

    /** @return array<int, \Espo\ORM\Entity> */
    private function entriesByIds(array $ids): array
    {
        $ids = array_values(array_filter(array_map('strval', $ids)));

        return $ids ? iterator_to_array($this->em->getRDBRepository('CMofaEntry')->where(['id' => $ids])->order('name')->find(), false) : [];
    }

    /** New Travel Voucher for the unassigned mutamers of a group, or only for the picked ones ({groupNumber} or {ids[]}). */
    /** One-time repair: re-reads the flight sections of every voucher that has MOFA mutamers. */
    public function postActionFixTravel(Request $request, Response $response): array
    {
        $this->check('CHotelVoucher', 'edit');
        $n = 0;

        foreach ($this->em->getRDBRepository('CHotelVoucher')->find() as $v) {
            $entries = iterator_to_array($this->em->getRDBRepository('CMofaEntry')->where(['hotelVoucherId' => $v->getId()])->order('name')->find(), false);

            if (!$entries) {
                continue;
            }

            $this->applyTravel($v, $entries);

            if (!$v->get('packageName')) {
                $v->set('packageName', 'Umrah Package');
            }

            if (!$v->get('sector') && $this->routeOf($entries[0]) !== '') {
                $v->set('sector', $this->routeOf($entries[0]));
            }

            $this->em->saveEntity($v);
            $n++;
        }

        return ['fixed' => $n];
    }

    public function postActionCreateVoucher(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'read');
        $this->check('CHotelVoucher', 'create');
        $d = $this->body($request);
        $g = trim((string) ($d['groupNumber'] ?? ''));

        if (!empty($d['codes']) && is_array($d['codes'])) {
            $d['ids'] = array_map(fn($x) => $x->getId(), iterator_to_array($this->em->getRDBRepository('CMofaEntry')->where(['mutamerCode' => array_values(array_map('strval', $d['codes']))])->find(), false));
        }

        if (!empty($d['ids']) && is_array($d['ids'])) {
            $entries = $this->entriesByIds($d['ids']);
        } elseif (!empty($d['groups']) && is_array($d['groups'])) {
            $entries = iterator_to_array($this->em->getRDBRepository('CMofaEntry')->where(['groupNumber' => array_values(array_map('strval', $d['groups']))])->order('groupNumber')->order('name')->find(), false);
        } elseif ($g !== '') {
            $entries = iterator_to_array($this->em->getRDBRepository('CMofaEntry')->where(['groupNumber' => $g])->order('name')->find(), false);
        } else {
            throw new BadRequest('Pick a group or some mutamers.');
        }

        $moved = [];

        foreach ($entries as $e) {
            if ($e->get('hotelVoucherId')) {
                if (!empty($d['ids'])) {
                    $moved[(string) $e->get('hotelVoucherId')][] = $e->get('passportNumber');
                }
            }
        }

        if (empty($d['ids'])) {
            $entries = array_values(array_filter($entries, fn($e) => !$e->get('hotelVoucherId')));
        }

        if (!empty($d['count']) && (int) $d['count'] > 0) {
            $entries = array_slice($entries, 0, (int) $d['count']);
        }

        if (!$entries) {
            return ['error' => 'There are no unassigned mutamers to put on a new Travel Voucher.'];
        }

        $groups = array_unique(array_map(fn($e) => (string) $e->get('groupNumber'), $entries));
        $first = $entries[0];
        $mut = array_map(fn($e) => $this->rowOf($e), $entries);

        $mode = function (string $f) use ($entries) {
            $c = [];

            foreach ($entries as $e) {
                if ($e->get($f)) {
                    $c[$e->get($f)] = ($c[$e->get($f)] ?? 0) + 1;
                }
            }

            arsort($c);

            return $c ? (string) array_key_first($c) : '';
        };

        $entryDates = array_filter(array_map(fn($e) => $e->get('entryDate'), $entries));
        $exitDates = array_filter(array_map(fn($e) => $e->get('exitDate'), $entries));
        $n = count($entries);

        $v = $this->em->getNewEntity('CHotelVoucher');
        $set = function (string $f, $val) use ($v): void {
            if ($val !== null && $val !== '' && $v->hasAttribute($f)) {
                $v->set($f, $val);
            }
        };

        $set('status', 'Draft');
        $set('voucherDate', date('Y-m-d'));
        $set('familyHead', (string) $first->get('name'));
        $set('pax', $n);
        $set('adults', $n);
        $set('children', 0);
        $set('infants', 0);
        $set('beds', $n);
        $set('mutamers', json_encode($mut, JSON_UNESCAPED_UNICODE));
        $set('guestNames', implode(', ', array_map(fn($m) => $m['name'], $mut)));
        $set('passportNo', (string) $first->get('passportNumber'));
        $set('packageName', 'Umrah Package');

        foreach (array_filter([(string) $first->get('subAgentName'), (string) $first->get('agentName')]) as $an) {
            $ag = $this->em->getRDBRepository('CTravelAgent')->where(['name' => $an])->findOne();

            if ($ag) {
                $set('agentName', (string) $ag->get('name'));
                break;
            }
        }

        $set('sector', $this->routeOf($first));
        $this->applyTravel($v, $entries);

        $set('specialInstructions', 'MOFA group ' . implode(', ', $groups) . ' (' . $first->get('groupName') . '). Agent: ' . ($first->get('agentName') ?: '-') . ($first->get('subAgentName') ? ' / ' . $first->get('subAgentName') : '') . '. Visa and MoFA numbers are in the MOFA Register.');
        $set('description', 'MOFA group ' . implode(', ', $groups) . ' (' . $first->get('groupName') . '). ' . $n . ' mutamers, entry ' . ($entryDates ? min($entryDates) : '-') . ', exit ' . ($exitDates ? max($exitDates) : '-') . '. Visa and MoFA numbers are in the MOFA Register.');

        $this->em->saveEntity($v);

        foreach ($moved as $oldId => $passports) {
            $this->removeFromVoucher((string) $oldId, $passports);
        }

        foreach ($entries as $e) {
            $e->set('hotelVoucherId', $v->getId());
            $this->em->saveEntity($e);
        }

        return ['id' => $v->getId(), 'name' => $v->get('name'), 'pax' => $n];
    }

    /** Puts mutamers on an existing Travel Voucher (e.g. an advance / dummy reservation), moving them off any other voucher. {voucherId, ids[]} */
    public function postActionAssign(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'edit');
        $this->check('CHotelVoucher', 'edit');
        $d = $this->body($request);
        $v = $this->em->getEntityById('CHotelVoucher', (string) ($d['voucherId'] ?? ''));

        if (!$v) {
            throw new BadRequest('Travel Voucher not found.');
        }

        $entries = $this->entriesByIds((array) ($d['ids'] ?? []));

        if (!$entries) {
            throw new BadRequest('No mutamers picked.');
        }

        $old = [];

        foreach ($entries as $e) {
            $o = (string) $e->get('hotelVoucherId');

            if ($o !== '' && $o !== $v->getId()) {
                $old[$o][] = $e->get('passportNumber');
            }
        }

        foreach ($old as $oid => $passports) {
            $this->removeFromVoucher((string) $oid, $passports);
        }

        $rows = json_decode((string) $v->get('mutamers'), true);
        $rows = is_array($rows) ? $rows : [];
        $have = array_map(fn($r) => $r['passport'] ?? '', $rows);
        $added = 0;

        foreach ($entries as $e) {
            if (!in_array($e->get('passportNumber'), $have, true)) {
                $rows[] = $this->rowOf($e);
                $added++;
            }

            $e->set('hotelVoucherId', $v->getId());
            $this->em->saveEntity($e);
        }

        $this->writeRows($v, $rows);

        return ['id' => $v->getId(), 'name' => $v->get('name'), 'assigned' => count($entries), 'pax' => count($rows)];
    }

    /** Takes mutamers off their Travel Voucher so they are free again. {ids[]} */
    public function postActionUnassign(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'edit');
        $this->check('CHotelVoucher', 'edit');
        $d = $this->body($request);
        $entries = $this->entriesByIds((array) ($d['ids'] ?? []));
        $old = [];

        foreach ($entries as $e) {
            if ($e->get('hotelVoucherId')) {
                $old[(string) $e->get('hotelVoucherId')][] = $e->get('passportNumber');
            }
        }

        foreach ($old as $oid => $passports) {
            $this->removeFromVoucher((string) $oid, $passports);
        }

        foreach ($entries as $e) {
            $e->set('hotelVoucherId', null);
            $this->em->saveEntity($e);
        }

        return ['unassigned' => count($entries)];
    }

    /** Mutamers with their voucher, for the Assign page. GET /Mofa/Entries?q=&group=&state=&offset=&limit= */
    public function getActionEntries(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'read');
        $q = trim((string) $request->getQueryParam('q'));
        $g = trim((string) $request->getQueryParam('group'));
        $st = (string) $request->getQueryParam('state');
        $off = max(0, (int) $request->getQueryParam('offset'));
        $lim = min(100, max(10, (int) ($request->getQueryParam('limit') ?: 25)));
        $w = ['e.deleted = 0'];
        $p = [];

        if ($q !== '') {
            $w[] = '(e.name LIKE ? OR e.mutamer_name LIKE ? OR e.passport_number LIKE ? OR e.visa_number LIKE ? OR e.mofa_number LIKE ? OR e.mutamer_code LIKE ?)';
            array_push($p, ...array_fill(0, 6, '%' . $q . '%'));
        }

        if ($g !== '') {
            $w[] = '(e.group_number LIKE ? OR e.group_name LIKE ?)';
            array_push($p, '%' . $g . '%', '%' . $g . '%');
        }

        if ($st === 'free') {
            $w[] = 'e.hotel_voucher_id IS NULL';
        } elseif ($st === 'assigned') {
            $w[] = 'e.hotel_voucher_id IS NOT NULL';
        }

        $sc = \Espo\Custom\Classes\HotelKurki\Select\ReportScope::mofaSql($this->em, $this->user);

        if ($sc !== '') {
            $w[] = 'e.' . substr($sc, 5);
        }

        $where = implode(' AND ', $w);
        $pdo = $this->em->getPDO();
        $cnt = $pdo->prepare("SELECT COUNT(*) FROM c_mofa_entry e WHERE $where");
        $cnt->execute($p);
        $total = (int) $cnt->fetchColumn();
        $sql = $pdo->prepare("SELECT e.id, COALESCE(NULLIF(e.mutamer_name, ''), e.name) name, e.name_check nc, e.gender, e.passport_number pp, e.mutamer_code mc, e.group_number gn, e.group_name gname, e.entry_date ed, e.visa_number vn, e.mofa_number mn, e.hotel_voucher_id vid, v.name vname, e.missing_from_latest miss
            FROM c_mofa_entry e LEFT JOIN c_hotel_voucher v ON v.id = e.hotel_voucher_id AND v.deleted = 0
            WHERE $where ORDER BY " . ($vf !== '' ? 'e.name_check DESC, ' : '') . "e.group_number, e.name LIMIT $lim OFFSET $off");
        $sql->execute($p);

        return ['total' => $total, 'list' => $sql->fetchAll(\PDO::FETCH_ASSOC)];
    }

    /** Travel Vouchers to pick from. GET /Mofa/Vouchers?q= */
    public function getActionVouchers(Request $request, Response $response): array
    {
        $this->check('CHotelVoucher', 'read');
        $q = trim((string) $request->getQueryParam('q'));
        $pdo = $this->em->getPDO();
        $st = $pdo->prepare("SELECT id, name, custom_name cn, manual_no mno, family_head fh, pax, status, travel_date td FROM c_hotel_voucher
            WHERE deleted = 0 AND status <> 'Cancelled' AND (? = '' OR name LIKE ? OR custom_name LIKE ? OR manual_no LIKE ? OR family_head LIKE ? OR guest_names LIKE ?)
            ORDER BY created_at DESC LIMIT 15");
        $st->execute(array_merge([$q], array_fill(0, 5, '%' . $q . '%')));

        return ['list' => $st->fetchAll(\PDO::FETCH_ASSOC)];
    }

    /** Puts the current Mutamer Names of a voucher's MOFA entries into the voucher's mutamer rows and guest names. */
    private function refreshVoucherNames(string $vid): void
    {
        $v = $this->em->getEntityById('CHotelVoucher', $vid);
        $rows = $v ? json_decode((string) $v->get('mutamers'), true) : null;

        if (!$v || !is_array($rows)) {
            return;
        }

        $map = [];

        foreach ($this->em->getRDBRepository('CMofaEntry')->where(['hotelVoucherId' => $vid])->find() as $en) {
            $map[(string) $en->get('mutamerCode')] = (string) ($en->get('mutamerName') ?: $en->get('name'));
        }

        $head = (string) $v->get('familyHead');
        $changed = false;

        foreach ($rows as &$row) {
            $c = (string) ($row['code'] ?? '');

            if ($c !== '' && isset($map[$c]) && ($row['name'] ?? '') !== $map[$c]) {
                if ($head !== '' && $head === ($row['name'] ?? '')) {
                    $v->set('familyHead', $map[$c]);
                }

                $row['name'] = $map[$c];
                $changed = true;
            }
        }

        unset($row);

        if ($changed) {
            $v->set('mutamers', json_encode($rows, JSON_UNESCAPED_UNICODE));
            $v->set('guestNames', implode(', ', array_map(fn($r) => $r['name'] ?? '', $rows)));
            $this->em->saveEntity($v, ['hkMofaLink' => true]);
        }
    }

    private static function norm(string $s): string
    {
        return mb_strtoupper(trim((string) preg_replace('/\s+/u', ' ', $s)));
    }

    /** Mutamers whose MOFA name has no marked father's name (or all, with all=1). GET /Mofa/Names?q=&all=&offset=&limit= */
    public function getActionNames(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'read');
        $q = trim((string) $request->getQueryParam('q'));
        $off = max(0, (int) $request->getQueryParam('offset'));
        $lim = min(300, max(10, (int) ($request->getQueryParam('limit') ?: 30)));
        $w = ['e.deleted = 0'];
        $p = [];

        if (!$request->getQueryParam('all') && !$request->getQueryParam('voucher')) {
            $w[] = 'e.name_check = 1';
        }

        $vf = trim((string) $request->getQueryParam('voucher'));

        if ($vf !== '') {
            $w[] = 'e.hotel_voucher_id = ?';
            $p[] = $vf;
        }

        if ($q !== '') {
            $w[] = '(e.name LIKE ? OR e.mutamer_name LIKE ? OR e.group_number LIKE ? OR e.passport_number LIKE ?)';
            array_push($p, ...array_fill(0, 4, '%' . $q . '%'));
        }

        $where = implode(' AND ', $w);
        $pdo = $this->em->getPDO();
        $c = $pdo->prepare("SELECT COUNT(*) FROM c_mofa_entry e WHERE $where");
        $c->execute($p);
        $total = (int) $c->fetchColumn();
        $left = (int) $pdo->query("SELECT COUNT(*) FROM c_mofa_entry WHERE deleted = 0 AND name_check = 1")->fetchColumn();
        $st = $pdo->prepare("SELECT e.id, e.name full, e.mutamer_name mn, e.short_name sn, e.name_check nc, e.group_number gn, e.passport_number pp, v.name vname, e.hotel_voucher_id vid
            FROM c_mofa_entry e LEFT JOIN c_hotel_voucher v ON v.id = e.hotel_voucher_id AND v.deleted = 0
            WHERE $where ORDER BY e.group_number, e.name LIMIT $lim OFFSET $off");
        $st->execute($p);

        return ['total' => $total, 'left' => $left, 'list' => $st->fetchAll(\PDO::FETCH_ASSOC)];
    }

    /** Sets the person's own name. It must be the first words of the full MOFA name, so nothing can be mistyped. {id, name} (empty name clears it) */
    public function postActionSetName(Request $request, Response $response): array
    {
        $this->check('CMofaEntry', 'edit');
        $d = $this->body($request);
        $e = $this->em->getEntityById('CMofaEntry', (string) ($d['id'] ?? ''));

        if (!$e) {
            throw new BadRequest('Mutamer not found.');
        }

        $n = self::norm((string) ($d['name'] ?? ''));
        $full = self::norm((string) $e->get('name'));

        if ($n !== '' && $n !== $full && !str_starts_with($full . ' ', $n . ' ')) {
            throw new BadRequest('Mutamer Name must be the first words of the full name: ' . $full);
        }

        $e->set('shortName', $n === '' ? null : $n);
        $this->em->saveEntity($e);

        if ($e->get('hotelVoucherId')) {
            $this->refreshVoucherNames((string) $e->get('hotelVoucherId'));
        }

        return ['id' => $e->getId(), 'mutamerName' => $e->get('mutamerName'), 'nameCheck' => (bool) $e->get('nameCheck')];
    }

    /** One-time / repair run: fills Mutamer Name for every MOFA entry and refreshes the names on Travel Vouchers. Admin only. */
    public function postActionFixNames(Request $request, Response $response): array
    {
        if (!$this->acl->checkScope('CMofaEntry', 'edit') || !$this->acl->checkScope('CHotelVoucher', 'edit')) {
            throw new \Espo\Core\Exceptions\Forbidden();
        }

        $pdo = $this->em->getPDO();
        $pdo->exec("UPDATE c_mofa_entry SET
            mutamer_name = COALESCE(NULLIF(TRIM(short_name), ''), NULLIF(TRIM(given_name), ''), name),
            name_check = IF(COALESCE(NULLIF(TRIM(short_name), ''), NULLIF(TRIM(given_name), '')) IS NULL, 1, 0)
            WHERE deleted = 0");
        $byV = [];

        foreach ($pdo->query("SELECT hotel_voucher_id v, mutamer_code c, mutamer_name n FROM c_mofa_entry WHERE deleted = 0 AND hotel_voucher_id IS NOT NULL")->fetchAll(\PDO::FETCH_ASSOC) as $r) {
            $byV[$r['v']][$r['c']] = $r['n'];
        }

        $touched = 0;

        foreach ($byV as $vid => $map) {
            $v = $this->em->getEntityById('CHotelVoucher', (string) $vid);
            $rows = $v ? json_decode((string) $v->get('mutamers'), true) : null;

            if (!$v || !is_array($rows)) {
                continue;
            }

            $head = (string) $v->get('familyHead');
            $changed = false;

            foreach ($rows as &$row) {
                $c = (string) ($row['code'] ?? '');

                if ($c !== '' && isset($map[$c]) && ($row['name'] ?? '') !== $map[$c]) {
                    if ($head !== '' && $head === ($row['name'] ?? '')) {
                        $v->set('familyHead', $map[$c]);
                    }

                    $row['name'] = $map[$c];
                    $changed = true;
                }
            }

            unset($row);

            if ($changed) {
                $v->set('mutamers', json_encode($rows, JSON_UNESCAPED_UNICODE));
                $v->set('guestNames', implode(', ', array_map(fn($r) => $r['name'] ?? '', $rows)));
                $this->em->saveEntity($v, ['hkMofaLink' => true]);
                $touched++;
            }
        }

        return [
            'entries' => (int) $pdo->query("SELECT COUNT(*) FROM c_mofa_entry WHERE deleted = 0")->fetchColumn(),
            'needCheck' => (int) $pdo->query("SELECT COUNT(*) FROM c_mofa_entry WHERE deleted = 0 AND name_check = 1")->fetchColumn(),
            'vouchersUpdated' => $touched,
        ];
    }
}
