#!/usr/bin/env python3
# p376 (HKHT376): Reservations list: a HOTEL column next to GROUP / PACKAGE; a main group UR shows "-", its bookings and plain URs show the hotel they picked. usage: p376-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHT376' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)

# read the hotels of the listed packages
rep("select: 'route,departureDate,airlineName,groupType,outbound,inbound'", "select: 'route,departureDate,airlineName,groupType,outbound,inbound,makkahHotel,makkahHotel2,madinahHotel'")
rep("me.pkp[p.id] = [[codes.length", "me.pkh = me.pkh || {}; me.pkh[p.id] = {mk: p.makkahHotel || '', mk2: p.makkahHotel2 || '', md: p.madinahHotel || ''}; /* HKHT376 */ me.pkp[p.id] = [[codes.length")

# hotelsTxt (hotels under the group) becomes hotelCell (own column)
i = s.index("        hotelsTxt: function (b) {")
j = s.index("        left: function (b) {")
new = """        hotelCell: function (b) { /* HKHT376: the hotel the booking picked; a main group UR has none, so "-" */
            if (b.tba) { return '-'; } var h = (this.pkh || {})[b.packageId]; if (!h) { return '-'; } var o = '';
            if (h.mk) { o += '<div class="hh"><b>MAKKAH</b> ' + e(h.mk + (h.mk2 ? ' / ' + h.mk2 : '')) + '</div>'; }
            if (h.md) { o += '<div class="hh"><b>MADINAH</b> ' + e(h.md) + '</div>'; }
            return o || '-';
        },
"""
s = s[:i] + new + s[j:]
rep(" + me.hotelsTxt(b),", ",")

# column
rep("['UR #', 'GROUP / PACKAGE', 'PAX', 'TIME LEFT', 'STATUS', 'CREATED', 'ACTIONS']", "['UR #', 'GROUP / PACKAGE', 'HOTEL', 'PAX', 'TIME LEFT', 'STATUS', 'CREATED', 'ACTIONS']")
rep("var W = k === 'res' ? [12, 30, 13, 10, 11, 11, 13]", "var W = k === 'res' ? [11, 19, 17, 10, 9, 11, 11, 12]")
rep("['name', 'pkg', 'seats', 'left', 'status', 'createdAt', '']", "['name', 'pkg', 'hotel', 'seats', 'left', 'status', 'createdAt', '']")
rep("pk, me.seatsTxt(b),", "pk, me.hotelCell(b), me.seatsTxt(b),")
rep(".hk-rb .hh{font-size:11px;color:#475a7a;margin-top:3px;white-space:normal;font-weight:400}", ".hk-rb .hh{font-size:11px;color:#475a7a;margin-top:3px;white-space:normal;font-weight:400}.hk-rb .hh b{color:#0b2a5b;font-weight:700}.hk-rb .hh:first-child{margin-top:0}")
s += "\n/* HKHT376 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
