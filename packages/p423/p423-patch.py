#!/usr/bin/env python3
# p423 (HKFV423): document notices: "IT IS NOT A TICKET." becomes "IT IS NOT A FINAL VOUCHER."
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
a = "IT IS NOT A TICKET."
if s.count(a) < 1: print('already patched or anchor missing'); sys.exit(2)
s = s.replace(a, "IT IS NOT A FINAL VOUCHER.") + "\n/* HKFV423 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
