#!/usr/bin/env python3
# p409 (HKHD409): "held" reads "hold" / "on hold" in the group-hold screens, lists, documents and the proof PDF. usage: p409-patch.py <key> <file>
import sys
key, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKHD409' in s: print('already patched'); sys.exit(2)
R = {
 'grlock': [('HELD RATES', 'HOLD RATES'), ('View package as held', 'View Package On Hold')],
 'hklist': [('HELD RATES', 'HOLD RATES'), ("'Held hotels'", "'Hold Hotels'"), ('The seats that are still held are released.', 'The seats that are still on hold are released.')],
 'confirm': [('SEATS STILL HELD', 'SEATS STILL ON HOLD'), ("cell('SEATS HELD'", "cell('SEATS ON HOLD'"), ('&#127976; Held hotels', '&#127976; Hold Hotels'), ('only seats are held.', 'only seats are on hold.'), ('at the rates held on the day.', 'at the rates of the hold day.'), ('The seats that are still held are released.', 'The seats that are still on hold are released.')],
 'receipt': [('Seats Still Held', 'Seats Still On Hold'), ('&#127976; Held hotels', '&#127976; Hold Hotels')],
 'tba1': [('<small>SEATS HELD</small>', '<small>SEATS ON HOLD</small>'), ('<th>HELD</th>', '<th>ON HOLD</th>')],
 'live': [('SEATS HELD: ', 'SEATS ON HOLD: '), (' Seats Still Held &middot;', ' Seats Still On Hold &middot;'), (' seats held): choose', ' seats on hold): choose')],
 'reserve': [("' seats still held'", "' seats still on hold'"), ('seat(s) are still held for you', 'seat(s) are still on hold for you')],
 'tba': [('PROOF OF HELD RATES', 'PROOF OF HOLD RATES'), ('<b>SEATS HELD</b>', '<b>SEATS ON HOLD</b>'), ('<b>HELD ON</b>', '<b>HOLD DATE</b>'), ('RATES PER PERSON HELD FOR THIS GROUP', 'HOLD RATES PER PERSON FOR THIS GROUP')],
 'prepare': [('seat(s) are still held on this group reservation.', 'seat(s) are still on hold on this group reservation.')],
}[key]
for a, b in R:
    if s.count(a) < 1: print('ANCHOR missing: %s' % a); sys.exit(1)
    s = s.replace(a, b)
s += ("\n// HKHD409\n" if key in ('tba', 'prepare') else "\n/* HKHD409 */\n")
open(p, 'w', encoding='utf-8').write(s); print('patched')
