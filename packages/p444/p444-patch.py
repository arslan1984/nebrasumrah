#!/usr/bin/env python3
# p444 (HKLB444): airline logo in the Flights bar keeps its own colours, drawn bigger with a soft white outline
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKLB444' in s: print('already patched'); sys.exit(2)
a = ".hk-rc .fh .fal img{height:28px;max-width:110px;object-fit:contain;background:none;padding:0;filter:brightness(0)}"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, ".hk-rc .fh .fal{margin-block:-10px}.hk-rc .fh .fal img{height:42px;max-width:150px;object-fit:contain;background:none;padding:0;filter:drop-shadow(0 0 1px #fff) drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 2px #fff)}") + "\n/* HKLB444 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
