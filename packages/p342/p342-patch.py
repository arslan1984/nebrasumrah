#!/usr/bin/env python3
# p342 (HKGU342): the UR # box is green (like the UB # box is red). Replaces p341 (its green "Confirmed" box is taken out if present). usage: p342-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKGU342' in s:
    print('already patched'); sys.exit(2)
a41 = "'<div class=\"stamp' + (vur && !expired ? ' ok\" style=\"border-color:#6fcf7f;background:rgba(111,207,127,.18)' : '') + '\"><b>'"
if a41 in s:
    s = s.replace(a41, "'<div class=\"stamp\"><b>'")
s = s.replace('\n// HKGN341\n', '\n')
a = ".urn.tv{border-color:#4ade80}"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
s = s.replace(a, ".urn.ur{border-color:#4ade80;background:rgba(74,222,128,.16)}.urn.ur b{color:#86efac}" + a)
open(path, 'w', encoding='utf-8').write(s + '\n// HKGU342\n')
print('patched')
