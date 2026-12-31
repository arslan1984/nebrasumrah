#!/usr/bin/env python3
# p431 (HKSP431): Hotels split in three sectors only for a confirmed UR / UB; a UR on hold keeps the package nights (Makkah 12, Madinah 8)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKSP431' in s: print('already patched'); sys.exit(2)
if 'HKHS429' not in s: print('p429 not installed'); sys.exit(1)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("hrs = '<div data-hw>';", "hrs = '<div data-hw' + ((ubDoc || vur || b.status === 'Confirmed') ? ' data-sp=\"1\"' : '') + '>'; /* HKSP431 */")
rep("if (tv.hotels && tv.hotels.length && $r.find('[data-hw]').length) {", "if (tv.hotels && tv.hotels.length && $r.find('[data-hw][data-sp]').length) {")
open(p, 'w', encoding='utf-8').write(s); print('patched')
