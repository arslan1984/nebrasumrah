#!/usr/bin/env python3
# p368 (HKWP368): the watermarks (Nebras, NOT FOR TRAVELLING, APPROVED) show only in print / PDF, not on screen. usage: p368-patch.py <receipt6.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKWP368' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep(".hk-rc .hk-wm{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;", ".hk-rc .hk-wm{position:absolute;left:0;right:0;top:0;bottom:0;display:none;")
rep("'.hk-rc .hk-wm .wt.ap{color:#1b7a3a;border-color:#1b7a3a;opacity:.18}' +", "'.hk-rc .hk-wm .wt.ap{color:#1b7a3a;border-color:#1b7a3a;opacity:.18}@media print{.hk-rc .hk-wm{display:flex!important}}' + /* HKWP368 */")
open(path, 'w', encoding='utf-8').write(s + '\n// HKWP368\n')
print('patched')
