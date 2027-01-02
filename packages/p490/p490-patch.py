#!/usr/bin/env python3
# p490 (HKNL490): the words FLIGHT and HOTEL are removed from the header rows (the empty cell stays so the columns keep their place)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKNL490' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep('<span class="hs">Flight</span>', '<span class="hs"></span>')
rep('<span class="hs hs2">Hotel</span>', '<span class="hs hs2"></span><!--HKNL490-->')
open(p, 'w', encoding='utf-8').write(s); print('patched')
