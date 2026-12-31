#!/usr/bin/env python3
# p441 (HKPX441): Pax cell of a group hold row: "7 Seats On Hold" + "0 Booked" (two lines)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPX441' in s: print('already patched'); sys.exit(2)
a = "return '<div>' + (left + bk) + ' on hold</div><div class=\"sm2\">' + bk + ' booked</div><div class=\"sm2\">' + left + ' still on hold</div>'; /* HKTD377 */"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "return '<div>' + (left + bk) + ' Seats On Hold</div><div class=\"sm2\">' + bk + ' Booked</div>'; /* HKTD377 HKPX441 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
