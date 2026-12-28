import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p).read()
if 'HKRB302' in s: sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
if kind == 'ctl':
    sub("action === 'tba' || action === 'tbaPick')", "action === 'tba' || action === 'tbaPick' || action === 'res' || action === 'bk')")
    sub("        actionTbaPick: function () {", """        /* HKRB302: Reservation and Booking lists */
        actionRes: function (options) { this.main('custom:views/c-package-booking/hklist1', {kind: 'res', st: (options || {}).st}); },
        actionBk: function (options) { this.main('custom:views/c-package-booking/hklist1', {kind: 'bk', st: (options || {}).st}); },

        actionTbaPick: function () {""")
if kind == 'nav':
    sub("    window.addEventListener('hashchange', function () { setTimeout(addTba, 200); });\n}());", """    window.addEventListener('hashchange', function () { setTimeout(addTba, 200); });
    /* HKRB302: Reservation and Booking menu items, each with its sub categories, just after Package Bookings (same menu code as TBA Groups) */
    var RB = [
        {k: 'res', t: 'Reservation', ic: 'fa-hourglass-half', def: 'hold', subs: [['hold', 'On Hold'], ['confirmed', 'Confirmed'], ['cancelled', 'Cancelled'], ['all', 'All']]},
        {k: 'bk', t: 'Booking', ic: 'fa-clipboard-check', def: 'pending', subs: [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']]}
    ];
    function rbClone(li, text, icon, href, extra) {
        var n = li.cloneNode(true); n.classList.add('hk-rb-li'); extra.split(' ').forEach(function (c) { if (c) { n.classList.add(c); } });
        n.classList.remove('hk-tba-li'); n.removeAttribute('data-name'); n.classList.remove('active');
        n.querySelectorAll('.hk-bn').forEach(function (b) { b.remove(); });
        n.querySelectorAll('[data-name]').forEach(function (x) { x.removeAttribute('data-name'); });
        var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, null, false), t, hit = 0;
        while ((t = w.nextNode())) { if (/Package Bookings/i.test(t.nodeValue)) { t.nodeValue = t.nodeValue.replace(/Package Bookings/i, text); hit++; } }
        n.querySelectorAll('[title]').forEach(function (x) { x.setAttribute('title', text); });
        var ic = n.querySelector('[class*="fa-"]'); if (ic) { ic.className = ic.className.replace(/fa-[a-z0-9-]+/g, icon); }
        var link = n.querySelector('a'); if (link) { link.setAttribute('href', href); link.classList.remove('active'); }
        return (hit && link) ? n : null;
    }
    function addRB() {
        if (document.hidden) { return; }
        if (!document.getElementById('hk-rb-nav-css')) { var st = document.createElement('style'); st.id = 'hk-rb-nav-css'; st.textContent = '.hk-rb-sub>a,.hk-rb-sub a{padding-left:46px!important;font-size:13px!important}.hk-rb-sub [class*="fa-"]{font-size:9px!important}'; document.head.appendChild(st); }
        var m = location.hash.match(/^#CPackageBooking\\/(res|bk)\\b/), cur = m ? m[1] : '', sm = location.hash.match(/st=([a-z]+)/), cst = sm ? sm[1] : '';
        document.querySelectorAll('#navbar a[href="#CPackageBooking"], .navbar a[href="#CPackageBooking"], .popover a[href="#CPackageBooking"], .dropdown-menu a[href="#CPackageBooking"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (!li || !li.parentElement || li.classList.contains('hk-rb-li') || li.classList.contains('hk-tba-li')) { return; }
            var par = li.parentElement, after = li;
            RB.forEach(function (d) {
                var main = par.querySelector('.hk-rb-main-' + d.k);
                if (!main) {
                    main = rbClone(li, d.t, d.ic, '#CPackageBooking/' + d.k + '/st=' + d.def, 'hk-rb-main hk-rb-main-' + d.k);
                    if (!main) { return; }
                    after.parentElement.insertBefore(main, after.nextSibling);
                    var prev = main;
                    d.subs.forEach(function (s) {
                        var sub = rbClone(li, s[1], 'fa-circle', '#CPackageBooking/' + d.k + '/st=' + s[0], 'hk-rb-sub hk-rb-sub-' + d.k); if (!sub) { return; }
                        sub.setAttribute('data-hkst', s[0]); prev.parentElement.insertBefore(sub, prev.nextSibling); prev = sub;
                    });
                }
                var last = main; while (last.nextElementSibling && last.nextElementSibling.classList.contains('hk-rb-sub-' + d.k)) { last = last.nextElementSibling; }
                after = last;
                main.classList.toggle('active', cur === d.k);
                par.querySelectorAll('.hk-rb-sub-' + d.k).forEach(function (sub) { sub.style.display = cur === d.k ? '' : 'none'; sub.classList.toggle('active', cur === d.k && sub.getAttribute('data-hkst') === (cst || d.def)); });
            });
            if (cur) { li.classList.remove('active'); }
        });
    }
    setInterval(addRB, 1200);
    window.addEventListener('hashchange', function () { setTimeout(addRB, 200); });
}());""")
open(p, 'w').write(s); print(kind + ": patched")
