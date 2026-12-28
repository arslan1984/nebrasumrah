import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if 'HKGR314' in s: sys.exit("already")
a = "    function addTba() {\n        if (document.hidden) { return; }"
if s.count(a) != 1: sys.exit("anchor %d" % s.count(a))
s = s.replace(a, "    function addTba() {\n        if (document.hidden || true) { return; } /* HKGR314: no separate Group Reservation menu item: group reservations are inside Reservation and Booking */")
open(p, 'w', encoding='utf8').write(s); print("patched")
