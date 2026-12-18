<?php

namespace Espo\Custom\Classes\HotelKurki\Umrah;

use Espo\Custom\Classes\HotelKurki\Mofa\XlsxReader;

/**
 * Reads an Umrah Packages workbook (tabs "Rates ..." with an effective From / close To date, plus the package tabs "PKG 1 .. PKG n")
 * and returns price periods, hotels and hotel pairs. Nothing is saved here: the screen shows the result and the user saves it.
 */
class RatesParser
{
    private const SKIP = ['UMR GROUP', 'UMR PACKAGE', 'ACTUAL PRICES', 'DEC INVENTORY'];

    private static function key(string $n): string
    {
        $n = strtoupper($n);
        $n = preg_replace('#(/|\bOR\b)?\s*\bSIMILAR\b#', '', $n);

        return preg_replace('/[^A-Z0-9]/', '', $n);
    }

    private static function num($v): float
    {
        $v = trim(str_replace(',', '', (string) $v));

        return is_numeric($v) ? (float) $v : 0.0;
    }

    private static function date($v): string
    {
        $v = trim((string) $v);

        if ($v === '') {
            return '';
        }

        if (is_numeric($v)) {
            return gmdate('Y-m-d', (int) round(((float) $v - 25569) * 86400));
        }

        if (preg_match('#^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$#', $v, $m)) {
            return sprintf('%04d-%02d-%02d', $m[3], $m[2], $m[1]);
        }

        $t = strtotime($v);

        return $t ? gmdate('Y-m-d', $t) : '';
    }

    private static function id(): string
    {
        return bin2hex(random_bytes(5));
    }

