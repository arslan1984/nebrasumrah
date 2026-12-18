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
        }).catch(function () {}).then(function () { busy = false; });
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

/* HKB30 - Package Bookings: red NEW number under Manage Packages, AGENT / DC tag on every booking, filter chips, and "seen" when opened */
(function () {
    'use strict';
    var count = 0, busy = false, rows = null, rowsAt = 0, loading = false, seen = {}, mode = 'all';

    function css() {
        if (document.getElementById('hk-bn-css')) { return; }
        var s = document.createElement('style');
        s.id = 'hk-bn-css';
        s.textContent = '.hk-bn{display:inline-flex;align-items:center;justify-content:center;min-width:18px;height:18px;padding:0 5px;margin-left:6px;border-radius:9px;background:#e11d2e;color:#fff;font:700 11px/18px "Segoe UI",Inter,system-ui,Arial,sans-serif;box-shadow:0 0 0 2px rgba(255,255,255,.25);vertical-align:middle}.hk-bn[hidden]{display:none}.hk-bn-g{position:absolute!important;right:30px;top:50%;margin:-9px 0 0 0!important}' +
            '.hk-src{display:inline-block;border-radius:99px;padding:1px 9px;margin-right:6px;font:800 10px/16px "Segoe UI",Arial,sans-serif;letter-spacing:.05em;vertical-align:middle}.hk-src.ag{background:#0a2c55;color:#f3d98b}.hk-src.dc{background:#fff0c9;color:#7a5a12;border:1px solid #d9b25f}' +
            '.hk-newtag{display:inline-block;background:#e11d2e;color:#fff;border-radius:99px;padding:1px 8px;margin-left:6px;font:800 10px/16px "Segoe UI",Arial,sans-serif;vertical-align:middle}tr.hk-newrow>td{background:#fdecea!important}tr.hk-newrow>td:first-child{box-shadow:inset 4px 0 0 #e11d2e}' +
            '#hk-chips{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px}#hk-chips button{border:1px solid #d9b25f;background:#fff;color:#0a2c55;border-radius:99px;padding:5px 14px;font-weight:700;font-size:12px;cursor:pointer}#hk-chips button.on{background:linear-gradient(135deg,#f6e0a0,#d2a948);border-color:#d2a948}';
        document.head.appendChild(s);
    }

    function tagOf(n) {
        n = String(n || '').toUpperCase();
        if (/^WEBSITE\b/.test(n)) { return ['DC · WEBSITE', 'dc', 'dc']; }
        if (n === 'DIRECT CUSTOMERS') { return ['DC', 'dc', 'dc']; }
        return ['AGENT', 'ag', 'agent'];
    }

    function navLinks() { return document.querySelectorAll('#navbar a[href="#CPackageBooking"], .navbar a[href="#CPackageBooking"]'); }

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
            if (!hdr && el.getAttribute('href') !== '#CPackageBooking' && /^\s*Manage Packages\s*$/i.test(el.textContent.replace(/\d+\s*$/, ''))) { hdr = el; }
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
        if (busy || document.hidden || !window.Espo || !Espo.Ajax || !navLinks().length) { return; }
        busy = true;
        Espo.Ajax.getRequest('CPackageBooking', {maxSize: 1, select: 'id', where: [{type: 'isNull', attribute: 'seenAt'}]}).then(function (r) {
            count = (r && +r.total) || 0; paint();
        }).catch(function () {}).then(function () { busy = false; });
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

    function apply() {
        document.querySelectorAll('tr.list-row[data-id]').forEach(function (tr) {
            var s = tr.getAttribute('data-hk-src'), n = tr.classList.contains('hk-newrow');
            var show = mode === 'all' || (mode === 'agent' && s === 'agent') || (mode === 'dc' && s === 'dc') || (mode === 'new' && n);
            tr.style.display = show ? '' : 'none';
        });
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
        if (!window.Espo || !Espo.Ajax) { return; }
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
            }).catch(function () { loading = false; rowsAt = Date.now(); });
        }
        paintRows();
    }

    setInterval(deco, 700);
    setInterval(refresh, 60000);
    window.addEventListener('hashchange', function () { setTimeout(refresh, 800); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { refresh(); } });
    setTimeout(refresh, 3000);
    new MutationObserver(function () { if (navLinks().length && !document.querySelector('.hk-bn')) { paint(); refresh(); } }).observe(document.documentElement, {childList: true, subtree: true});
}());
