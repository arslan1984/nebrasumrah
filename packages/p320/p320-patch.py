#!/usr/bin/env python3
# p320 (HKNV320): agent navbar without Live Umrah Packages / Live Groups; clearer "package not open" messages. usage: p320-patch.py <nav|ask|prep> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKNV320' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
    s = s.replace(a, b)
if kind == 'nav':
    rep("""    setInterval(hideDB, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hideDB, 100); });
}());""", """    setInterval(hideDB, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hideDB, 100); });
    /* HKNV320: agents' menu is limited: Live Umrah Packages and Live Groups are not in the menu (the Home buttons open the same pages). To undo, run the p320 undo. */
    function hideLV() {
        if (!/\\/portal(\\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-lv-off-css')) { var st = document.createElement('style'); st.id = 'hk-lv-off-css'; st.textContent = '.hk-lv-off{display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar ul.tabs > li > a').forEach(function (a) { var h = a.getAttribute('href') || ''; if (h === '#CPackage/live' || h === '#CAirGroup/live') { a.parentNode.classList.add('hk-lv-off'); } });
    }
    setInterval(hideLV, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hideLV, 100); });
}());""")
elif kind == 'ask':
    rep("""        [/only \\d+ .*seat|seats? (left|available)|not enough seats|seats are/i,""",
        """        [/not open for (this package|booking)|sold out/i, 'This package is not open for booking.', {
            agent: ['If you hold seats on this package, open your hold and use Book passengers from this hold.', 'Otherwise choose another package, or ask Nebras when it opens.'],
            pk: ['Open the package and check its status: it must be Opened for new bookings.'],
            ksa: ['This is a package status message for Pakistan staff.'],
            admin: ['The package status is not Opened (Unopened, Closed or Sold). Open it from Manage Packages. A Sold package has every seat held or booked.']}], /* HKNV320 */
        [/only \\d+ .*seat|seats? (left|available)|not enough seats|seats are/i,""")
elif kind == 'prep':
    a = "throw new BadRequest($pkg->get('status') === 'Sold' ? 'This package is sold out. If you hold seats on it, open your hold and book from there.' : 'Seats are not open for this package.');"
    b = "throw new BadRequest($pkg->get('status') === 'Sold' ? 'This package is sold out. If you hold seats on it, open your hold and book from there.' : 'This package is not open for booking' . ($pkg->get('status') === 'Unopened' ? ' yet' : '') . '.'); /* HKNV320 */"
    rep(a, b)
open(path, 'w', encoding='utf-8').write(s)
print('patched', kind)
