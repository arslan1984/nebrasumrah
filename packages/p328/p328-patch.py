#!/usr/bin/env python3
# p328 (HKHO328): the seats-only hold screen shows no hotel (the hotel is chosen when the passengers are booked). usage: p328-patch.py <reserve7.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO328' in s:
    print('already patched'); sys.exit(2)
a = "/* HKGS316: no price for a seats-only hold */"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
b = a + """
            if (this.tba) { $r.find('.ht').replaceWith('<div class="rv-note" style="margin:0 0 10px"><i class="fas fa-info-circle"></i> <b>Hotels:</b> not chosen now. The agent chooses the hotel and rooms when the passengers are booked from this hold.</div>'); } /* HKHO328 */"""
open(path, 'w', encoding='utf-8').write(s.replace(a, b) + '\n/* HKHO328 */\n')
print('patched')
