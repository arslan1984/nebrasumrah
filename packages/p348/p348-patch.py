#!/usr/bin/env python3
# p348 (HKIC348): the row actions are icon buttons (with a tooltip) in one line. usage: p348-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKIC348' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep(".hk-rb .vwb.r{background:#fff;color:#8a1c1c;border-color:#8a1c1c}", ".hk-rb .vwb.r{background:#fff;color:#8a1c1c;border-color:#8a1c1c}.hk-rb .acs{flex-direction:row;flex-wrap:wrap;gap:6px;align-items:center}.hk-rb .ib{width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border:1.5px solid #c9a646;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;cursor:pointer;padding:0;font-size:14px}.hk-rb .ib:hover{filter:brightness(1.15)}.hk-rb .ib.w{background:#fff;color:#0b2a5b}.hk-rb .ib.g{background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b}.hk-rb .ib.r{background:#fff;color:#8a1c1c;border-color:#8a1c1c}")
rep("[8, 9, 22, 10, 9, 9, 9, 24]", "[9, 10, 26, 11, 10, 10, 10, 14]")
rep("'<button type=\"button\" class=\"vwb\" data-vw>View</button>'", "'<button type=\"button\" class=\"ib\" data-vw title=\"View\"><i class=\"fas fa-eye\"></i></button>'")
rep("ab = function (a, t, c) { return '<button type=\"button\" class=\"vwb ' + c + '\" data-a=\"' + a + '\">' + t + '</button>'; };", "ab = function (a, t, c, ic) { return '<button type=\"button\" class=\"ib ' + c + '\" data-a=\"' + a + '\" title=\"' + t + '\"><i class=\"fas ' + ic + '\"></i></button>'; };")
rep("ab('hot', '&#127976; Held hotels', 'w')", "ab('hot', 'Held hotels', 'w', 'fa-hotel')")
rep("ab('book', 'Book passengers', 'g')", "ab('book', 'Book passengers', 'g', 'fa-user-plus')")
rep("ab('cancel', 'Cancel hold', 'r')", "ab('cancel', 'Cancel hold', 'r', 'fa-times-circle')")
rep("ab('conf', 'Confirm Reservation', '')", "ab('conf', 'Confirm Reservation', '', 'fa-check-circle')")
rep("ab('cancel', 'Cancel Reservation', 'r')", "ab('cancel', 'Cancel Reservation', 'r', 'fa-times-circle')")
open(path, 'w', encoding='utf-8').write(s + '\n// HKIC348\n')
print('patched')
