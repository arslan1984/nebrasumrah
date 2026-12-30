#!/usr/bin/env python3
# p417 (HKPR417): Bookings list: the status pill itself reads "PENDING REVIEW"; the separate line above it is removed
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPR417' in s: print('already patched'); sys.exit(2)
a = "(b.flowStatus && c === 'pending' ? '<div style=\"font-size:13px;font-weight:600;color:#0b2a5b\">' + e(b.flowStatus) + '</div><div style=\"margin-top:5px\">' + st + '</div>' : st)"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "(b.flowStatus && c === 'pending' ? chip(e(b.flowStatus).toUpperCase(), '#fef3c7', '#b45309') : st) /* HKPR417 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
