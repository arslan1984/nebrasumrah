#!/usr/bin/env python3
# p425 (HKTV425): the Transport section also shows on the confirmed UR view (the UR document of a reservation that went on to a booking)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKTV425' in s: print('already patched'); sys.exit(2)
a = "if ((b.status === 'Confirmed' || ubDoc) && !hold && legs.length"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "if ((b.status === 'Confirmed' || ubDoc || vur) && !hold && legs.length") + "\n/* HKTV425 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
