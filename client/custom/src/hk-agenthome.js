/* HKAH1 - Agents, Sub Agents and Sub Admins: first page after login = the two big cards (#Welcome); "Home" in the menu is renamed "Dashboard" and opens the dashboard. */
(function () {
    'use strict';
    try { sessionStorage.removeItem('hkWelcome'); } catch (e) {} /* HKAH290: every time the portal is opened the cards page is shown first, not only once per login */
    var UT = '', ST = 0, tries = 0, NM = '', NMS = 0; // UT: who is signed in (HKAH55); ST: 0 unknown, 2 loading, 1 yes, -1 no

    function canRead(acl, scope) {
        var t = acl && acl.table && acl.table[scope];
        if (!t) { return false; }
        if (t === true) { return true; }
        if (typeof t === 'object') { return !!t.read && t.read !== 'no'; }
        return false;
    }

    function load() {
        if (ST !== 0 || !window.Espo || !Espo.Ajax) { return; }
        try { if (!localStorage.getItem('espo-user-auth')) { return; } } catch (e) { return; } /* not signed in yet (HKAH43: no wait for the menu) */
        ST = 2;
        Espo.Ajax.getRequest('App/user').then(function (r) {
            var u = r && r.user || {};
            UT = u.type || ''; /* HKAH55 */
            if (UT === 'portal') { /* HKAH130: the signed-in agent's name, shown top right on every page */
                NM = String(u.name || '').toUpperCase(); NMS = 1;
                Espo.Ajax.getRequest('CTravelAgent', {maxSize: 20, select: 'name,accountId'}).then(function (q) {
                    var l = (q && q.list) || [], m = l.filter(function (a) { return u.accountId && a.accountId === u.accountId; })[0] || (l.length === 1 ? l[0] : null);
                    if (m && m.name) { NM = String(m.name).toUpperCase(); }
                }, function (x) { if (x) { x.errorIsHandled = true; } });
            } else { NM = ''; }
            if (u.type === 'admin') { ST = -1; return; }
            if (!canRead(r.acl, 'CAirGroup') && !canRead(r.acl, 'CPackage')) { ST = -1; return; }
            ST = 1; check();
        }, function (x) { ST = 0; if (x) { x.errorIsHandled = true; } });
    }

    function onHome() {
        var h = window.location.hash || '';
        return h === '' || h === '#' || h === '#Home';
    }

    /* one landing per login: remember which login already saw the cards page */
    function sig() {
        var a = '';
        try { a = String(localStorage.getItem('espo-user-auth') || ''); } catch (e) {}
        var n = 0, i;
        for (i = 0; i < a.length; i++) { n = (n * 31 + a.charCodeAt(i)) >>> 0; }
        return 's' + n;
    }

    function check() {
        if (ST !== 1 || !onHome()) { return; }
        if (!document.querySelector('.navbar .nav-link, #navbar .nav-link')) { return; } /* HKAH44: the page router is not ready until the menu is drawn */
        var s = sig(), seen = '';
        try { seen = sessionStorage.getItem('hkWelcome') || ''; } catch (e) {}
        if (seen === s) { return; }
        if (++tries > 40) { return; }
        window.location.hash = '#Welcome'; /* the flag is set by the cards page itself once it has been shown */
    }

    setInterval(function () {
        if (UT === 'portal' && NM) { window.__hkAgNm = NM; try { localStorage.setItem('hkAgNm', sig() + '|' + NM); } catch (e) {} }
        else if (UT && UT !== 'portal') { window.__hkAgNm = ''; try { localStorage.removeItem('hkAgNm'); } catch (e) {} }
        else if (!window.__hkAgNm) { try { var c = String(localStorage.getItem('hkAgNm') || ''), k = c.indexOf('|'); if (k > 0 && c.slice(0, k) === sig()) { window.__hkAgNm = c.slice(k + 1); } } catch (e) {} } /* HKAH132: the name of the last visit shows at once while the page loads */
    }, 60);

    function tidy() {
        if (ST !== 1) { return; }
        var onDash = onHome();
        document.querySelectorAll('.navbar a[data-name="Home"], .navbar a[href="#Home"], .navbar a[href="#"], #navbar a[data-name="Home"], #navbar a[href="#Home"], #navbar a[href="#"]').forEach(function (a) {
            if (!/^\s*(home|dashboard)\s*$/i.test(a.textContent)) { return; }
            a.querySelectorAll('.full-label, .nav-link-text, .item-text').forEach(function (lab) {
                if (lab.children.length === 0 && /^\s*home\s*$/i.test(lab.textContent)) { lab.textContent = 'Dashboard'; }
            });
            var sl = a.querySelector('.short-label');
            if (sl && /^\s*home\s*$/i.test(sl.getAttribute('title') || '')) { sl.setAttribute('title', 'Dashboard'); }
            var li = a.closest('li') || a;
            li.classList.toggle('active', onDash);
            a.classList.toggle('active', onDash);
        });
    }

    /* HKAH290: a Home button at the top of the menu opens the cards page; the old Home item stays as Dashboard */
    function homeBtn() {
        if (ST !== 1) { return; }
        var on = (window.location.hash || '') === '#Welcome', dash = document.querySelector('.navbar li[data-name="Home"], #navbar li[data-name="Home"]');
        if (!dash || !dash.parentNode) { return; }
        var mine = document.querySelector('.navbar li[data-hkhome], #navbar li[data-hkhome]');
        if (!mine) {
            mine = dash.cloneNode(true); mine.setAttribute('data-hkhome', '1'); mine.setAttribute('data-name', 'hk-home'); mine.classList.remove('active');
            var a = mine.querySelector('a'), ic = mine.querySelector('.short-label .fas, .short-label span'), sl = mine.querySelector('.short-label'), fl = mine.querySelector('.full-label');
            if (a) { a.setAttribute('href', '#Welcome'); a.classList.remove('active'); }
            if (ic) { ic.className = 'fas fa-home'; }
            if (sl) { sl.setAttribute('title', 'Home'); }
            if (fl) { fl.textContent = 'Home'; }
            dash.parentNode.insertBefore(mine, dash);
        }
        mine.classList.remove('hk-db-off', 'hk-lv-off', 'hk-pb-off', 'hk-gb-off', 'hk-py-off'); /* HKHM363: a Home copy made after the Dashboard item was hidden stayed hidden */
        mine.classList.toggle('active', on);
        var aa = mine.querySelector('a'); if (aa) { aa.classList.toggle('active', on); }
    }

    /* no flash of the dashboard: while this login has not yet been shown the cards page, keep the main area hidden on Home */
    var pendStart = 0;
    (function () {
        var st = document.createElement('style');
        st.textContent = 'body.hk-wl-pend #main{visibility:hidden!important}';
        (document.head || document.documentElement).appendChild(st);
    }());
    function pending() {
        if (ST === -1 || !(onHome() || (window.location.hash || '') === '#Welcome')) { return false; } /* HKAH43: stay hidden until the cards are shown */
        var a = '', seen = '';
        try { a = localStorage.getItem('espo-user-auth') || ''; seen = sessionStorage.getItem('hkWelcome') || ''; } catch (e) {}
        if (!a || seen === sig()) { return false; }
        if (!pendStart) { pendStart = Date.now(); }
        return Date.now() - pendStart < 5000; /* never hide longer than 5 seconds */
    }
    function pend() {
        if (!document.body) { return; }
        var p = pending();
        document.body.classList.toggle('hk-wl-pend', p);
        if (!p && ST !== 1) { /* nothing to wait for */ }
    }
    setInterval(pend, 40);
    setInterval(function () { if (ST === 0) { load(); } }, 40); /* HKAH43: ask who is signed in at once */

    var lastSig = sig();
    setInterval(function () {
        var g = sig();
        if (g !== lastSig) { lastSig = g; ST = 0; tries = 0; pendStart = 0; } /* signed in (or out, or another user) without a page reload */
        if (ST === 0) { load(); } else { tidy(); homeBtn(); check(); }
    }, 400);
    /* HKAH47: the address bar is no longer rewritten in the page (it stopped the page router after a login); the server now sends a signed-in agent from /agent-login to /portal/ */
    /* HKAH49 - signed in on the /agent-login address: that page is the public website, whose menu links open the website and drop the session. Move to the real portal page once, with a full page load. */
    var movedP = false;
    setInterval(function () {
        if (movedP || !/\/agent-login\/?$/.test(window.location.pathname)) { return; }
        if (UT !== 'portal') { return; } /* HKAH55: only a signed-in AGENT goes to the portal page; admin and sub admin must never be sent there (their login is not valid in the portal and the page logs them out) */
        if (!document.querySelector('.navbar .nav-link, #navbar .nav-link')) { return; }
        try { if (!localStorage.getItem('espo-user-auth')) { return; } } catch (e) { return; }
        movedP = true;
        window.location.replace('/portal/' + (window.location.hash || ''));
    }, 150);
    window.addEventListener('hashchange', function () { setTimeout(check, 60); });
}());
/* HKAH90 - no sideways scroll bar on the landing cards, dashboard and packages pages */
(function () {
    function fix() { try { var h = window.location.hash || ''; document.documentElement.style.overflowX = /^(#?|#Home|#Welcome|#Dashboard|#CPackage\/live)$/.test(h) ? 'hidden' : ''; } catch (e) {} }
    window.addEventListener('hashchange', fix); fix();
})();

/* HKAH130 - the agent's name at the top right of every page of an agent login */
(function () {
    var st = document.createElement('style');
    st.textContent = '#hk-agname{position:fixed;top:6px;right:90px;z-index:1040;display:none;align-items:center;gap:8px;max-width:34vw;height:30px;padding:0 12px;border-radius:15px;background:#e3cfa0;border:1.5px solid #c9a646;color:#0b2a5b;font:800 13px/1 inherit;letter-spacing:.4px;box-shadow:0 2px 6px rgba(0,0,0,.25);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#hk-agname i{color:#0b2a5b}@media(max-width:700px){#hk-agname{padding:0 8px;font-size:11px;max-width:40vw}}';
    (document.head || document.documentElement).appendChild(st);
    window.__hkAgentName = function () { return window.__hkAgNm || ''; };
    setInterval(function () {
        var el = document.getElementById('hk-agname'), nm = '';
        try { nm = (localStorage.getItem('espo-user-auth') && window.__hkAgNm) || ''; } catch (e) {}
        if (!nm || !document.querySelector('.navbar .nav-link, #navbar .nav-link, .navbar .fa-bell')) { if (el) { el.style.display = 'none'; } return; } /* only once the menu bar is drawn */
        if (!el) { if (!document.body) { return; } el = document.createElement('div'); el.id = 'hk-agname'; document.body.appendChild(el); }
        if (el.getAttribute('data-n') !== nm) { el.setAttribute('data-n', nm); el.innerHTML = '<i class="fas fa-user-tie"></i><span></span>'; el.lastChild.textContent = nm; }
        el.style.display = 'flex';
        var bell = document.querySelector('.navbar .fa-bell, #navbar .fa-bell, .navbar .notifications-badge-container, .navbar .navbar-right .nav-link');
        if (bell) { var r = bell.getBoundingClientRect(); if (r.width) { el.style.right = Math.max(8, Math.round(window.innerWidth - r.left + 16)) + 'px'; el.style.top = Math.max(2, Math.round(r.top + r.height / 2 - 15)) + 'px'; } } /* HKAH131: sits to the left of the bell and the menu, never over the logout menu */
    }, 300);
}());

/* HKAH290 */

// HKHM363
