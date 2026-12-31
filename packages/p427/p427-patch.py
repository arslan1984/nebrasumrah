#!/usr/bin/env python3
# p427 (HKFB427): flight rows: Departure / Arrival in two lines (label above, short date and time below) with a gold bar on the left; the clashing "ft" style (it drew a double line) is gone
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKFB427' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("return '<span class=\"ft\">Dep: ' + e(sh(d1)) + ' &bull; ' + e(l.depTime || '') + '</span><span class=\"ft\">Arr: ' + e(sh(d2)) + ' &bull; ' + e(l.arrTime || '') + '</span>'; }())",
    "return '<span class=\"fdp\"><span class=\"fdl\">DEPARTURE</span><span class=\"fdv\">' + e(sh(d1)) + ' &bull; ' + e(l.depTime || '') + '</span></span><span class=\"fdp\"><span class=\"fdl\">ARRIVAL</span><span class=\"fdv\">' + e(sh(d2)) + ' &bull; ' + e(l.arrTime || '') + '</span></span>'; }())")
rep(".hk-rc .fr2 .fn{flex:0 0 90px}.hk-rc .fr2 .ft{flex:1 1 0;min-width:0;white-space:nowrap}/* HKFD426 */",
    ".hk-rc .fr2 .fn{flex:0 0 90px}.hk-rc .fr2 .fdp{flex:1 1 0;min-width:0;white-space:nowrap;border-left:3px solid #d9b25f;padding-left:9px;line-height:1.35}.hk-rc .fr2 .fdl{display:block;font-size:11px;color:#7b86a0;letter-spacing:.4px}.hk-rc .fr2 .fdv{display:block;font-size:14px}/* HKFB427 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
