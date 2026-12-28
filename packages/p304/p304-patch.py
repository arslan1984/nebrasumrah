import sys
p = sys.argv[1]; s = open(p).read()
if 'HKPB304' in s: sys.exit("already")
a = "    window.addEventListener('hashchange', function () { setTimeout(addRB, 200); });\n}());"
if s.count(a) != 1: sys.exit("anchor %d" % s.count(a))
b = """    window.addEventListener('hashchange', function () { setTimeout(addRB, 200); });
    /* HKPB304: agents (portal) no longer see the old "Package Bookings" menu item: their UR / UB lists are now under Reservation and Booking.
       The item is only hidden (clones such as TBA Groups, Reservation, Booking are untouched), the page itself still opens from links. */
    function hidePB() {
        if (!/\\/portal(\\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-pb-off-css')) { var st = document.createElement('style'); st.id = 'hk-pb-off-css'; st.textContent = '.hk-pb-off:not(.hk-tba-li):not(.hk-rb-li){display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar a[href="#CPackageBooking"], .navbar a[href="#CPackageBooking"], .popover a[href="#CPackageBooking"], .dropdown-menu a[href="#CPackageBooking"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (li && !li.classList.contains('hk-tba-li') && !li.classList.contains('hk-rb-li')) { li.classList.add('hk-pb-off'); }
        });
    }
    setInterval(hidePB, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hidePB, 100); });
}());"""
open(p, 'w').write(s.replace(a, b))
print("patched")
