#!/usr/bin/env python3
# p341 (HKGN341): the "Confirmed" box of the reservation view is green. usage: p341-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKGN341' in s:
    print('already patched'); sys.exit(2)
a = ": '<div class=\"stamp\"><b>' + (expired ? e(b.status) : e(fw.status)) + '</b>'"
b = ": '<div class=\"stamp' + (vur && !expired ? ' ok\" style=\"border-color:#6fcf7f;background:rgba(111,207,127,.18)' : '') + '\"><b>' + (expired ? e(b.status) : e(fw.status)) + '</b>'"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
s = s.replace(a, b)
open(path, 'w', encoding='utf-8').write(s + '\n// HKGN341\n')
print('patched')
