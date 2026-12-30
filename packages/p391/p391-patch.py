#!/usr/bin/env python3
# p391 (HKAL391): ACTIONS header starts where the action icons start (both left aligned in the last column)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKAL391' in s: print('already patched'); sys.exit(2)
for a, b in ((".acs{justify-content:flex-end}", ".acs{justify-content:flex-start}"), ("th:last-child{text-align:right}", "th:last-child{text-align:left}")):
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a)); sys.exit(1)
    s = s.replace(a, b)
s += "\n/* HKAL391 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
