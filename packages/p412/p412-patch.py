#!/usr/bin/env python3
# p412 (HKRL412): confirm screen footer: "Submit for confirmation" gets a gold running light
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRL412' in s: print('already patched'); sys.exit(2)
a = ".hk-bk .bt{border:1px solid #d9b25f;border-radius:8px;padding:10px 26px;font-weight:700;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
add = ("@property --hkc{syntax:\"<angle>\";inherits:false;initial-value:0deg}"
 ".hk-bk .ft .bt{position:relative;isolation:isolate;background:none;border:0}"
 ".hk-bk .ft .bt::before{content:\"\";position:absolute;inset:-2px;border-radius:10px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hkc),#9a7620 0deg,#9a7620 120deg,#f3d98b 170deg,#fff6d6 190deg,#9a7620 200deg,#9a7620 300deg,#f3d98b 330deg,#fff6d6 350deg,#9a7620 360deg);animation:hkrlc 4.8s linear infinite}"
 ".hk-bk .ft .bt::after{content:\"\";position:absolute;inset:1px;border-radius:7px;z-index:-1;pointer-events:none;background:linear-gradient(135deg,#0b2a5b,#16438c)}"
 "@keyframes hkrlc{to{--hkc:360deg}}@media (prefers-reduced-motion:reduce){.hk-bk .ft .bt::before{animation:none}}/* HKRL412 */")
s = s.replace(a, a + "'+\n                '" + add)
open(p, 'w', encoding='utf-8').write(s); print('patched')
