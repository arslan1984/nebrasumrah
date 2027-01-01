#!/usr/bin/env python3
# p463 (HKRD463): the Send Correction and Passport Photos buttons are navy with gold text, readable
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRD463' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep('data-a="photo" title="Passport Photos"><i class="fas fa-camera">', 'data-a="photo" title="Passport Photos" style="--rlb:#0b2a5b;color:#f3d98b"><i class="fas fa-camera">')
rep('title="Send Correction" style="width:auto;padding:0 10px;font-size:11px;white-space:nowrap">', 'title="Send Correction" style="--rlb:#0b2a5b;color:#f3d98b;width:auto;padding:0 12px;font-size:12px;font-weight:700;white-space:nowrap"> /* HKRD463 */'.replace(' /* HKRD463 */', ''))
s = s.replace("/* HKPH462 */\n                if (k === 'res' && !b.tba", "/* HKPH462 */ /* HKRD463 */\n                if (k === 'res' && !b.tba", 1)
if 'HKRD463' not in s: print('marker failed'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched')
