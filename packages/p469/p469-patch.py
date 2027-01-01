#!/usr/bin/env python3
# p469 (HKNB469): no green APPROVED line under the title of an approved booking (the top box already says APPROVED)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKNB469' in s: print('already patched'); sys.exit(2)
a = "'<div class=\"nt2 ok\"><span class=\"okp\">'"
b = "'<div class=\"nt2 ok\"' + (fw.stage === 'TV' ? ' style=\"display:none\"' : '') /* HKNB469 */ + '><span class=\"okp\">'"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('patched')
