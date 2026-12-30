#!/usr/bin/env python3
# p399 (HKSP399): "How many seats to hold?" pop-up: no narration, infants "no seat", "Hold Seats" with a running light
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKSP399' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("<h3>How many seats to hold?</h3><p style=\"margin:0 0 8px\">Seats only. Rooms and beds are chosen later, when the passports are in.</p>' +", "<h3>How many seats to hold?</h3>' +")
rep("'under 2 years, no bed'", "'under 2 years, no seat'")
css = ("<style>@property --hkb{syntax:\"<angle>\";initial-value:0deg;inherits:false}.hkp-b.hkrl{position:relative;isolation:isolate;background:none!important;border:0!important;color:#f3d98b!important;font-weight:800}"
       ".hkp-b.hkrl::before{content:\"\";position:absolute;inset:-2px;border-radius:10px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hkb),#16438c 0deg,#16438c 120deg,#f3d98b 170deg,#fff 190deg,#16438c 200deg,#16438c 300deg,#f3d98b 330deg,#fff 350deg,#16438c 360deg);animation:hkrl 4.8s linear infinite}"
       ".hkp-b.hkrl::after{content:\"\";position:absolute;inset:1px;border-radius:8px;z-index:-1;pointer-events:none;background:linear-gradient(135deg,#0b2a5b,#16438c)}"
       ".hkp-b.hkrl:disabled::before{animation:none;opacity:.35}.hkp-b.hkrl:disabled{opacity:.7}@keyframes hkrl{to{--hkb:360deg}}@media (prefers-reduced-motion:reduce){.hkp-b.hkrl::before{animation:none}}</style>")
rep("<button class=\"hkp-b\" data-go' + (tot() > 0 && st.adult >= 1 && (!cap || sn() <= cap) ? '' : ' disabled') + '>Hold seats</button></div>';", "<button class=\"hkp-b hkrl\" data-go' + (tot() > 0 && st.adult >= 1 && (!cap || sn() <= cap) ? '' : ' disabled') + '>Hold Seats</button></div>" + css + "';")
s += "\n/* HKSP399 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
