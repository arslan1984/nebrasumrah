import os, sys
f = os.environ.get('FILE', '/var/www/espocrm/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php')
t = open(f, encoding='utf-8').read()
if 'HKP20' in t:
    print('already patched'); sys.exit(0)
A1 = "$flights = '<div class=\"sec\"><div class=\"st\">FLIGHTS</div>"
O2 = "$v->get('departureSector'), $v->get('departureDate')"
O3 = "$v->get('returnSector'), $v->get('returnDeparture')"
for a in (A1, O2, O3):
    if t.count(a) != 1:
        print('ANCHOR-MISSING:', a[:60]); sys.exit(2)
block = r"""/* HKP20 - a sector like ISB-JED-ISB: the middle airport ends the going sector (ISB - JED) and starts the return sector (JED - ISB) */
            $one = function ($s) { $s = strtoupper(trim((string) $s)); return preg_match('/^[A-Z]{3}$/', $s) ? $s : null; };
            $pair = function ($s) { return preg_match('/^([A-Z]{3})\s*-\s*([A-Z]{3})$/', strtoupper(trim((string) $s)), $m) ? [$m[1], $m[2]] : null; };
            $secDep = (string) $v->get('departureSector');
            $secRet = (string) $v->get('returnSector');
            if (preg_match('/^([A-Z]{3})\s*-\s*([A-Z]{3})\s*-\s*([A-Z]{3})$/', strtoupper(trim((string) $v->get('sector'))), $m3)) {
                if ($secDep === '' || $one($secDep)) { $secDep = $m3[1] . ' - ' . $m3[2]; }
                if ($secRet === '' || $one($secRet)) { $secRet = $m3[2] . ' - ' . $m3[3]; }
            } else {
                $pd = $pair($secDep);
                $pr = $pair($secRet);
                if ($one($secDep) && $pr && $pr[1] === $one($secDep)) { $secDep = $one($secDep) . ' - ' . $pr[0]; }
                if ($one($secRet) && $pd && $pd[0] === $one($secRet)) { $secRet = $pd[1] . ' - ' . $one($secRet); }
            }
            """
t = t.replace(A1, block + A1, 1).replace(O2, "$secDep, $v->get('departureDate')", 1).replace(O3, "$secRet, $v->get('returnDeparture')", 1)
open(f, 'w', encoding='utf-8').write(t)
print('patched', f)
