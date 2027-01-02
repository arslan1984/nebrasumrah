#!/usr/bin/env python3
# p500 (HKPV500): print and PDF download of the UV use one flat look (the CRM print view): white header and info box with dark text (logo on a navy chip so it stays readable),
# only the heading word highlighted (p498), the airline logo bigger
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPV500' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
css = ("@media print{.hk-rc.tvd .hd{background:#fff!important;box-shadow:none!important}"
       ".hk-rc.tvd .lg{background:#0b2a5b!important;box-shadow:inset 0 0 0 1000px #0b2a5b;border-radius:10px;padding:6px 12px}"
       ".hk-rc.tvd .stamp,.hk-rc.tvd .urn{background:none!important;border-color:#0b2a5b!important}"
       ".hk-rc.tvd .stamp b,.hk-rc.tvd .stamp.ok b,.hk-rc.tvd .urn span,.hk-rc.tvd .urn b,.hk-rc.tvd .urn.tv b{color:#0b2a5b!important}"
       ".hk-rc.tvd .urd{color:#0b2a5b!important}"
       ".hk-rc.tvd .info{background:#fff!important;box-shadow:none!important;border:0!important;border-bottom:1px solid #cfc7b0!important;color:#1f2937!important;border-radius:0}"
       ".hk-rc.tvd .info>div{color:#1f2937!important}.hk-rc.tvd .info>div>span:first-child{color:#6b7280!important}"
       ".hk-rc.tvd .fh .fal img{height:36px!important;max-width:210px!important}}")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '" + css + "' + /* HKPV500 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
