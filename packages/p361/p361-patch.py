#!/usr/bin/env python3
# p361 (HKCT361): list headers: no filters; only the first column (UR # / UB #) has the up/down sort arrow. usage: p361-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKCT361' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("if (!ck) { return '<th>' + x + '</th>'; }", "if (ck !== 'name') { return '<th>' + x + '</th>'; }")
rep("var fl = ['left', 'total'].indexOf(ck) < 0,", "var fl = false,")
open(path, 'w', encoding='utf-8').write(s + '\n// HKCT361\n')
print('patched')
