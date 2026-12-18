/* HKAH1 - Agents, Sub Agents and Sub Admins: first page after login = the two big cards (#Welcome); "Home" in the menu is renamed "Dashboard" and opens the dashboard. */
(function () {
    'use strict';
    var ST = 0, ON = false; // ST: 0 unknown, 2 loading, 1 yes, -1 no

    function canRead(acl, scope) {
        var t = acl && acl.table && acl.table[scope];
        if (!t) { return false; }
        if (t === true) { return true; }
        if (typeof t === 'object') { return !!t.read && t.read !== 'no'; }
        return false;
    }

    function load() {
        if (ST !== 0 || !window.Espo || !Espo.Ajax) { return; }
        ST = 2;
        Espo.Ajax.getRequest('App/user').then(function (r) {
            var u = r && r.user || {};
            if (u.type === 'admin') { ST = -1; return; }
            if (!canRead(r.acl, 'CAirGroup') && !canRead(r.acl, 'CPackage')) { ST = -1; return; }
            ST = 1; check();
        }, function (x) { ST = -1; if (x) { x.errorIsHandled = true; } });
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
        var s = sig(), seen = '';
        try { seen = sessionStorage.getItem('hkWelcome') || ''; } catch (e) {}
        if (seen === s) { return; }
        try { sessionStorage.setItem('hkWelcome', s); } catch (e) {}
        window.location.hash = '#Welcome';
    }

    function tidy() {
        if (ST !== 1) { return; }
        var onDash = onHome();
        document.querySelectorAll('.navbar a[data-name="Home"], .navbar a[href="#Home"], .navbar a[href="#"], #navbar a[data-name="Home"], #navbar a[href="#Home"], #navbar a[href="#"]').forEach(function (a) {
            if (!/^\s*(home|dashboard)\s*$/i.test(a.textContent)) { return; }
            var lab = a.querySelector('.nav-link-text, .item-text, span:not(.fas):not(.far)') || a;
            if (lab.children.length === 0 && /^\s*home\s*$/i.test(lab.textContent)) { lab.textContent = 'Dashboard'; }
            var li = a.closest('li') || a;
            li.classList.toggle('active', onDash);
            a.classList.toggle('active', onDash);
        });
    }

    setInterval(function () { if (ST === 0) { load(); } else { tidy(); } }, 400);
    window.addEventListener('hashchange', function () { setTimeout(check, 60); });
    setTimeout(function () { load(); }, 1500);
}());
