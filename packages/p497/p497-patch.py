#!/usr/bin/env python3
# p497 (HKLG497): in print / PDF the airline logo is centred in the Flights bar without a transform (box fills the bar, flex centres the logo)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKLG497' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
css = ("@media print{.hk-rc.tvd .fh .fal{position:absolute!important;left:0!important;right:0!important;top:0!important;bottom:0!important;transform:none!important;margin:0!important;display:flex!important;align-items:center;justify-content:center;pointer-events:none}"
       ".hk-rc.tvd .fh .fal img{filter:none!important}}")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '" + css + "' + /* HKLG497 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
