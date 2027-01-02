#!/usr/bin/env python3
# p481 (HKFC481): flights: the from-airport code (PEW / JED) starts at the same point in every row (left aligned, not right aligned)
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKFC481' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'receipt':
    rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
        "                '.hk-rc .fr2 b.fc1{text-align:left}' + /* HKFC481 */\n"
        "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
