#!/usr/bin/env python3
# p405 (HKCN405): the PACKAGE tag icon is a coin with a dollar sign (option B)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKCN405' in s: print('already patched'); sys.exit(2)
a = "<i class=\"fas fa-money-bill-wave\" style=\"margin-right:5px\"></i>PACKAGE"
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
coin = "<span style=\"display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;box-sizing:border-box;border:1.6px solid currentColor;border-radius:50%;font-size:10px;font-weight:800;line-height:1;margin-right:5px\">$</span>PACKAGE"
s = s.replace(a, coin) + "\n/* HKCN405 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
