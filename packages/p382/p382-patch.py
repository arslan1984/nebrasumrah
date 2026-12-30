#!/usr/bin/env python3
# p382 (HKAH382): the ACTIONS header sits over the buttons (right-aligned). usage: p382-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKAH382' in s:
    print('already patched'); sys.exit(2)
a = ".hk-rb .pkt{cursor:pointer}"
if s.count(a) != 1:
    print('ANCHOR found %d times: %s' % (s.count(a), a)); sys.exit(1)
s = s.replace(a, ".hk-rb th:last-child{text-align:right}" + a)
s += "\n/* HKAH382 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
