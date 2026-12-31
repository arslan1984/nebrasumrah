#!/usr/bin/env python3
# p443 (HKNL443): hold notice: "SEATS NOT BOOKED..." on its own line
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKNL443' in s: print('already patched'); sys.exit(2)
a = "FROM THIS HOLD. SEATS NOT BOOKED BY THE DEADLINE ARE RELEASED."
if s.count(a) != 2: print('ANCHOR %d (want 2)' % s.count(a)); sys.exit(1)
s = s.replace(a, "FROM THIS HOLD.<br>SEATS NOT BOOKED BY THE DEADLINE ARE RELEASED.") + "\n/* HKNL443 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
