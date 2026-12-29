#!/usr/bin/env python3
# p333 (HKHO333): the seat counts line above "Change seats" is removed (the footer already shows it)
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO333' in s:
    print('already patched'); sys.exit(2)
a = """return '<div class="rv-g">' + line + '</div><div style="margin-top:10px"><button type="button" class="hkp-g" data-tl-chg="1">Change seats</button></div>';"""
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
s = s.replace(a, """return '<div><button type="button" class="hkp-g" data-tl-chg="1">Change seats</button></div>'; /* HKHO333 */""")
open(path, 'w', encoding='utf-8').write(s + '\n/* HKHO333 */\n')
print('patched')
