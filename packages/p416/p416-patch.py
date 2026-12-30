#!/usr/bin/env python3
# p416 (HKUB416): the Bookings list uses the same columns and layout as the Reservations list
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKUB416' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("['UB #', 'AGENT', 'GROUP / PACKAGE', 'PAX', 'TOTAL', 'STAGE', 'STATUS', 'CREATED', 'ACTIONS']", "['UB #', 'GROUP / PACKAGE', 'HOTEL', 'PAX', 'TOTAL', 'STATUS', 'CREATED', 'ACTIONS']")
rep("[8, 10, 26, 6, 10, 6, 12, 13, 9]", "[11, 19, 17, 8, 11, 12, 11, 11]")
rep("['name', 'agent', 'pkg', 'seats', 'total', 'stage', 'status', 'createdAt', '']", "['name', 'pkg', 'hotel', 'seats', 'total', 'status', 'createdAt', '']")
rep(": [e(b.name), e(b.agentName || ''), pk, e(b.seats), 'PKR ' + Number(b.totalPkr || 0).toLocaleString('en-US', {maximumFractionDigits: 0}), e(b.stage), ",
    ": [e(b.name) + ((function () { var u2 = me.getUser && me.getUser(); return !(u2 && u2.isPortal && u2.isPortal()) && b.agentName; }()) ? '<div class=\"sm2\">' + e(b.agentName) + '</div>' : ''), pk.replace('<!--E-->', ''), me.hotelCell(b), me.seatsTxt(b), 'PKR ' + Number(b.totalPkr || 0).toLocaleString('en-US', {maximumFractionDigits: 0}), /* HKUB416 */ ")
open(p, 'w', encoding='utf-8').write(s); print('patched')
