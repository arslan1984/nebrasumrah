#!/usr/bin/env python3
# p389 (HKBL389): the running light around the Hold button is blue
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKBL389' in s: print('already patched'); sys.exit(2)
a = "conic-gradient(from var(--hka),#b8923a 0deg,#b8923a 120deg,#fff6d0 170deg,#fff 190deg,#b8923a 200deg,#b8923a 300deg,#fff6d0 330deg,#fff 350deg,#b8923a 360deg)"
b = "conic-gradient(from var(--hka),#1f4f9e 0deg,#1f4f9e 120deg,#7db8ff 170deg,#e3f1ff 190deg,#1f4f9e 200deg,#1f4f9e 300deg,#7db8ff 330deg,#e3f1ff 350deg,#1f4f9e 360deg)"
g1 = "box-shadow:0 0 10px 2px rgba(243,217,139,.85),0 0 22px rgba(217,178,95,.55)}.hk-bk .bt.gb::before"
g2 = "box-shadow:0 0 10px 2px rgba(90,160,255,.75),0 0 22px rgba(31,79,158,.55)}.hk-bk .bt.gb::before"
for x in (a, g1):
    if s.count(x) != 1: print('ANCHOR count %d' % s.count(x)); sys.exit(1)
s = s.replace(a, b).replace(g1, g2) + "\n/* HKBL389 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
