#!/usr/bin/env python3
# p398 (HKNB398): after OK in the Group Reservation pop-up no bottom bar is shown (the Group Reservation button still switches the mode off)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKNB398' in s: print('already patched'); sys.exit(2)
a = "$gc.find('[data-go]').on('click', function () { $gc.remove(); $gb.show(); });"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "$gc.find('[data-go]').on('click', function () { $gc.remove(); /* HKNB398 */ });") + "\n/* HKNB398 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
