#!/usr/bin/env python3
# p446 (HKZR446): booking from a hold opens with the counts at 0 (no auto-fill of all the held seats); the agent adds only the passengers they have
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKZR446' in s: print('already patched'); sys.exit(2)
a = "if (nA + nC > 0) { this.n = "
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, "if (false /* HKZR446 */ && nA + nC > 0) { this.n = ")
open(p, 'w', encoding='utf-8').write(s); print('patched')
