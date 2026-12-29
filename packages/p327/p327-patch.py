#!/usr/bin/env python3
# p327 (HKTG327): status column: the status words (Pending Review) first, the status pill (PENDING) under them. usage: p327-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKTG327' in s:
    print('already patched'); sys.exit(2)
a = """st + (b.flowStatus && c === 'pending' ? '<div style="margin-top:4px"><small style="color:#64748b">' + e(b.flowStatus) + '</small></div>' : '') /* HKTG323 */"""
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
b = """(b.flowStatus && c === 'pending' ? '<div style="font-size:13px;font-weight:600;color:#0b2a5b">' + e(b.flowStatus) + '</div><div style="margin-top:5px">' + st + '</div>' : st) /* HKTG327 */"""
open(path, 'w', encoding='utf-8').write(s.replace(a, b))
print('patched')
