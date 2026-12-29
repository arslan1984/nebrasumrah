#!/usr/bin/env python3
# p325 (HKNV325): agent menu: Travel Vouchers hidden; Reservations (UR), Bookings (UB), Account Ledger. usage: p325-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKNV325' in s:
    print('already patched'); sys.exit(2)
a = """    window.addEventListener('hashchange', function () { setTimeout(hideLV, 100); });
}());"""
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
b = """    window.addEventListener('hashchange', function () { setTimeout(hideLV, 100); });
    /* HKNV325: agents: no Travel Vouchers in the menu; Reservations (UR), Bookings (UB), Account Ledger */
    function nvNames() {
        if (!/\\/portal(\\/|$)/.test(location.pathname)) { return; }
        document.querySelectorAll('#navbar ul.tabs > li[data-name="CHotelVoucher"]').forEach(function (li) { li.classList.add('hk-lv-off'); });
        var set = function (sel, from, to) { document.querySelectorAll(sel).forEach(function (sp) { if (sp.textContent.trim() === from) { sp.textContent = to; } }); };
        set('#navbar li.hk-rb-main-res .full-label', 'Reservation', 'Reservations (UR)');
        set('#navbar li.hk-rb-main-bk .full-label', 'Booking', 'Bookings (UB)');
        set('#navbar li[data-name="CAgentLedger"] .full-label', 'Agent Ledger', 'Account Ledger');
    }
    setInterval(nvNames, 1000);
    window.addEventListener('hashchange', function () { setTimeout(nvNames, 100); });
}());"""
open(path, 'w', encoding='utf-8').write(s.replace(a, b))
print('patched')