    /** @return array{periods:array,hotels:array,combos:array,notes:string[]} */
    public static function parse(string $path, array $plan): array
    {
        $names = [];
        $sheets = XlsxReader::readSheets($path, function (string $n) use (&$names): bool {
            if (in_array(strtoupper($n), self::SKIP, true)) {
                return false;
            }

            $names[] = $n;

            return true;
        });

        $notes = [];
        $hotels = $plan['hotels'] ?? [];
        $byKey = [];

        foreach ($hotels as $i => $h) {
            $byKey[$h['city'] . '|' . self::key((string) $h['name'])] = $i;
        }

        $periods = [];

        foreach ($sheets as $name => $rows) {
            if (!preg_match('/^Rates/i', $name)) {
                continue;
            }

            $city = '';
            $ph = [];
            $rate = ['visa' => null, 'roe' => null, 'ziarat' => null, 'transport' => null, 'rounding' => null, 'infant' => null];
            $from = '';
            $to = '';

            foreach ($rows as $r) {
                $a = trim((string) ($r[0] ?? ''));
                $b = trim((string) ($r[1] ?? ''));
                $up = strtoupper($a);

                if ($up === 'MAKKAH' || $up === 'MAKKAH HOTELS') {
                    $city = 'MAK';
                    continue;
                }

                if ($up === 'MADINA' || $up === 'MADINAH' || $up === 'MADINAH HOTELS') {
                    $city = 'MED';
                    continue;
                }

                $lb = strtoupper($b !== '' ? $b : $a);
                $val = $b !== '' ? ($r[2] ?? '') : ($r[1] ?? '');

                if (str_starts_with($lb, 'VISA')) {
                    $rate['visa'] = self::num($val);
                } elseif (str_starts_with($lb, 'R.O.E') || $lb === 'ROE') {
                    $rate['roe'] = self::num($val);
                } elseif (str_starts_with($lb, 'ZIARAT')) {
                    $rate['ziarat'] = self::num($val);
                } elseif (str_starts_with($lb, 'FROM')) {
                    $from = self::date($val);
                } elseif (str_starts_with($lb, 'TO ') || $lb === 'TO' || str_starts_with($lb, 'TO(')) {
                    $to = self::date($val);
                } elseif (str_starts_with($lb, 'ADD') || str_starts_with($lb, 'TRANSPORT') || str_starts_with($lb, 'DISCOUNT')) {
                    $rate['transport'] = self::num($val);
                } elseif (str_starts_with($lb, 'ROUND')) {
                    $rate['rounding'] = self::num($val);
                } elseif ($city !== '' && $a !== '' && count($r) >= 8 && (is_numeric(trim((string) ($r[7] ?? ''))) || is_numeric(trim((string) ($r[6] ?? ''))))) {
                    $k = $city . '|' . self::key($a);

                    if (!isset($byKey[$k])) {
                        $hotels[] = ['id' => self::id(), 'city' => $city, 'name' => strtoupper(preg_replace('/\s+/', ' ', $a)), 'location' => strtoupper($b), 'distance' => strtoupper(trim((string) ($r[2] ?? ''))), 'room' => 0, 'sharing' => 0];
                        $byKey[$k] = count($hotels) - 1;
                        $notes[] = 'New hotel added: ' . strtoupper($a);
                    }

                    $h = &$hotels[$byKey[$k]];

                    if ($b !== '') {
                        $h['location'] = strtoupper($b);
                    }

                    if (trim((string) ($r[2] ?? '')) !== '') {
                        $h['distance'] = strtoupper(trim((string) $r[2]));
                    }

                    $room = self::num($r[7] ?? 0);

                    if ($room <= 0) {
                        $room = self::num($r[6] ?? 0) * 2;
                    }

                    $e = ['id' => $h['id'], 'room' => $room, 'sharing' => self::num($r[3] ?? 0)];

                    foreach (['qd' => [4, 4], 'tpl' => [5, 3], 'dbl' => [6, 2]] as $f => [$col, $div]) {
                        $v = self::num($r[$col] ?? 0);

                        if ($v > 0 && abs($v - $room / $div) > 0.01) {
                            $e[$f] = round($v, 4);
                        }
                    }

                    unset($h);
                    $ph[] = $e;
                }
            }

            if ($from === '' || $to === '') {
                $notes[] = 'Tab "' . $name . '" skipped: it has no From / To date.';
                continue;
            }

            if ($to < $from) {
                $notes[] = 'Tab "' . $name . '" skipped: the close date is before the effective date.';
                continue;
            }

            $periods[] = ['id' => self::id(), 'from' => $from, 'to' => $to, 'label' => $name, 'rates' => $rate, 'hotels' => $ph];
        }

        if (!$periods) {
            throw new \RuntimeException('No rate tab found. A rate tab is named "Rates ..." and holds the hotel list, Visa Rate, R.O.E, Ziarat and the From / To (O/B Date) cells.');
        }

        usort($periods, fn($x, $y) => strcmp($x['from'], $y['from']));

        for ($i = 1; $i < count($periods); $i++) {
            if ($periods[$i]['from'] <= $periods[$i - 1]['to']) {
                $notes[] = 'Warning: "' . $periods[$i - 1]['label'] . '" and "' . $periods[$i]['label'] . '" overlap in dates.';
            }
        }

        /* add-on, rounding and infant are in the package tabs, not in the rate tabs */
        $addon = null;
        $round = null;
        $infant = null;
        $pairs = [];
        $order = [];
        $firstPkg = null;

        foreach ($sheets as $name => $rows) {
            if (preg_match('/^Rates/i', $name)) {
                continue;
            }

            $any = false;

            foreach ($rows as $ri => $r) {
                if (!preg_match('/^PKG\s*\d+/i', trim((string) ($r[0] ?? '')))) {
                    continue;
                }

                $any = true;
                $mkRow = $rows[$ri + 3] ?? [];
                $mdRow = $rows[$ri + 4] ?? [];
                $mk = $byKey['MAK|' . self::key((string) ($mkRow[0] ?? ''))] ?? null;
                $md = $byKey['MED|' . self::key((string) ($mdRow[0] ?? ''))] ?? null;

                if ($mk === null || $md === null) {
                    continue;
                }

                $k = $hotels[$mk]['id'] . '|' . $hotels[$md]['id'];

                if (!isset($pairs[$k])) {
                    $pairs[$k] = ['mk' => $hotels[$mk]['id'], 'md' => $hotels[$md]['id'], 'nights' => []];
                    $order[] = $k;
                }

                $nm = (int) self::num($mkRow[3] ?? 0);
                $nd = (int) self::num($mdRow[3] ?? 0);

                if ($nm > 0 && $nd > 0) {
                    $sig = $nm . '+' . $nd;
                    $pairs[$k]['nights'][$sig] = [$nm, $nd];
                }
            }

            if ($any && $firstPkg === null) {
                $firstPkg = $name;

                foreach ($rows as $r) {
                    if (strtoupper(trim((string) ($r[4] ?? ''))) === 'INFANT' && self::num($r[5] ?? 0) > 0) {
                        $infant = self::num($r[5]);
                    }
                }
            }
        }

        if ($firstPkg !== null) {
            $f = XlsxReader::readSheets($path, fn(string $n) => $n === $firstPkg, true);

            foreach ($f[$firstPkg] ?? [] as $r) {
                foreach ($r as $c) {
                    if (preg_match('/MROUND\(.*,\s*(\d+)\s*\)\s*\+\s*(\d+)/', (string) $c, $m)) {
                        $round = (float) $m[1];
                        $addon = (float) $m[2];
                        break 2;
                    }
                }
            }
        } else {
            $notes[] = 'No package tabs (PKG 1, PKG 2 ...) found: hotel pairs were not changed.';
        }

        foreach ($periods as $i => $p) {
            foreach (['transport' => $addon, 'rounding' => $round, 'infant' => $infant] as $k => $v) {
                if ($p['rates'][$k] === null) {
                    $periods[$i]['rates'][$k] = $v ?? (float) ($plan['rates'][$k] ?? 0);
                }
            }

            foreach (['visa', 'roe', 'ziarat'] as $k) {
                if ($p['rates'][$k] === null || $p['rates'][$k] <= 0) {
                    throw new \RuntimeException('Tab "' . $p['label'] . '" has no ' . strtoupper($k) . ' value.');
                }
            }
        }

        if ($addon !== null) {
            $notes[] = 'Add-on ' . $addon . ' and rounding ' . $round . ' were read from the package tabs.';
        }

        /* hotel pairs: existing pairs keep their id, pairs that are not in the workbook are switched off */
        $combos = [];
        $seen = [];

        foreach ($plan['combos'] ?? [] as $c) {
            $k = ($c['mk'] ?? '') . '|' . ($c['md'] ?? '');

            if ($pairs && isset($pairs[$k])) {
                $c['active'] = true;
                $c['nights'] = array_values($pairs[$k]['nights']);
                $seen[$k] = 1;
            } elseif ($pairs) {
                $c['active'] = false;
            }

            $combos[] = $c;
        }

        $newPairs = 0;

        foreach ($order as $k) {
            if (isset($seen[$k])) {
                continue;
            }

            $combos[] = ['id' => self::id(), 'mk' => $pairs[$k]['mk'], 'md' => $pairs[$k]['md'], 'active' => true, 'nights' => array_values($pairs[$k]['nights'])];
            $newPairs++;
        }

        if ($pairs) {
            $off = count(array_filter($combos, fn($c) => empty($c['active'])));
            $notes[] = count($pairs) . ' hotel pairs read (' . $newPairs . ' new). ' . ($off ? $off . ' old pair(s) not in the workbook were switched OFF.' : '');
        }

        return ['periods' => $periods, 'hotels' => $hotels, 'combos' => $combos, 'notes' => $notes];
    }
}
