#!/usr/bin/env python3
# p326 (HKNV326): menu names "Reservations - (UR)" / "Bookings - (UB)"; click on the open Reservations / Bookings closes its drop-down, click again opens it. usage: p326-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKNV326' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:60])); sys.exit(1)
    s = s.replace(a, b)
rep("'Reservation', 'Reservations (UR)');", "'Reservation', 'Reservations - (UR)'); /* HKNV326 */")
rep("'Booking', 'Bookings (UB)');", "'Booking', 'Bookings - (UB)');")
rep("par.querySelectorAll('.hk-rb-sub-' + d.k).forEach(function (sub) { sub.style.display = cur === d.k ? '' : 'none';",
    "if (cur !== d.k) { (window.HKRBCOL = window.HKRBCOL || {})[d.k] = false; } /* HKNV326 */\n                par.querySelectorAll('.hk-rb-sub-' + d.k).forEach(function (sub) { sub.style.display = cur === d.k && !(window.HKRBCOL || {})[d.k] ? '' : 'none';")
rep("    setInterval(addRB, 1200);\n", """    /* HKNV326: a click on the open Reservations / Bookings closes its drop-down, another click opens it again */
    document.addEventListener('click', function (ev) {
        var a = ev.target.closest && ev.target.closest('#navbar li.hk-rb-main > a'); if (!a) { return; }
        var k = a.parentElement.classList.contains('hk-rb-main-res') ? 'res' : 'bk', m = location.hash.match(/^#CPackageBooking\\/(res|bk)\\b/);
        if (!m || m[1] !== k) { (window.HKRBCOL = window.HKRBCOL || {})[k] = false; return; }
        ev.preventDefault(); ev.stopPropagation();
        window.HKRBCOL = window.HKRBCOL || {}; window.HKRBCOL[k] = !window.HKRBCOL[k];
        document.querySelectorAll('#navbar li.hk-rb-sub-' + k).forEach(function (sub) { sub.style.display = window.HKRBCOL[k] ? 'none' : ''; });
    }, true);
    setInterval(addRB, 1200);
""")
open(path, 'w', encoding='utf-8').write(s + '\n/* HKNV326 */\n')
print('patched')
