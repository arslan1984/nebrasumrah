#!/usr/bin/env python3
# p331 (HKHO331): the note about the package PDF is shown once on the hold screen (under the group name), not again under the seats
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO331' in s:
    print('already patched'); sys.exit(2)
a = """ +
                '<div class="rv-note"><i class="fas fa-info-circle"></i> The package PDF with every room rate is saved with this hold, and these rates stay the same for the whole group. When the passports are in, choose the same package again and book the passengers from this hold.</div>';"""
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
s = s.replace(a, "; /* HKHO331 */")
open(path, 'w', encoding='utf-8').write(s + '\n/* HKHO331 */\n')
print('patched')
