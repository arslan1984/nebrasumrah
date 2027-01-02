#!/usr/bin/env python3
# p503 (HKCL503): print and PDF download keep the CRM colours: navy header and info box, gold borders, green status (the navy is also drawn as an inset shadow so it prints without background graphics)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKCL503' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
css = ("@media print{.hk-rc.tvd .hd{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c)!important;box-shadow:inset 0 0 0 1000px #0b2a5b!important}"
       ".hk-rc.tvd .lg{background:none!important;box-shadow:none!important;padding:0!important;border-radius:0!important}"
       ".hk-rc.tvd .stamp,.hk-rc.tvd .urn{background:none!important;border-color:#d9b25f!important}"
       ".hk-rc.tvd .stamp b,.hk-rc.tvd .stamp.ok b{color:#9be8a3!important}.hk-rc.tvd .urn span{color:#fff!important}.hk-rc.tvd .urn b,.hk-rc.tvd .urn.tv b{color:#86efac!important}.hk-rc.tvd .urn.tv{border-color:#4ade80!important}"
       ".hk-rc.tvd .urd{color:#f3d98b!important}"
       ".hk-rc.tvd .info{background:linear-gradient(135deg,#0b2a5b,#16438c)!important;box-shadow:inset 0 0 0 1000px #0b2a5b!important;border:0!important;border-left:6px solid #d9b25f!important;border-radius:12px!important;color:#fff!important}"
       ".hk-rc.tvd .info>div{color:#fff!important}.hk-rc.tvd .info>div>span:first-child{color:#f3d98b!important}.hk-rc.tvd .info>div.qr{box-shadow:none!important;background:#fff!important}}")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '" + css + "' + /* HKCL503 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
