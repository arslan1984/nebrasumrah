#!/usr/bin/env python3
# p491 (HKSG491): space between the sector (PEW > JED) and the flight number: grows with the width of the page (about 70 px in print)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKSG491' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '.hk-rc div.fr2 .fn{margin-left:max(12px,calc((100% - 700px)*.14))}' + /* HKSG491 */\n"
    "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
