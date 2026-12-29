#!/usr/bin/env python3
# p335 (HKHO335): hotels of the same Umrah flight share its seats: the held seats can be booked on any of them. usage: p335-patch.py <prep|reserve> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKHO335' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'prep':
    rep("""            $pkgDiff = $gpar->get('packageId') !== $e->get('packageId');
""", """            $pkgDiff = $gpar->get('packageId') !== $e->get('packageId');

            if ($pkgDiff) { /* HKHO335: the hotels of one Umrah flight draw on the same seats, so the held seats are good for any of them */
                $pp = $this->em->getEntityById('CPackage', (string) $gpar->get('packageId'));

                if ($pp && (string) $pp->get('umrahKey') !== '') {
                    foreach ((new \\Espo\\Custom\\Classes\\HotelKurki\\SeatSync($this->em))->siblings($pp) as $sb) {
                        if ($sb->getId() === $e->get('packageId')) {
                            $pkgDiff = false;
                        }
                    }
                }
            }
""")
    s += '\n// HKHO335\n'
else:
    rep("select: 'seatsLeft,status'", "select: 'seatsLeft,status,umrahKey'")
    rep("this.grSeats[x.id] = x; }.bind(this)); go(); }.bind(this), go);", "this.grSeats[x.id] = x; }.bind(this)); var ok = (this.grSeats[pb.packageId] || {}).umrahKey; if (ok && (this.grSeats[this.gid] || {}).umrahKey === ok) { this.avail = parseInt(pb.seats, 10) || 0; } /* HKHO335 */ go(); }.bind(this), go);")
    rep("var bad = !own && (!sk || sk.status !== 'Opened' || left < need), rt = o.rates || {};", "var ok0 = ((self.grSeats || {})[self.grPb.packageId] || {}).umrahKey, pooled = !own && !!ok0 && !!sk && sk.umrahKey === ok0; /* HKHO335 */ var bad = !own && !pooled && (!sk || sk.status !== 'Opened' || left < need), rt = o.rates || {};")
    rep("(own ? 'held' : (bad ? 'not enough seats' : left + ' seats'))", "(own || pooled ? 'held' : (bad ? 'not enough seats' : left + ' seats'))")
    s += '\n/* HKHO335 */\n'
open(path, 'w', encoding='utf-8').write(s)
print('patched', kind)
