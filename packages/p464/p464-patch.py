#!/usr/bin/env python3
# p464 (HKSM464): the Send Correction button is small and fits inside the Actions column
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKSM464' in s: print('already patched'); sys.exit(2)
a = 'style="--rlb:#0b2a5b;color:#f3d98b;width:auto;padding:0 12px;font-size:12px;font-weight:700;white-space:nowrap"><i class="fas fa-edit"></i> Send Correction</button>'
b = 'style="--rlb:#0b2a5b;color:#f3d98b;width:auto;height:22px;padding:0 7px;font-size:10px;font-weight:700;white-space:nowrap;gap:4px"><i class="fas fa-edit" style="font-size:10px"></i>Correction</button><!--HKSM464-->'
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('patched')
