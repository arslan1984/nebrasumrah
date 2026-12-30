#!/usr/bin/env python3
# p403 (HKRB403): reserve screen: no "Seats needed N", only Adults / Children / Infants; Reserve button gold with the blue running light
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRB403' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("<div class=\"rv-s\">Seats needed <b>' + this.seatN() + '</b> &nbsp;(Adults <b>' + this.n.Adult.M + '</b> &middot; Children <b>' + this.n.Child.M + '</b> &middot; Infants <b>' + this.n.Infant.M + '</b>)</div>", "<div class=\"rv-s\">Adults <b>' + this.n.Adult.M + '</b> &middot; Children <b>' + this.n.Child.M + '</b> &middot; Infants <b>' + this.n.Infant.M + '</b></div>")
rep("<button class=\"bt' + (this.tba ? ' gb' : '') + '\" data-act=\"reserve\">", "<button class=\"bt gb\" data-act=\"reserve\">")
s += "\n/* HKRB403 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
