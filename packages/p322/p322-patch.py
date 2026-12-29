#!/usr/bin/env python3
# p322 (HKTG322): GROUP / HELD RATES tags go on their own line under the package text in the lists
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKTG322' in s:
    print('already patched'); sys.exit(2)
a = "pk = tag + e(me.plabel(b)),"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
s = s.replace(a, "pk = e(me.plabel(b)) + (tag ? '<div style=\"margin-top:5px;white-space:nowrap\">' + tag + '</div>' : ''), /* HKTG322 */")
open(path, 'w', encoding='utf-8').write(s)
print('patched')
