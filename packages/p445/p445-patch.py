#!/usr/bin/env python3
# p445 (HKLC445): airline logo centred in the Flights bar, same height as the word "Flights"
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKLC445' in s: print('already patched'); sys.exit(2)
if 'HKLB444' not in s: print('p444 not installed'); sys.exit(1)
a = ".hk-rc .fh .fal{margin-block:-10px}.hk-rc .fh .fal img{height:42px;max-width:150px;object-fit:contain;background:none;padding:0;filter:drop-shadow(0 0 1px #fff) drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 2px #fff)}"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, ".hk-rc .fh{position:relative}.hk-rc .fh .fal{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);margin:0;display:flex;align-items:center;gap:12px}.hk-rc .fh .fal img{height:22px;max-width:120px;object-fit:contain;background:none;padding:0;filter:drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff)}") + "\n/* HKLC445 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
