#!/usr/bin/env python3
# p442 (HKLR442): airline logo in the Flights bar drawn in solid dark navy so it reads on the gold
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKLR442' in s: print('already patched'); sys.exit(2)
a = ".hk-rc .fh .fal img{height:26px;max-width:90px;object-fit:contain;background:none;padding:0}"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, ".hk-rc .fh .fal img{height:28px;max-width:110px;object-fit:contain;background:none;padding:0;filter:brightness(0)}") + "\n/* HKLR442 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
