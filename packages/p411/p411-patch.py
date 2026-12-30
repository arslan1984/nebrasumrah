#!/usr/bin/env python3
# p411 (HKLK411): list tags: HOLD RATES becomes a small lock icon, on the same row as GROUP and PACKAGE
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKLK411' in s: print('already patched'); sys.exit(2)
a = "'<br><span class=\"gtag\" style=\"background:#0b2a5b;color:#f3d98b\" title=\"Booked at the rates locked on the hold day\">&#128274; HOLD RATES</span>'"
b = "'<span class=\"gtag\" style=\"background:#0b2a5b;color:#f3d98b;padding-left:7px;padding-right:7px\" title=\"Hold Rates: booked at the rates locked on the hold day\"><i class=\"fas fa-lock\"></i></span>' /* HKLK411 */"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('patched')
