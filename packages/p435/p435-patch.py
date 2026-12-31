#!/usr/bin/env python3
# p435 (HKDH435): dash between the UR number and ON HOLD in the hold pop-up title
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKDH435' in s: print('already patched'); sys.exit(2)
a = "<h3>UR# ' + b.name + ' ON HOLD</h3>"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "<h3>UR# ' + b.name + ' - ON HOLD</h3>") + "\n/* HKDH435 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
