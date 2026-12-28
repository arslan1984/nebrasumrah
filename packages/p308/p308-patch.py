import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if 'HKGB308' in s: sys.exit("already")
t = s.rstrip()
if not t.endswith('}());'): sys.exit("end of file not as expected")
add = """    /* HKGB308: agents (portal) do not use the old "Group Bookings" list, so its menu item is hidden for them. Office and admin keep it. */
    function hideGB() {
        if (!/\\/portal(\\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-gb-off-css')) { var st = document.createElement('style'); st.id = 'hk-gb-off-css'; st.textContent = '.hk-gb-off{display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar a[href="#CGroupBooking"], .navbar a[href="#CGroupBooking"], .popover a[href="#CGroupBooking"], .dropdown-menu a[href="#CGroupBooking"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (li) { li.classList.add('hk-gb-off'); }
        });
    }
    setInterval(hideGB, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hideGB, 100); });
"""
t = t[:-len('}());')].rstrip('\n') + "\n" + add + "}());\n"
open(p, 'w', encoding='utf8').write(t); print("patched")
