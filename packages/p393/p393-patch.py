#!/usr/bin/env python3
# p393 (HKGC393): Group Reservation: centred pop-up "Choose the Flights and Reserve # of Seats" (OK keeps the mode, a small bar stays for Cancel)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKGC393' in s: print('already patched'); sys.exit(2)
t1 = "'GROUP RESERVATION: choose the flight, then the number of seats (adults, children, infants). No hotel or room is chosen now.')"
t2 = "'GROUP RESERVATION: Choose the Flights and Reserve # of Seats')"
a = "$('#hk-tba-bar [data-x]').on('click', function () { window.HKTBAADD = null; window.HKTBAON = false; $('#hk-tba-bar').remove(); });\n"
card = (a +
"                if (!(window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000)) { /* HKGC393 */\n"
"                    var $gb = $('#hk-tba-bar').hide(), $gc = $('<div id=\"hk-tba-card\" style=\"position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1050;width:min(440px,92vw);box-sizing:border-box;background:#fff;border-radius:16px;border-top:8px solid #d9b25f;padding:20px 24px;box-shadow:0 18px 50px rgba(7,29,66,.4)\"><h3 style=\"margin:0 0 8px;color:#0b2a5b;font-weight:800;font-size:20px\">Group Reservation</h3><p style=\"margin:0 0 18px;color:#0b2a5b;font-size:15px;font-weight:600\">Choose the Flights and Reserve # of Seats</p><div style=\"display:flex;justify-content:flex-end;gap:10px\"><button type=\"button\" data-gc style=\"background:#fff;color:#0b2a5b;border:1.5px solid #0b2a5b;border-radius:8px;padding:6px 16px;font-weight:800;cursor:pointer\">Cancel</button><button type=\"button\" data-go style=\"background:#0b2a5b;color:#f3d98b;border:1.5px solid #d9b25f;border-radius:8px;padding:6px 22px;font-weight:800;cursor:pointer\">OK</button></div></div>');\n"
"                    $('body').append($gc);\n"
"                    $gc.find('[data-go]').on('click', function () { $gc.remove(); $gb.show(); });\n"
"                    $gc.find('[data-gc]').on('click', function () { $gc.remove(); window.HKTBAADD = null; window.HKTBAON = false; $gb.remove(); $('.hk-up [data-act=\"grb\"]').removeClass('on'); });\n"
"                }\n")
for x in (t1, a):
    if s.count(x) != 1: print('ANCHOR count %d: %s' % (s.count(x), x[:60])); sys.exit(1)
s = s.replace(t1, t2).replace(a, card) + "\n/* HKGC393 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
