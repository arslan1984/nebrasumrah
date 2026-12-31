#!/usr/bin/env python3
# p426 (HKFD426): flight rows: no repeated long date; Dep / Arr (short date + time) in the same font and style as the rest of the row
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKFD426' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("<span class=\"dd\">' + e(self.fmtDay(l.depDate)) + '</span><span class=\"fn\">'", "<span class=\"fn\">'")
rep("<small>DEP</small> ", "Dep: ")
rep("<small>ARR</small> ", "Arr: ")
rep(".hk-rc .fr2 .fn{flex:0 0 74px;font-weight:600}.hk-rc .fr2 .ft{flex:0 0 122px;white-space:nowrap}.hk-rc .fr2 .ft small{color:#7b86a0;font-size:10px;font-weight:700;letter-spacing:.4px}",
    ".hk-rc .fr2 .fn{flex:0 0 90px}.hk-rc .fr2 .ft{flex:1 1 0;min-width:0;white-space:nowrap}/* HKFD426 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
