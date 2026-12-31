#!/usr/bin/env python3
# p439 (HKTB439): hold document: no narration next to Hotels, "To Be Selected" in each hotel row, "To Be Advised" in empty passenger cells; running light on the Hold Hotels icon in the Reservations list
# usage: p439-patch.py <receipt|list> <file>
import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKTB439' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
TB = "'<span class=\"tb2\" style=\"color:#8a93a8;font-weight:600\">To Be Advised</span>'"
if kind == 'receipt':
    rep("""' + (hold ? ' <small style="font-weight:400;font-size:12px">(chosen when booking from the hold)</small>' : '') + '""", "' + '")
    rep("""'<span class="hn">' + em(200) + '</span>'""", """'<span class="hn" style="color:#8a93a8;font-weight:600">To Be Selected</span>'""")
    rep("(p.name ? up(p.name) : em(150))", "(p.name ? up(p.name) : " + TB + ")")
    rep("(p.passport ? e(p.passport) : em(90))", "(p.passport ? e(p.passport) : " + TB + ")")
    rep(": em(60))", ": " + TB + ")")
    s += "\n/* HKTB439 */\n"
elif kind == 'list':
    rep(".hk-rb .ib.g{background:#d9b25f;color:#0b2a5b}", ".hk-rb .ib.g{background:#d9b25f;color:#0b2a5b}@property --hkc{syntax:\"<angle>\";inherits:false;initial-value:0deg}.hk-rb .ib.rl{position:relative;isolation:isolate;border:0;background:none}.hk-rb .ib.rl::before{content:\"\";position:absolute;inset:-1.5px;border-radius:8.5px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hkc),#d9b25f 0deg,#d9b25f 120deg,#0b2a5b 170deg,#16438c 190deg,#d9b25f 200deg,#d9b25f 300deg,#0b2a5b 330deg,#16438c 350deg,#d9b25f 360deg);animation:hkrlc 4.8s linear infinite}.hk-rb .ib.rl::after{content:\"\";position:absolute;inset:1.5px;border-radius:5.5px;z-index:-1;pointer-events:none;background:#fff3cf}@keyframes hkrlc{to{--hkc:360deg}}@media (prefers-reduced-motion:reduce){.hk-rb .ib.rl::before{animation:none}}")
    rep("ab('hot', 'Hold Hotels', 'w', 'fa-hotel')", "ab('hot', 'Hold Hotels', 'w rl', 'fa-hotel')")
    s += "\n/* HKTB439 */\n"
else: print('bad kind'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched')
