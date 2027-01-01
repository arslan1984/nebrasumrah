#!/usr/bin/env python3
# p457 (HKPZ457): the passport zoom picture opens IN FRONT of the pop-up screens (it was z-index 20000, behind the 20400 pop-up), so it is on top while the agent looks at it.
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPZ457' in s: print('already patched'); sys.exit(2)
a = 'id="hk-pz" style="position:fixed;inset:0;z-index:20000;'
if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a)); sys.exit(1)
s = s.replace(a, 'id="hk-pz" style="position:fixed;inset:0;z-index:100500;/* HKPZ457 */')
open(p, 'w', encoding='utf-8').write(s); print('patched')
