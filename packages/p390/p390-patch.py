#!/usr/bin/env python3
# p390 (HKDI390): the View button in the Reservations / Bookings list shows a document icon
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKDI390' in s: print('already patched'); sys.exit(2)
a = 'data-vw title="View"><i class="fas fa-eye"></i>'
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, 'data-vw title="View"><i class="fas fa-file-alt"></i>') + "\n/* HKDI390 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
