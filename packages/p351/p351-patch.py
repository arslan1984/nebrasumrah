#!/usr/bin/env python3
# p351 (HKNC351): no Confirm / Cancel buttons on the invoice of any reservation (they are icons in the list). Also carries p345 (UR # box green only when Confirmed) if it is not installed yet. usage: p351-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKNC351' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if 'HKGC345' not in s:  # p345: the green UR # box only when Confirmed
    old = ".urn.ur{border-color:#4ade80;background:rgba(74,222,128,.16)}.urn.ur b{color:#86efac}"
    new = ".urn.urc{border-color:#4ade80;background:rgba(74,222,128,.16)}.urn.urc b{color:#86efac}"
    if old in s:
        s = s.replace(old, new)
    else:
        rep(".urn.tv{border-color:#4ade80}", new + ".urn.tv{border-color:#4ade80}")
    rep("'<div class=\"urn ' + fw.stage.toLowerCase() + '\">", "'<div class=\"urn ' + fw.stage.toLowerCase() + (fw.stage === 'UR' && fw.status === 'Confirmed' ? ' urc' : '') + '\">")
    if 'HKGU342' not in s:
        s += '\n// HKGU342\n'
    s += '\n// HKGC345\n'
rep("canConf = isUR && !hold &&", "canConf = false && isUR && !hold &&")
rep("canCancel = isUR && !hold &&", "canCancel = false && isUR && !hold &&")
open(path, 'w', encoding='utf-8').write(s + '\n// HKNC351\n')
print('patched')
