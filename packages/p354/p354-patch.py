#!/usr/bin/env python3
# p354 (HKAM354): the UR # box is amber while On Hold (the same amber as the PENDING / ON HOLD chips), green when Confirmed. usage: p354-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKAM354' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep(".urn.urc b{color:#86efac}", ".urn.urc b{color:#86efac}.urn.urh{border-color:#f5b942;background:rgba(245,185,66,.16)}.urn.urh b{color:#fcd34d}")
rep("(fw.stage === 'UR' && fw.status === 'Confirmed' ? ' urc' : '')", "(fw.stage === 'UR' && fw.status === 'Confirmed' ? ' urc' : (fw.stage === 'UR' && fw.status === 'On Hold' ? ' urh' : ''))")
open(path, 'w', encoding='utf-8').write(s + '\n// HKAM354\n')
print('patched')
