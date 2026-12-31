#!/usr/bin/env python3
# usage: p453-patch.py <js|prep> <file>
# p453 (HKQB453): Quint room offer is not tied to a Quint price. Quint is never shown on the package: the room stays Sharing (price and accounts as Sharing); "Yes, Quint Room" only marks the 5 passengers as quint:true for the back office. The offer is made for every hotel except MASARAT KHALIL.
import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKQB453' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'js':
    if 'HKQR452' not in s: print('p452 not installed'); sys.exit(1)
    rep("!!((this.pr || {}).Adult || {}).Quint", "!/MASARAT KHALIL/i.test(String((this.group || {}).makkahHotel || '') + ' ' + String((this.group || {}).madinahHotel || '')) /* HKQB453 */")
    rep("self.room = 'Quint'; self.share = ''; self.mk(); self.draw();", "self.quintYes = true; self.draw(); Espo.Ui.success('Quint room added'); /* HKQB453 */")
    rep("return {type: p.type, room: p.room, sex: p.sex, sharing: p.sharing || '', childBed: p.childBed || ''}; })", "return {type: p.type, room: p.room, sex: p.sex, sharing: p.sharing || '', childBed: p.childBed || '', quint: (self.quintYes && self.room === 'Sharing' && self.share === 'Family' && self.quintBeds() === 5 && p.type !== 'Infant') ? true : undefined}; })")
elif kind == 'prep':
    rep("""            if ($pax[$i]['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $pax[$i]['sharing'] = $p['sharing'];
            }
""", """            if ($pax[$i]['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $pax[$i]['sharing'] = $p['sharing'];

                if (!empty($p['quint']) && $p['sharing'] === 'Family' && $t !== 'Infant') {
                    $pax[$i]['quint'] = true; /* HKQB453: a separate Quint room: priced and booked as Sharing, marked for the back office */
                }
            }
""")
    rep("""            if ($q['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $q['sharing'] = $p['sharing'];
            }
""", """            if ($q['room'] === 'Sharing' && in_array($p['sharing'] ?? '', ['Gender', 'Family'], true)) {
                $q['sharing'] = $p['sharing'];

                if (!empty($p['quint']) && $p['sharing'] === 'Family' && $t !== 'Infant') {
                    $q['quint'] = true; /* HKQB453 */
                }
            }
""")
    rep("""            if (!empty($old[$i]['childBed'])) {
                $pax[$i]['childBed'] = $old[$i]['childBed']; /* HKKID267 */
            }
""", """            if (!empty($old[$i]['childBed'])) {
                $pax[$i]['childBed'] = $old[$i]['childBed']; /* HKKID267 */
            }

            if (!empty($old[$i]['quint'])) {
                $pax[$i]['quint'] = true; /* HKQB453 */
            }
""")
    rep("""            if (!empty($old[$i]['childBed'])) {
                $pax[$i]['childBed'] = $old[$i]['childBed']; /* HKKID267 fixed by the reservation: the client cannot change it */
            }
""", """            if (!empty($old[$i]['childBed'])) {
                $pax[$i]['childBed'] = $old[$i]['childBed']; /* HKKID267 fixed by the reservation: the client cannot change it */
            }

            if (!empty($old[$i]['quint'])) {
                $pax[$i]['quint'] = true; /* HKQB453 */
            }
""")
    s += "\n// HKQB453\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
