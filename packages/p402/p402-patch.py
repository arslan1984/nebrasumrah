#!/usr/bin/env python3
# p402 (HKPA402): "Price per person" card reads "Price Per Adult" (it is the lowest adult price). usage: p402-patch.py <file>
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPA402' in s: print('already patched'); sys.exit(2)
a = "<small>Price per person</small>"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "<small>Price Per Adult</small>") + "\n/* HKPA402 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
