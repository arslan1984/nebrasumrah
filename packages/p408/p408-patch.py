#!/usr/bin/env python3
# p408 (HKTW408): the tags under the package line wrap instead of being cut off (PACKAGE tag was hidden); no repeated UR number on a merged row
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKTW408' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("(tag ? '<div style=\"margin-top:5px;white-space:nowrap\">' + tag + '</div>' : '')", "(tag ? '<div style=\"margin-top:5px;line-height:2\">' + tag + '</div>' : '') /* HKTW408 */")
rep("(main ? '<div class=\"sm2\">UR ' + e(b.name) + '</div>' : '')", "(main && String(b.name) !== String(main.name) ? '<div class=\"sm2\">UR ' + e(b.name) + '</div>' : '')")
s += "\n/* HKTW408 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
