<?php

namespace Espo\Custom\Classes\HotelKurki\Mofa;

/** Turns MOFA "Mutamers Report" rows into CMofaEntry fields. The sheet's own column titles are kept and matched by name. */
class MofaMapper
{
    /** sheet title (normalised) => [field, kind] */
    public const COLUMNS = [
        'agentnumber' => ['agentNumber', 's'],
        'agentname' => ['agentName', 'u'],
        'subagentcode' => ['subAgentCode', 's'],
        'subagentname' => ['subAgentName', 'u'],
        'countryofagent' => ['agentCountry', 'u'],
        'groupnumber' => ['groupNumber', 's'],
        'groupname' => ['groupName', 'u'],
        'mutamername' => ['name', 'u'],
        'mutamercode' => ['mutamerCode', 's'],
        'nationality' => ['nationality', 'u'],
        'age' => ['age', 'int'],
        // The sheet calls this column "IncentiveDiscountType" but it holds the gender (Male / Female).
        'incentivediscounttype' => ['gender', 'gender'],
        'passportnumber' => ['passportNumber', 'u'],
        'passportexpirydate' => ['passportExpiryDate', 'date'],
        'entrydate' => ['entryDate', 'date'],
        'entrytime' => ['entryTime', 'time'],
        'arrivalflightnumber' => ['arrivalFlightNumber', 'u'],
        'entryport' => ['entryPort', 'u'],
        'exitdate' => ['exitDate', 'date'],
        'exittime' => ['exitTime', 'time'],
        'departureflightnumber' => ['departureFlightNumber', 'u'],
        'exitport' => ['exitPort', 'u'],
        'numberofstaydays' => ['numberOfStayDays', 'int'],
        'programduration' => ['programDuration', 'int'],
        'bordernumber' => ['borderNumber', 's'],
        'visanumber' => ['visaNumber', 's'],
        'visaissuedate' => ['visaIssueDate', 'datetime'],
        'visatype' => ['visaType', 'u'],
        'mofanumber' => ['mofaNumber', 's'],
        'mutamerstatus' => ['mutamerStatus', 's'],
        'exitstatus' => ['exitStatus', 's'],
        'individualumrahb2c' => ['individualUmrahB2c', 's'],
        'currentlyinkingdom' => ['currentlyInKingdom', 's'],
        'periodofstay' => ['periodOfStay', 's'],
        'visaextension' => ['visaExtension', 's'],
        'umrahpermitissuance' => ['umrahPermitIssuance', 's'],
        'additionalgardenpermitissuance' => ['additionalGardenPermitIssuance', 's'],
    ];

    public const REQUIRED = ['mutamerCode' => 'Mutamer Code', 'name' => 'Mutamer Name', 'groupNumber' => 'Group Number', 'passportNumber' => 'Passport Number'];

    private static function norm(string $s): string
    {
        return preg_replace('/[^a-z0-9]/', '', strtolower($s));
    }

    private static function clean(string $v): string
    {
        $v = str_replace(["\u{202F}", "\u{00A0}"], ' ', $v);

        return trim($v);
    }

    /** @return array{0: ?string, 1: ?string} [date Y-m-d, time H:i] from "6/15/2026 9:27:45 AM" or an Excel serial number. */
    public static function dt(string $v): array
    {
        $v = self::clean($v);

        if ($v === '') {
            return [null, null];
        }

        if (preg_match('/^\d+(\.\d+)?$/', $v) && (float) $v > 20000) {
            $ts = (int) round(((float) $v - 25569) * 86400);

            return [gmdate('Y-m-d', $ts), gmdate('H:i', $ts)];
        }

        foreach (['n/j/Y g:i:s A', 'n/j/Y g:i A', 'n/j/Y', 'd-m-Y', 'Y-m-d H:i:s', 'Y-m-d'] as $f) {
            $d = \DateTime::createFromFormat('!' . $f, $v);
            $e = \DateTime::getLastErrors();

            if ($d && (!$e || ($e['warning_count'] == 0 && $e['error_count'] == 0))) {
                return [$d->format('Y-m-d'), $d->format('H:i')];
            }
        }

        return [null, null];
    }

