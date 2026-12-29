/* Red number on the "Agent Applications" menu item: counts web sign-ups still waiting (status New). */
(function () {
    'use strict';
    var count = 0, busy = false;

    function css() {
        if (document.getElementById('hk-badge-css')) { return; }
        var s = document.createElement('style');
        s.id = 'hk-badge-css';
        s.textContent = '.hk-badge{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;margin-left:6px;border-radius:9px;background:#e11d2e;color:#fff;font:700 11px/18px "Segoe UI",Inter,system-ui,Arial,sans-serif;box-shadow:0 0 0 2px rgba(255,255,255,.25);vertical-align:middle}.hk-badge[hidden]{display:none}.hk-badge-g{position:absolute!important;right:30px;top:50%;margin:-9px 0 0 0!important}';
        document.head.appendChild(s);
    }

    function links() {
        return document.querySelectorAll('.navbar a[href="#Lead"], .navbar a[data-name="Lead"], #navbar a[href="#Lead"], #navbar a[data-name="Lead"]');
    }

    function paint() {
        css();
        links().forEach(function (a) {
            var b = a.querySelector('.hk-badge');
            if (!b) {
                b = document.createElement('span');
                b.className = 'hk-badge';
                b.setAttribute('title', 'New agent applications waiting for review');
                a.appendChild(b);
            }
            b.textContent = count > 99 ? '99+' : String(count);
            b.hidden = count < 1;
        });
        // also show it on the collapsed "Agents & Partners" group header
        var hdr = null;
        document.querySelectorAll('.navbar button, .navbar a, #navbar button, #navbar a').forEach(function (el) {
            if (!hdr && !el.matches('a[href="#Lead"]') && /^\s*Agents\s*&\s*Partners\s*$/i.test(el.firstChild && el.textContent.replace(/\d+\s*$/, ''))) { hdr = el; }
        });
        document.querySelectorAll('.hk-badge-g').forEach(function (x) { if (!hdr || !hdr.contains(x)) { x.remove(); } });
        if (hdr) {
            var g = hdr.querySelector('.hk-badge-g');
            if (!g) {
                g = document.createElement('span');
                g.className = 'hk-badge hk-badge-g';
                g.setAttribute('title', 'New agent applications waiting for review');
                if (getComputedStyle(hdr).position === 'static') { hdr.style.position = 'relative'; }
                hdr.appendChild(g);
            }
            g.textContent = count > 99 ? '99+' : String(count);
            g.hidden = count < 1;
        }
    }

    function refresh() {
        if (busy || document.hidden || !window.Espo || !Espo.Ajax) { return; }
        if (!links().length) { return; }
        busy = true;
        Espo.Ajax.getRequest('Lead', {
            maxSize: 1,
            select: 'id',
            where: [{type: 'equals', attribute: 'status', value: 'New'}, {type: 'startsWith', attribute: 'description', value: 'AGENT REGISTRATION'}]
        }).then(function (r) {
            count = (r && +r.total) || 0;
            paint();
        }).catch(function (x) { if (x) { x.errorIsHandled = true; }}).then(function () { busy = false; });
    }

    var t = null;
    function watch() {
        var root = document.body || document.documentElement;
        if (!root) { return setTimeout(watch, 200); }
        new MutationObserver(function () {
            clearTimeout(t);
            t = setTimeout(function () {
                if (links().length && !document.querySelector('.hk-badge')) { paint(); refresh(); }
            }, 300);
        }).observe(root, {childList: true, subtree: true});
    }
    watch();

    setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { refresh(); } });
    window.addEventListener('hashchange', function () { setTimeout(refresh, 800); });
    setTimeout(refresh, 2500);
}());




