#!/usr/bin/env python3
# p413 (HKRS413): confirm screen "Reserved Seats, Package & Room Type" card: seats / nights / room each on its own line
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRS413' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("<small>Reserved seats, package &amp; room type</small><b>", "<small>Reserved Seats, Package &amp; Room Type</small><b style=\"line-height:1.45\">")
rep("(nts ? ' &middot; ' + nts + ' NIGHTS' : '') + (rm.length ? ' &middot; ' + rm.join(' / ').toUpperCase() : '') + (sh ? ' &middot; ' + sh : '');",
    "(nts ? '<br>' + nts + ' NIGHTS' : '') + (rm.length ? '<br>' + rm.join(' / ').toUpperCase() : '') + (sh ? '<br>' + sh : '') /* HKRS413 */;")
open(p, 'w', encoding='utf-8').write(s); print('patched')
