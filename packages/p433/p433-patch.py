#!/usr/bin/env python3
# p433 (HKRS433): running light on the group "Select Flight" button of the package cards
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRS433' in s: print('already patched'); sys.exit(2)
a = "$('.hk-up .sd').each(function () { var n = this.firstChild;"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
css = ('@property --hkc{syntax:"<angle>";inherits:false;initial-value:0deg}.hk-up .sd.hk-gs{position:relative;isolation:isolate;background:none;border:0;padding:12px}'
 '.hk-up .sd.hk-gs::before{content:"";position:absolute;inset:-2px;border-radius:12px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hkc),#9a7620 0deg,#9a7620 120deg,#f3d98b 170deg,#fff6d6 190deg,#9a7620 200deg,#9a7620 300deg,#f3d98b 330deg,#fff6d6 350deg,#9a7620 360deg);animation:hkrlc 4.8s linear infinite}'
 '.hk-up .sd.hk-gs::after{content:"";position:absolute;inset:1px;border-radius:9px;z-index:-1;pointer-events:none;background:linear-gradient(135deg,#0b2a5b,#16438c)}'
 '@keyframes hkrlc{to{--hkc:360deg}}@media (prefers-reduced-motion:reduce){.hk-up .sd.hk-gs::before{animation:none}}')
new = ("if (!$('#hk-gs-css').length) { $('head').append('<style id=\"hk-gs-css\">" + css + "</style>'); } /* HKRS433 */\n        $('.hk-up .sd').toggleClass('hk-gs', !!on);\n        " + a)
s = s.replace(a, new) + "\n/* HKRS433 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
