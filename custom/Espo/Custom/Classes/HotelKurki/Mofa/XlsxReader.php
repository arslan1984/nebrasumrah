<?php

namespace Espo\Custom\Classes\HotelKurki\Mofa;

/** Minimal .xlsx reader (first worksheet, values as text). No external libraries. */
class XlsxReader
{
    /** @return array<int, array<int, string>> rows, each row a list of cell texts */
    public static function read(string $path): array
    {
        $zip = new \ZipArchive();

        if ($zip->open($path) !== true) {
            throw new \RuntimeException('This is not a valid Excel (.xlsx) file.');
        }

        $shared = [];

        if (($ss = $zip->getFromName('xl/sharedStrings.xml')) !== false) {
            $x = simplexml_load_string(self::plain($ss));

            foreach ($x->si as $si) {
                $t = '';

                if (isset($si->t)) {
                    $t = (string) $si->t;
                } else {
                    foreach ($si->r as $r) {
                        $t .= (string) $r->t;
                    }
                }

                $shared[] = $t;
            }
        }

        $sheetName = null;
        $best = PHP_INT_MAX;

        for ($i = 0; $i < $zip->numFiles; $i++) {
            $n = $zip->getNameIndex($i);

            if (preg_match('#^xl/worksheets/sheet(\d+)\.xml$#', $n, $m) && (int) $m[1] < $best) {
                $best = (int) $m[1];
                $sheetName = $n;
            }
        }

        if (!$sheetName) {
            throw new \RuntimeException('The Excel file has no sheet.');
        }

        $xml = self::plain((string) $zip->getFromName($sheetName));
        $zip->close();

        $reader = new \XMLReader();
        $reader->XML($xml);
        $rows = [];

        while ($reader->read()) {
            if ($reader->nodeType !== \XMLReader::ELEMENT || $reader->name !== 'row') {
                continue;
            }

            $row = simplexml_load_string($reader->readOuterXml());
            $cells = [];
            $max = -1;

            $pos = -1;

            foreach ($row->c as $c) {
                $pos++;
                $col = isset($c['r']) ? self::colIndex((string) $c['r']) : $pos;
                $t = (string) $c['t'];

                if ($t === 's') {
                    $v = $shared[(int) $c->v] ?? '';
                } elseif ($t === 'inlineStr') {
                    $v = (string) $c->is->t;
                } else {
                    $v = (string) $c->v;
                }

                $cells[$col] = $v;
                $max = max($max, $col);
            }

            $out = [];

            for ($i = 0; $i <= $max; $i++) {
                $out[] = $cells[$i] ?? '';
            }

            $rows[] = $out;
        }

        return $rows;
    }

    /**
     * Reads several worksheets by name. $want(name) decides which sheets are read (big sheets can be skipped).
     * With $formulas the text of a formula cell is returned as "=formula" instead of its stored value.
     * @return array<string, array<int, array<int, string>>>
     */
    public static function readSheets(string $path, callable $want, bool $formulas = false): array
    {
        $zip = new \ZipArchive();

        if ($zip->open($path) !== true) {
            throw new \RuntimeException('This is not a valid Excel (.xlsx) file.');
        }

        $shared = [];

        if (($ss = $zip->getFromName('xl/sharedStrings.xml')) !== false) {
            $x = simplexml_load_string(self::plain($ss));

            foreach ($x->si as $si) {
                $t = '';

                if (isset($si->t)) {
                    $t = (string) $si->t;
                } else {
                    foreach ($si->r as $r) {
                        $t .= (string) $r->t;
                    }
                }

                $shared[] = $t;
            }
        }

        $wbx = (string) $zip->getFromName('xl/workbook.xml');
        $relx = (string) $zip->getFromName('xl/_rels/workbook.xml.rels');
        $target = [];

        if (preg_match_all('/<Relationship\b[^>]*>/', $relx, $rm)) {
            foreach ($rm[0] as $tag) {
                if (preg_match('/\bId="([^"]*)"/', $tag, $i) && preg_match('/\bTarget="([^"]*)"/', $tag, $t)) {
                    $target[$i[1]] = $t[1];
                }
            }
        }

        $out = [];

        preg_match_all('/<(?:\w+:)?sheet\b[^>]*>/', $wbx, $sm);

        foreach ($sm[0] as $tag) {
            if (!preg_match('/\bname="([^"]*)"/', $tag, $nm) || !preg_match('/\b(?:\w+:)?id="(rId\d+)"/', $tag, $im)) {
                continue;
            }

            $name = html_entity_decode($nm[1], ENT_QUOTES | ENT_XML1);

            if (!$want($name)) {
                continue;
            }

            $t = $target[$im[1]] ?? '';
            $file = str_starts_with($t, '/') ? ltrim($t, '/') : 'xl/' . $t;
            $raw = $zip->getFromName($file);

            if ($raw === false) {
                continue;
            }

            $reader = new \XMLReader();
            $reader->XML(self::plain($raw));
            $rows = [];
            $rowNo = 0;

            while ($reader->read()) {
                if ($reader->nodeType !== \XMLReader::ELEMENT || $reader->name !== 'row') {
                    continue;
                }

                $row = simplexml_load_string($reader->readOuterXml());
                $rn = isset($row['r']) ? (int) $row['r'] : $rowNo + 1;
                $cells = [];
                $max = -1;
                $pos = -1;

                foreach ($row->c as $c) {
                    $pos++;
                    $col = isset($c['r']) ? self::colIndex((string) $c['r']) : $pos;
                    $ty = (string) $c['t'];

                    if ($formulas && isset($c->f) && (string) $c->f !== '') {
                        $v = '=' . (string) $c->f;
                    } elseif ($ty === 's') {
                        $v = $shared[(int) $c->v] ?? '';
                    } elseif ($ty === 'inlineStr') {
                        $v = (string) $c->is->t;
                    } else {
                        $v = (string) $c->v;
                    }

                    $cells[$col] = $v;
                    $max = max($max, $col);
                }

                $line = [];

                for ($i = 0; $i <= $max; $i++) {
                    $line[] = $cells[$i] ?? '';
                }

                while ($rowNo + 1 < $rn) {
                    $rows[] = [];
                    $rowNo++;
                }

                $rows[] = $line;
                $rowNo++;
            }

            $out[$name] = $rows;
        }

        $zip->close();

        return $out;
    }

    /** Removes xml namespaces and prefixes (Excel files from some tools write <x:row> instead of <row>). */
    private static function plain(string $xml): string
    {
        $xml = preg_replace('/\sxmlns(:\w+)?="[^"]*"/', '', $xml);
        $xml = preg_replace('/\s\w+:\w+="[^"]*"/', '', $xml);

        return preg_replace('/<(\/?)\w+:(\w)/', '<$1$2', $xml);
    }

    private static function colIndex(string $ref): int
    {
        preg_match('/^([A-Z]+)/', $ref, $m);
        $n = 0;

        foreach (str_split($m[1] ?? 'A') as $ch) {
            $n = $n * 26 + (ord($ch) - 64);
        }

        return $n - 1;
    }
}
