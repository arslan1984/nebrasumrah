#!/usr/bin/env python3
# p410 (HKTO410): list tags: GROUP and PACKAGE side by side on the first line, HOLD RATES on the second line
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKTO410' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("GROUP</span>' + (!b.tba ? '<span class=\"gtag\" style=", "GROUP</span><!--E-->' + (!b.tba ? '<br><span class=\"gtag\" style=")
rep("(eye ? pk.replace(/<\\/div>$/, eye + '</div>') : pk)", "pk.replace('<!--E-->', eye || '') /* HKTO410 */")
s += "\n/* HKTO410 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
