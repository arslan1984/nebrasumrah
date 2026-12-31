#!/usr/bin/env python3
# p434 (HKRV434): running light on the "View Options & Prices" button too (not only in group mode)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRV434' in s: print('already patched'); sys.exit(2)
if 'HKRS433' not in s: print('p433 not installed'); sys.exit(1)
a = "$('.hk-up .sd').toggleClass('hk-gs', !!on);"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "$('.hk-up .sd').addClass('hk-gs'); /* HKRV434 */") + "\n/* HKRV434 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
