#!/usr/bin/env python3
# p332 (HKHO332): the line "Seats only. Rooms, beds and rates are chosen when the passports are in." is removed from the hold screen
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO332' in s:
    print('already patched'); sys.exit(2)
a = "<small>Seats only. Rooms, beds and rates are chosen when the passports are in.</small>"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
s = s.replace(a, "")
open(path, 'w', encoding='utf-8').write(s + '\n/* HKHO332 */\n')
print('patched')