    /**
     * @param array<int, array<int, string>> $rows first row = titles
     * @return array{rows: array, issues: array, unknownColumns: array, missingColumns: array}
     */
    public static function map(array $rows): array
    {
        $head = array_shift($rows) ?? [];
        $index = [];
        $unknown = [];

        foreach ($head as $i => $title) {
            $k = self::norm((string) $title);

            if ($k === '') {
                continue;
            }

            if (isset(self::COLUMNS[$k])) {
                $index[$i] = self::COLUMNS[$k];
            } else {
                $unknown[] = trim((string) $title);
            }
        }

        $missing = [];
        $have = array_map(fn($c) => $c[0], $index);

        foreach (self::REQUIRED as $f => $label) {
            if (!in_array($f, $have, true)) {
                $missing[] = $label;
            }
        }

        $out = [];
        $issues = [];
        $seen = [];

        foreach ($rows as $n => $r) {
            $line = $n + 2;

            if (!array_filter($r, fn($x) => trim((string) $x) !== '')) {
                continue;
            }

            $e = [];

            foreach ($index as $i => [$field, $kind]) {
                $v = self::clean((string) ($r[$i] ?? ''));

                switch ($kind) {
                    case 'u':
                        $v = mb_strtoupper(preg_replace('/\s+/u', ' ', $v));
                        break;
                    case 'gender':
                        $g = strtolower($v);
                        $v = in_array($g, ['male', 'm'], true) ? 'Male' : (in_array($g, ['female', 'f'], true) ? 'Female' : '');
                        break;
                    case 'date':
                        $v = self::dt($v)[0];
                        break;
                    case 'time':
                        $v = self::dt($v)[1];
                        $v = $v === '00:00' ? '' : $v; // the sheet puts a date-only value here when the time is unknown
                        break;
                    case 'datetime':
                        [$d, $t] = self::dt($v);
                        $v = $d ? $d . ' ' . ($t ?: '00:00') . ':00' : null;
                        break;
                    case 'int':
                        $v = $v === '' ? null : (int) $v;
                        break;
                }

                $e[$field] = $v === '' ? null : $v;
            }

            // Name as printed on the sheet: "<name>  <father's name>" (two or more spaces between them).
            $raw = self::clean((string) ($r[array_search('name', $have, true)] ?? ''));
            $parts = preg_split('/\s{2,}/u', $raw);

            if (count($parts) === 2) {
                $e['givenName'] = mb_strtoupper(trim($parts[0]));
                $e['fatherName'] = mb_strtoupper(trim($parts[1]));
            }

            $e['_row'] = $line;
            $bad = [];

            foreach (self::REQUIRED as $f => $label) {
                if (empty($e[$f])) {
                    $bad[] = $label . ' is empty';
                }
            }

            if (!empty($e['mutamerCode'])) {
                if (isset($seen[$e['mutamerCode']])) {
                    $bad[] = 'Mutamer Code repeated (also on row ' . $seen[$e['mutamerCode']] . ')';
                }

                $seen[$e['mutamerCode']] = $line;
            }

            if (!empty($e['entryDate']) && !empty($e['exitDate']) && $e['exitDate'] < $e['entryDate']) {
                $bad[] = 'Exit Date is before Entry Date';
            }

            if (!empty($e['passportExpiryDate']) && !empty($e['entryDate']) && $e['passportExpiryDate'] < $e['entryDate']) {
                $bad[] = 'Passport expired before entry';
            }

            if ($bad) {
                $issues[] = ['row' => $line, 'name' => $e['name'] ?? '', 'problems' => $bad, 'blocking' => (bool) array_filter($bad, fn($b) => str_contains($b, 'empty') || str_contains($b, 'repeated'))];
            }

            $out[] = $e;
        }

        return ['rows' => $out, 'issues' => $issues, 'unknownColumns' => $unknown, 'missingColumns' => $missing];
    }
}
