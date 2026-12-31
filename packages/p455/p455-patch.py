#!/usr/bin/env python3
# usage: p455-patch.py <js|rc> <file>
# p455 (HKQC455): Quint pop-up: both answers move straight on to the reservation; Quint passengers show as "Quint" on the UR/UB document (accounts still price/book as Sharing).
import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKQC455' in s: print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n: print('ANCHOR %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'js':
    if 'HKQG454' not in s: print('p454 not installed'); sys.exit(1)
    rep("$o.find('[data-n]').on('click', function () { close(); });", "$o.find('[data-n]').on('click', function () { close(); self.quintYes = false; self.reserve(); /* HKQC455 */ });")
    rep("close(); self.quintYes = true; self.draw(); Espo.Ui.success('Quint room added'); /* HKQB453 */", "close(); self.quintYes = true; self.reserve(); /* HKQB453 HKQC455 */")
else:
    rep("(p.room || '-') + (p.sharing", "(p.quint ? 'Quint' : (p.room || '-')) + (p.sharing /* HKQC455 */")
    rep("e(p.room) + (p.sharing", "e(p.quint ? 'Quint' : p.room) + (p.sharing", 2)
open(p, 'w', encoding='utf-8').write(s); print('patched')
