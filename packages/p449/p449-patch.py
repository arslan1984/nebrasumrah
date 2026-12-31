#!/usr/bin/env python3
# p449 (HKPN449): Pax cell of a group hold row also shows the pending seats
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPN449' in s: print('already patched'); sys.exit(2)
if 'HKPX441' not in s: print('p441 not installed'); sys.exit(1)
a = "' Seats On Hold</div><div class=\"sm2\">' + bk + ' Booked</div>'; /* HKTD377 HKPX441 */"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "' Seats On Hold</div><div class=\"sm2\">' + bk + ' Booked</div><div class=\"sm2\">' + left + ' Pending</div>'; /* HKTD377 HKPX441 HKPN449 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
