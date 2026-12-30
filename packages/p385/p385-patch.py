#!/usr/bin/env python3
# p385 (HKRL385): a light runs around the gold Hold Seats button, the same as on the price buttons. usage: p385-patch.py <reserve7.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKRL385' in s:
    print('already patched'); sys.exit(2)
a = ".hk-bk .bt.gb{background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b;border:1px solid #b8923a;font-weight:700;box-shadow:0 0 10px 2px rgba(243,217,139,.85),0 0 22px rgba(217,178,95,.55)}"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
b = ("@property --hka{syntax:\"<angle>\";initial-value:0deg;inherits:false}"
     ".hk-bk .bt.gb{position:relative;isolation:isolate;background:none;border:0;color:#0b2a5b;font-weight:700;box-shadow:0 0 10px 2px rgba(243,217,139,.85),0 0 22px rgba(217,178,95,.55)}"
     ".hk-bk .bt.gb::before{content:\"\";position:absolute;inset:-2px;border-radius:10px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hka),#b8923a 0deg,#b8923a 120deg,#fff6d0 170deg,#fff 190deg,#b8923a 200deg,#b8923a 300deg,#fff6d0 330deg,#fff 350deg,#b8923a 360deg);animation:hkrun2 4.8s linear infinite}"
     ".hk-bk .bt.gb::after{content:\"\";position:absolute;inset:1px;border-radius:7px;z-index:-1;pointer-events:none;background:linear-gradient(135deg,#d9b25f,#f3d98b)}"
     "@keyframes hkrun2{to{--hka:360deg}}@media(prefers-reduced-motion:reduce){.hk-bk .bt.gb::before{animation:none}}")
s = s.replace(a, b)
s += "\n/* HKRL385 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
