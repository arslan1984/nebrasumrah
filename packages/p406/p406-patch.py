#!/usr/bin/env python3
# p406 (HKPF406): usage p406-patch.py <doc|reserve> <file>
#  doc: the UR document of a seats-only hold shows an empty Room column (no hotel chosen yet)
#  reserve: Book passengers from hold: the Adults / Children / Infants start at the numbers still held
import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKPF406' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'doc':
    rep("'</td><td>' + (p.room ? e(p.room) + (p.sharing ? ' <small>(' + e(p.sharing) + ')</small>' : '') : em(60)) + '</td>'", "'</td><td>' + (p.room && !hold && !p.seatHold ? e(p.room) + (p.sharing ? ' <small>(' + e(p.sharing) + ')</small>' : '') : em(60)) + '</td>' /* HKPF406 */")
else:
    rep("this.grPb = pb; /* HKGR318 */", "this.grPb = pb; /* HKGR318 */ /* HKPF406 */ try { var hp = JSON.parse(pb.passengers || '[]'), nA = 0, nC = 0, nI = 0; hp.forEach(function (x) { if (x.type === 'Infant') { nI++; } else if (x.type === 'Child') { nC++; } else { nA++; } }); if (nA + nC > 0) { this.n = {Adult: {M: nA, F: 0}, Child: {M: nC, F: 0}, Infant: {M: nI, F: 0}}; this.kids = []; for (var ki = 0; ki < nC; ki++) { this.kids.push('Without'); } this.mk(); } } catch (x2) {}")
s += "\n/* HKPF406 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
