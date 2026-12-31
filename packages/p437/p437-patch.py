#!/usr/bin/env python3
# p437 (HKNP437): no PNR row in the info box of the UR / UB document
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKNP437' in s: print('already patched'); sys.exit(2)
a = """(g.pnr ? '<div><span>PNR</span><b style="color:#f3d98b;letter-spacing:1px">' + e(String(g.pnr).toUpperCase()) + '</b></div>' : '') + """
if s.count(a) != 2: print('ANCHOR %d (want 2)' % s.count(a)); sys.exit(1)
s = s.replace(a, "") + "\n/* HKNP437 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
