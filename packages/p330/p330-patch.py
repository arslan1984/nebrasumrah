#!/usr/bin/env python3
# p330 (HKHO330): the group reservation bar says what the agent does: choose the flight, then the seats
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO330' in s:
    print('already patched'); sys.exit(2)
a = "GROUP RESERVATION: choose a package, then a price. Only seats are held; rooms and beds come later."
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
s = s.replace(a, "GROUP RESERVATION: choose the flight, then the number of seats (adults, children, infants). No hotel or room is chosen now.")
open(path, 'w', encoding='utf-8').write(s + '\n/* HKHO330 */\n')
print('patched')
