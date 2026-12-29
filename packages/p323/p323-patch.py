#!/usr/bin/env python3
# p323 (HKTG323): the small status text (e.g. Pending Review) goes on its own line under the status pill
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKTG323' in s:
    print('already patched'); sys.exit(2)
a = """st + (b.flowStatus && c === 'pending' ? ' <small style="color:#64748b">' + e(b.flowStatus) + '</small>' : '')"""
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
s = s.replace(a, """st + (b.flowStatus && c === 'pending' ? '<div style="margin-top:4px"><small style="color:#64748b">' + e(b.flowStatus) + '</small></div>' : '') /* HKTG323 */""")
open(path, 'w', encoding='utf-8').write(s)
print('patched')
