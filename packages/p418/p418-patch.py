#!/usr/bin/env python3
# p418 (HKRD418): after a group hold is made, OK opens the UR document of the hold (instead of the list)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRD418' in s: print('already patched'); sys.exit(2)
a = "window.location.hash = '#CPackageBooking/res/st=hold'; }); /* HKTL395 */"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "window.location.hash = '#CPackageBooking/receipt/id=' + b.id; }); /* HKTL395 HKRD418 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
