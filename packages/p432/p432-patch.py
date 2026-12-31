#!/usr/bin/env python3
# p432 (HKFW432): "Flights" -> "Flight" in the group reservation texts and the Select Flight button
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKFW432' in s: print('already patched'); sys.exit(2)
for a, n in (("Choose the Flights and Reserve # of Seats", 2), ("'Select Flights'", 1)):
    if s.count(a) != n: print('ANCHOR %d (want %d): %s' % (s.count(a), n, a)); sys.exit(1)
s = s.replace("Choose the Flights and Reserve # of Seats", "Choose the Flight and Reserve # of Seats").replace("'Select Flights'", "'Select Flight'") + "\n/* HKFW432 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
