#!/usr/bin/env python3
# p451 (HKSH451): "Hold Hotels" button is called "Select Hotels"
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKSH451' in s: print('already patched'); sys.exit(2)
if s.count('Hold Hotels') != 1: print('ANCHOR %d' % s.count('Hold Hotels')); sys.exit(1)
s = s.replace('Hold Hotels', 'Select Hotels') + "\n/* HKSH451 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
