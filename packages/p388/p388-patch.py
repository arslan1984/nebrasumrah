#!/usr/bin/env python3
# p388 (HKNS388): an infant takes no seat. 5 pax with one infant = 4 seats held / booked / counted. usage: p388-patch.py <prepare|groupbatch|reserve|live> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKNS388' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)

if kind == 'prepare':
    rep("$gpar = $this->batchParent($e, $pkg, count($pax));", "$gpar = $this->batchParent($e, $pkg, $this->seatCount($pax)); /* HKNS388 */")
    rep("$avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, '');\n\n            if (count($pax) > $avail) {", "$avail = $this->openSeats($pkg) - $this->bookedSeats($pkg, '');\n\n            if ($this->seatCount($pax) > $avail) {")
    rep("$e->set('seats', count($pax));", "$e->set('seats', $this->seatCount($pax));", 2)
    rep("$all = $prev === 0 && count($pax) === (int) $gpar->get('seats');", "$all = $prev === 0 && $this->seatCount($pax) === (int) $gpar->get('seats');")
    rep("$seatPax = count(array_filter($pax, fn($p) => empty($p['ownTicket'])));", "$seatPax = count(array_filter($pax, fn($p) => empty($p['ownTicket']) && ($p['type'] ?? '') !== 'Infant'));")
    rep("    /** HKGS315: the open group hold that a batch of passengers is booked from",
        "    /** HKNS388: an infant has no seat of its own: only adults and children are counted as seats */\n    private function seatCount(array $pax): int\n    {\n        return count(array_filter($pax, fn($p) => is_array($p) && ($p['type'] ?? '') !== 'Infant'));\n    }\n\n    /** HKGS315: the open group hold that a batch of passengers is booked from")
elif kind == 'groupbatch':
    rep("""            if ($at === null) {
                $at = count($held) - 1;
            }
""", """            if ($at === null && ($t['type'] ?? '') !== 'Infant') { /* HKNS388: an infant booked without a held infant takes no adult's seat */
                $at = -1;

                foreach ($held as $i => $h) {
                    if (($h['type'] ?? '') !== 'Infant') {
                        $at = $i;
                    }
                }
            }

            if ($at === null) {
                $at = -1;
            }
""")
    rep("""        $p->set('passengers', json_encode(array_values($held)));
        $p->set('seats', count($held));

        if (!$held) {""", """        $seatsLeft = count(array_filter($held, fn($h) => ($h['type'] ?? '') !== 'Infant')); /* HKNS388 */

        if ($seatsLeft === 0) {
            $held = [];
        }

        $p->set('passengers', json_encode(array_values($held)));
        $p->set('seats', $seatsLeft);

        if (!$held) {""")
elif kind == 'reserve':
    rep("        tbaSum: function () {", "        seatN: function () { return (this.pax || []).filter(function (x) { return x.type !== 'Infant'; }).length; }, /* HKNS388: an infant has no seat */\n        tbaSum: function () {")
    rep("'Hold ' + this.pax.length + ' Seats'", "'Hold ' + this.seatN() + ' Seats'")
    rep("else if (this.pax.length > this.avail) {", "else if (this.seatN() > this.avail) {")
    rep("seats: this.pax.length, tba: this.tba,", "seats: this.seatN(), tba: this.tba,")
    rep("holds <b>' + self.pax.length + '</b> seats", "holds <b>' + self.seatN() + '</b> seats")
    rep("' reserved for ' + self.pax.length + ' seats.", "' reserved for ' + self.seatN() + ' seats.")
    rep("Seats needed <b>' + this.pax.length + '</b>", "Seats needed <b>' + this.seatN() + '</b>")
elif kind == 'live':
    rep("var tot = function () { return st.adult + st.childWith + st.childWo + st.infant; };", "var tot = function () { return st.adult + st.childWith + st.childWo + st.infant; }, sn = function () { return st.adult + st.childWith + st.childWo; }; /* HKNS388: an infant has no seat */")
    rep("box('Seats to hold: ' + tot() + (tot() > 0 && st.adult < 1 ?", "box('Seats to hold: ' + sn() + (st.infant ? ' <span style=\"font-weight:400\">+ ' + st.infant + (st.infant > 1 ? ' infants' : ' infant') + ' (no seat)</span>' : '') + (tot() > 0 && st.adult < 1 ?")
    rep("(tot() > 0 && st.adult >= 1 && (!cap || tot() <= cap) ? '' : ' disabled')", "(tot() > 0 && st.adult >= 1 && (!cap || sn() <= cap) ? '' : ' disabled')")
    rep("if (t === 'p' && d > 0 && cap && tot() >= cap)", "if (t === 'p' && d > 0 && k !== 'infant' && cap && sn() >= cap)")
else:
    print('unknown kind'); sys.exit(1)
s += ("\n// HKNS388\n" if kind in ('prepare', 'groupbatch') else "\n/* HKNS388 */\n")
open(path, 'w', encoding='utf-8').write(s)
print('patched')
