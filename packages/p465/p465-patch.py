#!/usr/bin/env python3
# p465 (HKAP465): an approved booking (confirmed for travelling) keeps the compact booking layout; APPROVED stamp and watermark
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKAP465' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("ubDoc = fw.stage === 'UB' && st !== 'final'; /* HKUB370 */", "ubDoc = (fw.stage === 'UB' && st !== 'final') || fw.stage === 'TV'; /* HKUB370 */ /* HKAP465 */")
rep("(fw.stage === 'UB' && /approved/i.test(String(fw.status || b.status || '')) ? 'APPROVED' : '')", "((fw.stage === 'UB' && /approved/i.test(String(fw.status || b.status || ''))) || fw.stage === 'TV' ? 'APPROVED' : '')")
open(p, 'w', encoding='utf-8').write(s); print('patched')
