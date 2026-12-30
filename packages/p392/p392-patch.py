#!/usr/bin/env python3
# p392 (HKOH392): group hold pop-up: "UR# N ON HOLD", time limit with day, note
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKOH392' in s: print('already patched'); sys.exit(2)
a = "X.modal('<h3>Seats held</h3><p>UR# <b>' + b.name + '</b> holds <b>' + self.seatN() + '</b> seats, with the package PDF attached. When the passports are in, choose the same package and book the passengers from this hold.</p>"
b = ("X.modal('<h3>UR# ' + b.name + ' ON HOLD</h3><p style=\"margin:0 0 6px\"><b>Time limit :</b> ' + (function () { var d = b.tbaDeadline ? new Date(String(b.tbaDeadline).replace(' ', 'T') + 'Z') : null; if (!d || isNaN(d.getTime())) { return '-'; } var z = function (n) { return (n < 10 ? '0' : '') + n; }; return self.fdate(d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate())) + ', ' + z(d.getHours()) + ':' + z(d.getMinutes()); })() + '</p>"
     "<p style=\"margin:0\"><b>Note:</b> Submit Passports &amp; Choose Package Hotels For UR Confirmation</p>")
if s.count(a) != 1: print('ANCHOR count %d' % s.count(a)); sys.exit(1)
s = s.replace(a, b) + "\n/* HKOH392 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
