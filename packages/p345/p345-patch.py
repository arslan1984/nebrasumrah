#!/usr/bin/env python3
# p345 (HKGC345): the UR # box turns green only when the reservation is Confirmed (gold while On Hold). Works whether or not p342 is installed. usage: p345-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKGC345' in s:
    print('already patched'); sys.exit(2)
old = ".urn.ur{border-color:#4ade80;background:rgba(74,222,128,.16)}.urn.ur b{color:#86efac}"
new = ".urn.urc{border-color:#4ade80;background:rgba(74,222,128,.16)}.urn.urc b{color:#86efac}"
if old in s:
    s = s.replace(old, new)
else:
    a = ".urn.tv{border-color:#4ade80}"
    if s.count(a) != 1:
        print('ANCHOR css %d' % s.count(a)); sys.exit(1)
    s = s.replace(a, new + a)
b0 = "'<div class=\"urn ' + fw.stage.toLowerCase() + '\">"
if s.count(b0) != 1:
    print('ANCHOR urn %d' % s.count(b0)); sys.exit(1)
s = s.replace(b0, "'<div class=\"urn ' + fw.stage.toLowerCase() + (fw.stage === 'UR' && fw.status === 'Confirmed' ? ' urc' : '') + '\">")
if 'HKGU342' not in s:
    s += '\n// HKGU342\n'
open(path, 'w', encoding='utf-8').write(s + '\n// HKGC345\n')
print('patched')
