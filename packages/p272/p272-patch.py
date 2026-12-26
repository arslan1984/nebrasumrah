import sys
p = sys.argv[1]; s = open(p).read()
if 'HKTBA272' in s: sys.exit("already")
i = s.rstrip().rfind('}());')
if i < 0 or s.count('HKBDG257') < 1: sys.exit("anchor not found")
blk = r"""
    /* HKTBA272: a "TBA Groups" menu item just before Package Bookings, for everybody who has Package Bookings (works for every kind of menu) */
    function addTba() {
        if (document.hidden) { return; }
        var on = /^#CPackageBooking\/(tba|tbaPick)\b/.test(location.hash);
        document.querySelectorAll('#navbar a[href="#CPackageBooking"], .navbar a[href="#CPackageBooking"], .popover a[href="#CPackageBooking"], .dropdown-menu a[href="#CPackageBooking"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (!li || !li.parentElement) { return; }
            var pv = li.previousElementSibling;
            if (!pv || !pv.classList.contains('hk-tba-li')) {
                var n = li.cloneNode(true); n.classList.add('hk-tba-li'); n.removeAttribute('data-name'); n.classList.remove('active');
                n.querySelectorAll('.hk-bn').forEach(function (b) { b.remove(); });
                n.querySelectorAll('[data-name]').forEach(function (x) { x.removeAttribute('data-name'); });
                var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, null, false), t, hit = 0;
                while ((t = w.nextNode())) { if (/Package Bookings/i.test(t.nodeValue)) { t.nodeValue = t.nodeValue.replace(/Package Bookings/i, 'TBA Groups'); hit++; } }
                n.querySelectorAll('[title]').forEach(function (x) { x.setAttribute('title', 'TBA Groups'); });
                var ic = n.querySelector('[class*="fa-"]'); if (ic) { ic.className = ic.className.replace(/fa-[a-z0-9-]+/g, 'fa-users'); }
                var link = n.querySelector('a'); if (link) { link.setAttribute('href', '#CPackageBooking/tba'); link.classList.remove('active'); }
                if (!hit || !link) { return; }
                li.parentElement.insertBefore(n, li); pv = n;
            }
            pv.classList.toggle('active', on);
            if (on) { li.classList.remove('active'); }
        });
    }
    setInterval(addTba, 1200);
    window.addEventListener('hashchange', function () { setTimeout(addTba, 200); });
"""
s = s[:i] + blk.lstrip('\n') + s[i:]
open(p, 'w').write(s); print('hk-badge: patched')
