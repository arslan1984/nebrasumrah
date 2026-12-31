#!/usr/bin/env python3
# p447 (HKHL447): chosen hotel line on the book-from-hold screen: MAKKAH - hotel | MADINAH - hotel  [ROOM]
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKHL447' in s: print('already patched'); sys.exit(2)
a = """var line = picked ? '<b>MAKKAH</b> ' + e(g.makkahHotel || '-') + (g.makkahHotel2 ? ' + ' + e(g.makkahHotel2) : '') + ' &nbsp;&middot;&nbsp; <b>MADINAH</b> ' + e(g.madinahHotel || '-') + ' &nbsp;&middot;&nbsp; <b>' + e(String(this.room).toUpperCase()) + '</b>' :"""
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
dsh = """<span style="color:#d9b25f;font-weight:700;margin:0 6px">&mdash;</span>"""
new = ("""var line = picked ? '<b style="color:#0b2a5b">MAKKAH</b>""" + dsh + """' + e(g.makkahHotel || '-') + (g.makkahHotel2 ? ' + ' + e(g.makkahHotel2) : '') + '<span style="display:inline-block;width:2px;height:16px;background:#d9b25f;vertical-align:-3px;margin:0 12px"></span><b style="color:#0b2a5b">MADINAH</b>""" + dsh + """' + e(g.madinahHotel || '-') + '<span style="display:inline-block;background:#0b2a5b;color:#f3d98b;border-radius:999px;padding:1px 12px;font-size:12px;font-weight:700;margin-left:12px">' + e(String(this.room).toUpperCase()) + '</span>' : /* HKHL447 */""")
s = s.replace(a, new)
open(p, 'w', encoding='utf-8').write(s); print('patched')