/* HKB32 - Package Bookings: red NEW number under Manage Packages, AGENT / DC tag on every booking, filter chips, and "seen" when opened */
(function () {
    'use strict';
    /* HKB42 - agents (portal users) never run this block: no queries, no popup */
    var __ok = null, __ld = false;
    function allowed() {
        if (__ok !== null) { return __ok; }
        if (!__ld && window.Espo && Espo.Ajax) {
            __ld = true;
            Espo.Ajax.getRequest('App/user').then(function (r) { var u = r && r.user; __ok = !(u && u.type === 'portal'); }, function (x) { if (x) { x.errorIsHandled = true; } __ok = false; });
        }
        return false;
    }
    var count = 0, busy = false, rows = null, rowsAt = 0, loading = false, seen = {}, mode = 'all', wo = null, woAt = 0, woLoading = false, wid = null, widAt = 0, widLoading = false;

    function css() {
        if (document.getElementById('hk-bn-css')) { return; }
        var s = document.createElement('style');
        s.id = 'hk-bn-css';
        s.textContent = '.hk-bn{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;margin-left:6px;border-radius:9px;background:#e11d2e;color:#fff;font:700 11px/18px "Segoe UI",Inter,system-ui,Arial,sans-serif;box-shadow:0 0 0 2px rgba(255,255,255,.25);vertical-align:middle}.hk-bn[hidden]{display:none}.hk-bn-g{position:absolute!important;right:30px;top:50%;margin:-9px 0 0 0!important}' +
            '.hk-src{display:inline-block;border-radius:99px;padding:1px 9px;margin-right:6px;font:800 10px/16px "Segoe UI",Arial,sans-serif;letter-spacing:.05em;vertical-align:middle}.hk-src.ag{background:#0a2c55;color:#f3d98b}.hk-src.dc{background:#fff0c9;color:#7a5a12;border:1px solid #d9b25f}' +
            '.hk-newtag{display:inline-block;background:#e11d2e;color:#fff;border-radius:99px;padding:1px 8px;margin-left:6px;font:800 10px/16px "Segoe UI",Arial,sans-serif;vertical-align:middle}tr.hk-newrow>td{background:#fdecea!important}tr.hk-newrow>td:first-child{box-shadow:inset 4px 0 0 #e11d2e}' +
            '#hk-wo{background:#fff;border:1px solid #d9b25f;border-radius:10px;margin:0 0 12px;overflow:hidden}#hk-wo .h{background:#0a2c55;color:#f3d98b;padding:7px 12px;font:800 11px/1 "Segoe UI",Arial,sans-serif;letter-spacing:.06em}#hk-wo table{width:100%;border-collapse:collapse;font-size:13px}#hk-wo td{padding:7px 12px;border-bottom:1px solid #eee}#hk-wo th{background:#0a2c55;color:#f3d98b;text-align:left;padding:8px 12px;font:800 12px/1 Arial,sans-serif;letter-spacing:.04em;border-top:1px solid #1d4478}#hk-wo tr.n td{background:#fdecea}#hk-wo tr.n td:first-child{box-shadow:inset 4px 0 0 #e11d2e}#hk-wo a{font-weight:700;color:#0a2c55}#hk-leadnote{background:#fff8e8;border:1px solid #efe3c3;border-radius:8px;padding:7px 12px;margin:0 0 10px;color:#7a5a12;font-size:12px;font-weight:600}#hk-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}#hk-chips button{border:1px solid #d9b25f;background:#fff;color:#0a2c55;border-radius:99px;padding:5px 14px;font-weight:700;font-size:12px;cursor:pointer}#hk-chips button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);border-color:#d2a948}';
        document.head.appendChild(s);
    }

    function tagOf(n) {
        n = String(n || '').toUpperCase();
        if (/^WEBSITE\b/.test(n)) { return ['DC · WEBSITE', 'dc', 'dc']; }
        if (n === 'DIRECT CUSTOMERS') { return ['DC', 'dc', 'dc']; }
        return ['AGENT', 'ag', 'agent'];
    }

    function navLinks() { return document.querySelectorAll('#navbar a[href="#CPackageBooking"], .navbar a[href="#CPackageBooking"], .popover a[href="#CPackageBooking"], .dropdown-menu a[href="#CPackageBooking"]'); } /* HKBDG257 */
    var lastGo = 0, navReady = function () { return navLinks().length || document.querySelector('#navbar, .navbar'); };

    function paint() {
        css();
        navLinks().forEach(function (a) {
            var b = a.querySelector('.hk-bn');
            if (!b) { b = document.createElement('span'); b.className = 'hk-bn'; b.title = 'New package bookings nobody has opened yet'; a.appendChild(b); }
            b.textContent = count > 99 ? '99+' : String(count);
            b.hidden = count < 1;
        });
        var hdr = null;
        document.querySelectorAll('#navbar button, #navbar a, .navbar button, .navbar a').forEach(function (el) {
            if (!hdr && el.getAttribute('href') !== '#CPackageBooking' && /^\s*(Manage|Umrah) Packages\s*$/i.test(el.textContent.replace(/\d+\s*$/, ''))) { hdr = el; }
        });
        document.querySelectorAll('.hk-bn-g').forEach(function (x) { if (!hdr || !hdr.contains(x)) { x.remove(); } });
        if (hdr) {
            var g = hdr.querySelector('.hk-bn-g');
            if (!g) {
                g = document.createElement('span'); g.className = 'hk-bn hk-bn-g'; g.title = 'New package bookings nobody has opened yet';
                if (getComputedStyle(hdr).position === 'static') { hdr.style.position = 'relative'; }
                hdr.appendChild(g);
            }
            g.textContent = count > 99 ? '99+' : String(count);
            g.hidden = count < 1;
        }
    }

    function refresh() {
        if (busy || document.hidden || !window.Espo || !Espo.Ajax || !navReady() || !allowed() || Date.now() - lastGo < 4000) { return; }
        lastGo = Date.now(); busy = true;
        var a = Espo.Ajax.getRequest('CPackageBooking', {maxSize: 1, select: 'id', where: [{type: 'isNull', attribute: 'seenAt'}]}).then(function (r) { return (r && +r.total) || 0; }, function (x) { if (x) { x.errorIsHandled = true; } return 0; });
        var b = Espo.Ajax.getRequest('Lead', {maxSize: 1, select: 'id', where: [{type: 'isNull', attribute: 'seenAt'}, {type: 'startsWith', attribute: 'description', value: 'WEBSITE '}]}).then(function (r) { return (r && +r.total) || 0; }, function (x) { if (x) { x.errorIsHandled = true; } return 0; });
        Promise.all([a, b]).then(function (v) { count = v[0] + v[1]; paint(); }).then(function () { busy = false; });
    }

    function chips() {
        var host = document.querySelector('.list-container');
        if (!host || document.getElementById('hk-chips')) { return; }
        var d = document.createElement('div');
        d.id = 'hk-chips';
        [['all', 'ALL'], ['agent', 'FROM AGENTS'], ['dc', 'FROM DC (WEBSITE)'], ['new', 'NEW ONLY']].forEach(function (c) {
            var b = document.createElement('button');
            b.type = 'button'; b.textContent = c[1]; b.setAttribute('data-m', c[0]);
            if (c[0] === mode) { b.className = 'on'; }
            b.addEventListener('click', function () {
                mode = c[0];
                d.querySelectorAll('button').forEach(function (x) { x.className = x.getAttribute('data-m') === mode ? 'on' : ''; });
                apply();
            });
            d.appendChild(b);
        });
        host.parentNode.insertBefore(d, host);
    }

    function money(v) { return 'PKR ' + Math.round(+v || 0).toLocaleString('en-US'); }
    function esc(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }

    /* website orders (kept as Leads until the seats are held): shown here, tagged DC */
    function woPanel() {
        var host = document.querySelector('.list-container');
        if (!host) { return; }
        var p = document.getElementById('hk-wo');
        if (!wo || !wo.length) { if (p) { p.remove(); } return; }
        var sig = wo.map(function (x) { return x.id + (x.seenAt ? 's' : 'n'); }).join(',') + '|' + mode;
        if (p && p.getAttribute('data-sig') === sig) { return; }
        if (!p) { p = document.createElement('div'); p.id = 'hk-wo'; host.parentNode.insertBefore(p, document.getElementById('hk-chips') ? document.getElementById('hk-chips').nextSibling : host); }
        p.setAttribute('data-sig', sig);
        var list = wo.filter(function (x) { return mode === 'all' || mode === 'dc' || (mode === 'new' && !x.seenAt); });
        p.style.display = (mode === 'agent' || !list.length) ? 'none' : '';
        p.innerHTML = '<div class="h">WEBSITE ORDERS &middot; DIRECT CUSTOMERS &middot; SEATS NOT HELD YET</div><table style="table-layout:fixed"><colgroup><col style="width:17%"><col style="width:24%"><col style="width:25%"><col style="width:14%"><col style="width:12%"><col style="width:8%"></colgroup><thead><tr><th>FROM</th><th>CUSTOMER</th><th>PACKAGE</th><th>AMOUNT</th><th>DATE</th><th></th></tr></thead><tbody>' + list.map(function (x) {
            var pk = x.cMktPackage || '';
            return '<tr class="' + (x.seenAt ? '' : 'n') + '"><td><span class="hk-src dc">DC · WEBSITE</span>' + (x.seenAt ? '' : '<span class="hk-newtag">NEW</span>') + '</td><td><b>' + esc(x.name) + '</b><br><small>' + esc(x.phoneNumber || x.cMktPhone || '') + '</small></td><td>' + esc(pk) + '</td><td>' + (x.cMktValue ? money(x.cMktValue) : '') + '</td><td>' + esc((x.createdAt || '').slice(0, 10)) + '</td><td><a href="#Lead/view/' + esc(x.id) + '">OPEN</a></td></tr>';
        }).join('') + '</tbody></table>';
    }

    /* the Leads list ("Agent Applications") keeps only real sign-ups: website orders are hidden there */
    function leadList() {
        if (!/^#Lead(\/list.*)?$/.test(location.hash)) { return; }
        var trs = document.querySelectorAll('tr.list-row[data-id]');
        if (!trs.length) { return; }
        css();
        if ((!wid || Date.now() - widAt > 15000) && !widLoading) {
            widLoading = true;
            Espo.Ajax.getRequest('Lead', {maxSize: 200, select: 'id', where: [{type: 'or', value: [{type: 'startsWith', attribute: 'description', value: 'WEBSITE '}, {type: 'startsWith', attribute: 'description', value: 'UNFINISHED WEBSITE'}]}]}).then(function (r) {
                wid = {}; (r.list || []).forEach(function (x) { wid[x.id] = 1; }); widAt = Date.now(); widLoading = false;
            }).catch(function (x) { if (x) { x.errorIsHandled = true; } widLoading = false; widAt = Date.now(); });
        }
        var hidden = 0;
        trs.forEach(function (tr) { if (wid && wid[tr.getAttribute('data-id')]) { tr.style.display = 'none'; hidden++; } });
        var host = document.querySelector('.list-container');
        if (host && hidden && !document.getElementById('hk-leadnote')) {
            var n = document.createElement('div'); n.id = 'hk-leadnote';
            n.textContent = 'Website orders are not listed here. They are under Manage Packages → Package Bookings, tagged DC · WEBSITE.';
            host.parentNode.insertBefore(n, host);
        }
    }

    function apply() {
        document.querySelectorAll('tr.list-row[data-id]').forEach(function (tr) {
            var s = tr.getAttribute('data-hk-src'), n = tr.classList.contains('hk-newrow');
            var show = mode === 'all' || (mode === 'agent' && s === 'agent') || (mode === 'dc' && s === 'dc') || (mode === 'new' && n);
            tr.style.display = show ? '' : 'none';
        });
        var pp = document.getElementById('hk-wo'); if (pp) { pp.removeAttribute('data-sig'); woPanel(); }
    }

    function paintRows() {
        document.querySelectorAll('tr.list-row[data-id]').forEach(function (tr) {
            var x = rows && rows[tr.getAttribute('data-id')];
            if (!x) { return; }
            var sig = (x.seenAt ? 's' : 'n') + '|' + (x.agentName || '');
            if (tr.getAttribute('data-hkb') === sig) { return; }
            tr.setAttribute('data-hkb', sig);
            var cell = tr.querySelector('td.cell[data-name="name"]') || tr.querySelector('td.cell');
            if (!cell) { return; }
            cell.querySelectorAll('.hk-src,.hk-newtag').forEach(function (e) { e.remove(); });
            var t = tagOf(x.agentName);
            cell.insertAdjacentHTML('afterbegin', '<span class="hk-src ' + t[1] + '">' + t[0] + '</span>');
            if (!x.seenAt) { cell.insertAdjacentHTML('beforeend', '<span class="hk-newtag">NEW</span>'); }
            tr.classList.toggle('hk-newrow', !x.seenAt);
            tr.setAttribute('data-hk-src', t[2]);
        });
        apply();
    }

    function deco() {
        if (!window.Espo || !Espo.Ajax || !allowed()) { return; }
        leadList();
        var ml = location.hash.match(/^#Lead\/view\/([^\/?]+)/);
        if (ml && !seen['L' + ml[1]]) {
            seen['L' + ml[1]] = 1;
            Espo.Ajax.postRequest('HkSeen/Lead/' + ml[1]).then(function () { wo = null; woAt = 0; refresh(); }).catch(function (x) { if (x) { x.errorIsHandled = true; } });
        }
        var m = location.hash.match(/^#CPackageBooking\/view\/([^\/?]+)/);
        if (m && !seen[m[1]]) {
            seen[m[1]] = 1;
            Espo.Ajax.postRequest('HkSeen/' + m[1]).then(function () { if (rows && rows[m[1]]) { rows[m[1]].seenAt = 'now'; } refresh(); }).catch(function (x) { if (x) { x.errorIsHandled = true; } });
        }
        if (!/^#CPackageBooking(\/list.*)?$/.test(location.hash)) { return; }
        if (!document.querySelector('tr.list-row[data-id]')) { return; }
        css(); chips();
        if ((!rows || Date.now() - rowsAt > 15000) && !loading) {
            loading = true;
            Espo.Ajax.getRequest('CPackageBooking', {maxSize: 200, orderBy: 'createdAt', order: 'desc', select: 'agentName,seenAt'}).then(function (r) {
                rows = {}; (r.list || []).forEach(function (x) { rows[x.id] = x; }); rowsAt = Date.now(); loading = false; paintRows();
            }).catch(function (x) { if (x) { x.errorIsHandled = true; } loading = false; rowsAt = Date.now(); });
        }
        if ((!wo || Date.now() - woAt > 15000) && !woLoading) {
            woLoading = true;
            Espo.Ajax.getRequest('Lead', {maxSize: 30, orderBy: 'createdAt', order: 'desc', select: 'name,phoneNumber,cMktPhone,cMktPackage,cMktValue,seenAt,createdAt', where: [{type: 'startsWith', attribute: 'description', value: 'WEBSITE '}]}).then(function (r) {
                wo = r.list || []; woAt = Date.now(); woLoading = false; woPanel();
            }).catch(function (x) { if (x) { x.errorIsHandled = true; } woLoading = false; woAt = Date.now(); });
        }
        paintRows(); woPanel();
    }

    setInterval(deco, 700);
    setInterval(refresh, 60000);
    window.addEventListener('hashchange', function () { setTimeout(refresh, 800); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { refresh(); } });
    setTimeout(refresh, 3000);
    new MutationObserver(function () { if (navReady() && !document.querySelector('.hk-bn')) { paint(); refresh(); } }).observe(document.documentElement, {childList: true, subtree: true});
    /* HKGR307: the TBA Groups menu item is now called Group Reservation */
    /* HKTBA272: a "TBA Groups" menu item just before Package Bookings, for everybody who has Package Bookings (works for every kind of menu) */
    function addTba() {
        if (document.hidden || true) { return; } /* HKGR314: no separate Group Reservation menu item: group reservations are inside Reservation and Booking */
        var on = /^#CPackageBooking\/(tba|tbaPick)\b/.test(location.hash);
        document.querySelectorAll('#navbar a[href="#CPackageBooking"], .navbar a[href="#CPackageBooking"], .popover a[href="#CPackageBooking"], .dropdown-menu a[href="#CPackageBooking"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (!li || !li.parentElement) { return; }
            var pv = li.previousElementSibling;
            if (!pv || !pv.classList.contains('hk-tba-li')) {
                var n = li.cloneNode(true); n.classList.add('hk-tba-li'); n.removeAttribute('data-name'); n.classList.remove('active');
                n.querySelectorAll('.hk-bn').forEach(function (b) { b.remove(); });
                n.querySelectorAll('[data-name]').forEach(function (x) { x.removeAttribute('data-name'); });
                var w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT, null, false), t, hit = 0;
                while ((t = w.nextNode())) { if (/Package Bookings/i.test(t.nodeValue)) { t.nodeValue = t.nodeValue.replace(/Package Bookings/i, 'Group Reservation'); hit++; } }
                n.querySelectorAll('[title]').forEach(function (x) { x.setAttribute('title', 'Group Reservation'); });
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
        if (!document.getElementById('hk-rb-nav-css')) { var st = document.createElement('style'); st.id = 'hk-rb-nav-css'; st.textContent = '/*HKRB312*/html body[data-navbar="side"] #navbar ul.tabs > li.hk-rb-li.hk-rb-sub.tab{margin:0!important;height:30px!important}html body[data-navbar="side"] #navbar ul.tabs > li.hk-rb-li.hk-rb-sub.tab > a{height:30px!important;margin:0 6px 0 26px!important;padding:0 12px!important;background:none!important;box-shadow:none!important;border-radius:0 8px 8px 0!important;font-size:12.5px!important;font-weight:500!important;color:#b8c7e6!important;border:0!important;border-left:2px solid rgba(243,217,139,.3)!important;line-height:30px!important}html body[data-navbar="side"] #navbar ul.tabs > li.hk-rb-li.hk-rb-sub.tab .short-label{display:none!important}html body[data-navbar="side"] #navbar ul.tabs > li.hk-rb-li.hk-rb-sub.tab:hover > a{color:#fff!important;background:rgba(255,255,255,.06)!important}html body[data-navbar="side"] #navbar ul.tabs > li.hk-rb-li.hk-rb-sub.tab.active > a{color:#f3d98b!important;font-weight:700!important;background:rgba(243,217,139,.12)!important;border-left:3px solid #f3d98b!important}body.minimized:not(.side-menu-opened) #navbar li.hk-rb-sub{display:none!important}'; document.head.appendChild(st); }
        var m = location.hash.match(/^#CPackageBooking\/(res|bk)\b/), cur = m ? m[1] : '', sm = location.hash.match(/st=([a-z]+)/), cst = sm ? sm[1] : '';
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
                if (cur !== d.k) { (window.HKRBCOL = window.HKRBCOL || {})[d.k] = false; } /* HKNV326 */
                par.querySelectorAll('.hk-rb-sub-' + d.k).forEach(function (sub) { sub.style.display = cur === d.k && !(window.HKRBCOL || {})[d.k] ? '' : 'none'; sub.classList.toggle('active', cur === d.k && sub.getAttribute('data-hkst') === (cst || d.def)); });
            });
            if (cur) { li.classList.remove('active'); }
        });
    }
    /* HKNV326: a click on the open Reservations / Bookings closes its drop-down, another click opens it again */
    document.addEventListener('click', function (ev) {
        var a = ev.target.closest && ev.target.closest('#navbar li.hk-rb-main > a'); if (!a) { return; }
        var k = a.parentElement.classList.contains('hk-rb-main-res') ? 'res' : 'bk', m = location.hash.match(/^#CPackageBooking\/(res|bk)\b/);
        if (!m || m[1] !== k) { (window.HKRBCOL = window.HKRBCOL || {})[k] = false; return; }
        ev.preventDefault(); ev.stopPropagation();
        window.HKRBCOL = window.HKRBCOL || {}; window.HKRBCOL[k] = !window.HKRBCOL[k];
        document.querySelectorAll('#navbar li.hk-rb-sub-' + k).forEach(function (sub) { sub.style.display = window.HKRBCOL[k] ? 'none' : ''; });
    }, true);
    setInterval(addRB, 1200);
    window.addEventListener('hashchange', function () { setTimeout(addRB, 200); });
    /* HKPB304: agents (portal) no longer see the old "Package Bookings" menu item: their UR / UB lists are now under Reservation and Booking.
       The item is only hidden (clones such as TBA Groups, Reservation, Booking are untouched), the page itself still opens from links. */
    function hidePB() {
        if (!/\/portal(\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-pb-off-css')) { var st = document.createElement('style'); st.id = 'hk-pb-off-css'; st.textContent = '.hk-pb-off:not(.hk-tba-li):not(.hk-rb-li){display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar a[href="#CPackageBooking"], .navbar a[href="#CPackageBooking"], .popover a[href="#CPackageBooking"], .dropdown-menu a[href="#CPackageBooking"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (li && !li.classList.contains('hk-tba-li') && !li.classList.contains('hk-rb-li')) { li.classList.add('hk-pb-off'); }
        });
    }
    setInterval(hidePB, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hidePB, 100); });
    /* HKGB308: agents (portal) do not use the old "Group Bookings" list, so its menu item is hidden for them. Office and admin keep it. */
    function hideGB() {
        if (!/\/portal(\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-gb-off-css')) { var st = document.createElement('style'); st.id = 'hk-gb-off-css'; st.textContent = '.hk-gb-off{display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar a[href="#CGroupBooking"], .navbar a[href="#CGroupBooking"], .popover a[href="#CGroupBooking"], .dropdown-menu a[href="#CGroupBooking"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (li) { li.classList.add('hk-gb-off'); }
        });
    }
    setInterval(hideGB, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hideGB, 100); });
    /* HKPY310: agents (portal) do not use the Payments page (money received is recorded by the office; agents follow their money in Agent Ledger), so the menu item is hidden for them. Office and admin keep it. */
    function hidePY() {
        if (!/\/portal(\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-py-off-css')) { var st = document.createElement('style'); st.id = 'hk-py-off-css'; st.textContent = '.hk-py-off{display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar a[href="#CPayment"], .navbar a[href="#CPayment"], .popover a[href="#CPayment"], .dropdown-menu a[href="#CPayment"]').forEach(function (a) {
            var li = a.closest('li') || a.parentElement; if (li) { li.classList.add('hk-py-off'); }
        });
    }
    setInterval(hidePY, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hidePY, 100); });
    /* HKDB313: agents (portal) do not use the Dashboard page: their home is the Home / Live Umrah Packages screens, so the Dashboard menu item is hidden for them. Office and admin keep it. */
    function hideDB() {
        if (!/\/portal(\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-db-off-css')) { var st = document.createElement('style'); st.id = 'hk-db-off-css'; st.textContent = '.hk-db-off{display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar ul.tabs > li[data-name="Home"]').forEach(function (li) { li.classList.add('hk-db-off'); });
    }
    setInterval(hideDB, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hideDB, 100); });
    /* HKNV320: agents' menu is limited: Live Umrah Packages and Live Groups are not in the menu (the Home buttons open the same pages). To undo, run the p320 undo. */
    function hideLV() {
        if (!/\/portal(\/|$)/.test(location.pathname)) { return; }
        if (!document.getElementById('hk-lv-off-css')) { var st = document.createElement('style'); st.id = 'hk-lv-off-css'; st.textContent = '.hk-lv-off{display:none!important}'; document.head.appendChild(st); }
        document.querySelectorAll('#navbar ul.tabs > li > a').forEach(function (a) { var h = a.getAttribute('href') || ''; if (h === '#CPackage/live' || h === '#CAirGroup/live') { a.parentNode.classList.add('hk-lv-off'); } });
    }
    setInterval(hideLV, 1000);
    window.addEventListener('hashchange', function () { setTimeout(hideLV, 100); });
    /* HKNV325: agents: no Travel Vouchers in the menu; Reservations (UR), Bookings (UB), Account Ledger */
    function nvNames() {
        if (!/\/portal(\/|$)/.test(location.pathname)) { return; }
        document.querySelectorAll('#navbar ul.tabs > li[data-name="CHotelVoucher"]').forEach(function (li) { li.classList.add('hk-lv-off'); });
        var set = function (sel, from, to) { document.querySelectorAll(sel).forEach(function (sp) { if (sp.textContent.trim() === from) { sp.textContent = to; } }); };
        set('#navbar li.hk-rb-main-res .full-label', 'Reservation', 'Reservations - (UR)'); /* HKNV326 */
        set('#navbar li.hk-rb-main-bk .full-label', 'Booking', 'Bookings - (UB)');
        set('#navbar li[data-name="CAgentLedger"] .full-label', 'Agent Ledger', 'Account Ledger');
    }
    setInterval(nvNames, 1000);
    window.addEventListener('hashchange', function () { setTimeout(nvNames, 100); });
    /* HKNF362: on a refresh the agent menu is kept hidden until it has its final shape (Reservations - (UR), Bookings - (UB), no Home), so the old menu never flashes */
    if (/\/portal(\/|$)/.test(location.pathname)) {
        var nfDone = false, nfQ = 0, nfT = Date.now(), nfObs = null;
        var nfHide = document.createElement('style'); nfHide.id = 'hk-nf-css'; nfHide.textContent = 'html:not(.hk-nvok) #navbar ul.tabs{visibility:hidden}'; document.head.appendChild(nfHide);
        var nfReady = function () {
            var t = document.querySelector('#navbar ul.tabs'); if (!t || !t.querySelectorAll('li').length) { return false; }
            var r = t.querySelector('li.hk-rb-main-res .full-label'), b = t.querySelector('li.hk-rb-main-bk .full-label');
            if (r && b) { return /UR/.test(r.textContent) && /UB/.test(b.textContent) && (!!document.querySelector('#navbar li[data-hkhome]') || Date.now() - nfT > 2000); } /* HKHM363 */
            return !t.querySelector('a[href="#CPackageBooking"]') && t.querySelectorAll('li').length > 2 && Date.now() - nfT > 1500;
        };
        var nfGo = function () {
            if (nfDone) { return; }
            try { addRB(); hidePB(); hideGB(); hidePY(); hideDB(); hideLV(); nvNames(); } catch (e) {}
            if (nfReady() || Date.now() - nfT > 3500) { nfDone = true; document.documentElement.classList.add('hk-nvok'); if (nfObs) { nfObs.disconnect(); } }
        };
        nfObs = new MutationObserver(function () { if (nfDone || nfQ || !document.querySelector('#navbar ul.tabs')) { return; } nfQ = 1; requestAnimationFrame(function () { nfQ = 0; nfGo(); }); });
        nfObs.observe(document.documentElement, {childList: true, subtree: true});
        setTimeout(function () { nfGo(); document.documentElement.classList.add('hk-nvok'); }, 3600);
    }
}());

/* HKNV326 */

// HKNF362

// HKHM363

/* HKRH364: refreshing the page (F5 / reload button) in the agent portal always opens Home. Pages opened from a link or a new tab keep their address. */
(function () {
    try {
        if (!/\/portal(\/|$)/.test(location.pathname) || location.search.indexOf('entryPoint') >= 0) { return; }
        var n = performance.getEntriesByType('navigation')[0];
        if (n && n.type === 'reload' && location.hash && location.hash !== '#Welcome') { history.replaceState(null, '', location.pathname + location.search + '#Welcome'); }
    } catch (e) {}
}());
// HKRH364
