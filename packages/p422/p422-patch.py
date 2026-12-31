#!/usr/bin/env python3
# p422 (HKCW422): passport pop-up wording: "before paying" becomes "before confirmation"
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
a = "Please compare the names with the passport before paying."
if s.count(a) < 1: print('already patched or anchor missing'); sys.exit(2)
s = s.replace(a, "Please compare the names with the passport before confirmation.") + "\n/* HKCW422 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
