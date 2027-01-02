#!/usr/bin/env python3
# p494 (HKWM494): the big diagonal APPROVED / NOT FOR TRAVELLING stamp is back in print and PDF, centred, in its box, but light and BEHIND the text so
# every detail stays readable; the stamp in the Package Includes row (p493) is switched off
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKWM494' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
css = ("@media print{.hk-rc.tvd .hk-wm{z-index:0!important}.hk-rc.tvd .hk-wm .wt{display:block!important;font-size:62px;border-width:6px;opacity:.13}.hk-rc.tvd .hk-wm .wl{opacity:.08}"
       ".hk-rc.tvd .bd>*:not(.hk-wm){position:relative;z-index:2}.hk-rc.tvd .cps .stp{display:none!important}.hk-rc.tvd .cps{min-height:0}}")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '" + css + "' + /* HKWM494 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
