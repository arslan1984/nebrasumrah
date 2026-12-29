#!/usr/bin/env python3
# p329 (HKGS329): if one booking takes all the seats of the hold at once (no earlier booking from it), the UB keeps the plain UR number (no -1)
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKGS329' in s:
    print('already patched'); sys.exit(2)
a = "            $e->set('name', $base . '-' . ($top + 1));\n        }\n\n        $legs = json_decode((string) $pkg->get('outbound'), true);"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
b = """            /* HKGS329: all the held seats booked together, and nothing booked from the hold before: the plain UR number, no suffix */
            $prev = 0;

            foreach ($this->em->getRDBRepository('CPackageBooking')->select(['status'])->where(['tbaLineOf' => $gpar->getId()])->find() as $pb) {
                if (!in_array($pb->get('status'), ['Cancelled', 'Expired'], true)) {
                    $prev++;
                }
            }

            $all = $prev === 0 && count($pax) === (int) $gpar->get('seats');
            $e->set('name', $all ? $base : $base . '-' . ($top + 1));
        }

        $legs = json_decode((string) $pkg->get('outbound'), true);"""
s = s.replace(a, b)
open(path, 'w', encoding='utf-8').write(s)
print('patched')
