#!/usr/bin/env python3
# p404 (HKBN404): the PACKAGE tag in the Reservations list has a banknote icon
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKBN404' in s: print('already patched'); sys.exit(2)
a = "&middot; UR# ' + e(b.name) + '\">PACKAGE</span>'"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "&middot; UR# ' + e(b.name) + '\"><i class=\"fas fa-money-bill-wave\" style=\"margin-right:5px\"></i>PACKAGE</span>'") + "\n/* HKBN404 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
