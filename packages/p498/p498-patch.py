#!/usr/bin/env python3
# p498 (HKTB498): in print / PDF only the heading word is highlighted (a gold tab, not the whole line) and the airline logo sits right beside the Flights tab, visible
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKTB498' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
css = ("@media print{.hk-rc.tvd .fh:not(.pki){display:table!important;width:auto!important;border-radius:4px!important}"
       ".hk-rc.tvd .fh .fal{position:absolute!important;left:100%!important;right:auto!important;top:0!important;bottom:0!important;transform:none!important;margin:0 0 0 16px!important;display:flex!important;align-items:center;justify-content:flex-start;pointer-events:none}"
       ".hk-rc.tvd .fh .fal img{filter:none!important;height:26px;max-width:160px;display:block;opacity:1!important;visibility:visible!important}}")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '" + css + "' + /* HKTB498 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
