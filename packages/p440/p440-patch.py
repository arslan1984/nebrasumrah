#!/usr/bin/env python3
# p440 (HKLP440): airline logo without white chip; plane centred between the airport codes; only the passenger name says "To Be Advised" (passport / room back to lines)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKLP440' in s: print('already patched'); sys.exit(2)
if 'HKTB439' not in s: print('p439 not installed'); sys.exit(1)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
TB = "'<span class=\"tb2\" style=\"color:#8a93a8;font-weight:600\">To Be Advised</span>'"
rep(".hk-rc .fh .fal img{height:24px;max-width:90px;object-fit:contain;background:#fff;border-radius:6px;padding:2px 8px}", ".hk-rc .fh .fal img{height:26px;max-width:90px;object-fit:contain;background:none;padding:0}.hk-rc .fr2 b.fc1{min-width:0;width:64px;text-align:right}.hk-rc .fr2 b.fc2{min-width:0;width:64px;text-align:left}.hk-rc .fr2 .pl2{width:46px;text-align:center}")
rep("""'<div class="fr2"><b>' + e(String(l.depCode""", """'<div class="fr2"><b class="fc1">' + e(String(l.depCode""")
rep("""</span><b>' + e(String(l.destCode""", """</span><b class="fc2">' + e(String(l.destCode""")
rep("(p.passport ? e(p.passport) : " + TB + ")", "(p.passport ? e(p.passport) : em(90))")
rep(": " + TB + ") + '</td>' /* HKPF406 */", ": em(60)) + '</td>' /* HKPF406 */")
s += "\n/* HKLP440 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
