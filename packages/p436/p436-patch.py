#!/usr/bin/env python3
# p436 (HKHP436): "Choose Package Hotels" -> "Choose Hotel Package" in the hold pop-up note
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKHP436' in s: print('already patched'); sys.exit(2)
a = "Choose Package Hotels For UR Confirmation"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "Choose Hotel Package For UR Confirmation") + "\n/* HKHP436 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
