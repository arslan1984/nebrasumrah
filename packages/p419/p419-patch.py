#!/usr/bin/env python3
# p419 (HKRL419): after Reserve (normal or group hold) the agent lands on the Reservation list (On Hold tab); a booking made from a hold still opens its confirm page
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRL419' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("if (!self.tba) { window.location.hash = go; return; }", "if (!self.tba) { window.location.hash = self.gr ? go : '#CPackageBooking/res/st=hold'; return; } /* HKRL419 */")
if "'#CPackageBooking/receipt/id=' + b.id; }); /* HKTL395 HKRD418 */" in s:
    s = s.replace("window.location.hash = '#CPackageBooking/receipt/id=' + b.id; }); /* HKTL395 HKRD418 */", "window.location.hash = '#CPackageBooking/res/st=hold'; }); /* HKTL395 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
