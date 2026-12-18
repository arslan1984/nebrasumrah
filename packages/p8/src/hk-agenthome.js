/* HKAH1 - Agent-style home: Sub Admin / Agent / Sub Agent see two big cards (Flight Group Tickets, Umrah Group Packages) above the dashboard. */
(function () {
    'use strict';
    /* the agent portal home draws these cards itself (Agent Home dashlet) */
    if (/\/portal(\/|$)/.test(window.location.pathname || '')) { return; }
    var ST = 0, user = null; // 0 unknown, 1 show, -1 hide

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
            var fl = canRead(r.acl, 'CAirGroup'), pk = canRead(r.acl, 'CPackage');
            if (!fl && !pk) { ST = -1; return; }
            user = { fl: fl, pk: pk }; ST = 1; draw();
        }, function (x) { ST = -1; if (x) { x.errorIsHandled = true; } });
    }

    function onHome() {
        var h = window.location.hash || '';
        return h === '' || h === '#' || h === '#Home';
    }

    function base() {
        var s = document.querySelector('script[src*="hk-agenthome"]');
        var m = s && s.src.match(/^(.*?)client\/custom\/src\//);
        return m ? m[1] : (document.baseURI.replace(/[#?].*$/, '').replace(/[^\/]*$/, ''));
    }

    function css() {
        if (document.getElementById('hk-ah-css')) { return; }
        var st = document.createElement('style'); st.id = 'hk-ah-css';
        st.textContent = '#hk-ah{display:flex;flex-wrap:wrap;gap:24px;margin:6px 0 24px}'
            + '#hk-ah .hk-ah-c{flex:0 1 340px;min-width:260px;border-radius:18px;padding:18px 16px 16px;text-align:center;cursor:pointer;box-shadow:0 10px 28px rgba(11,37,87,.25);transition:transform .15s,box-shadow .15s;color:#fff;text-transform:uppercase}'
            + '#hk-ah .hk-ah-c:hover{transform:translateY(-3px);box-shadow:0 14px 32px rgba(11,37,87,.32)}'
            + '#hk-ah .a{background:linear-gradient(160deg,#0b2557,#27407f)}'
            + '#hk-ah .b{background:linear-gradient(160deg,#c99a2e,#e7c873);color:#0b2557}'
            + '#hk-ah h2{margin:6px 0 12px;font-size:21px;font-weight:800;letter-spacing:.02em;color:inherit}'
            + '#hk-ah .ic{font-size:28px}'
            + '#hk-ah .ph{height:150px;border-radius:12px;background-size:cover;background-position:center}'
            + '#hk-ah .bt{margin-top:14px;background:#fff;border-radius:12px;padding:11px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:800;color:#0b2557;font-size:14px}'
            + '#hk-ah .bt i{width:28px;height:28px;border-radius:50%;background:#0b2557;color:#f3d98a;font-style:normal;text-align:center;line-height:28px}';
        document.head.appendChild(st);
    }

    function draw() {
        if (ST !== 1 || !onHome()) { return; }
        var host = document.querySelector('#main .home-content');
        if (!host || document.getElementById('hk-ah')) { return; }
        css();
        var b = base() + 'client/custom/res/home/', w = document.createElement('div'); w.id = 'hk-ah';
        var cards = [];
        if (user.fl) { cards.push(['a', '&#9992;', 'Flight Group Tickets', 'plane.jpg', '#CAirGroup/live']); }
        if (user.pk) { cards.push(['b', '&#128331;', 'Umrah Group Packages', 'kaaba.jpg', '#CPackage/live']); }
        cards.forEach(function (c) {
            var d = document.createElement('div'); d.className = 'hk-ah-c ' + c[0];
            d.innerHTML = '<div class="ic">' + c[1] + '</div><h2>' + c[2] + '</h2><div class="ph" style="background-image:url(' + b + c[3] + ')"></div><div class="bt">Click to book now <i>&rsaquo;</i></div>';
            d.addEventListener('click', function () { window.location.hash = c[4]; });
            w.appendChild(d);
        });
        host.insertBefore(w, host.firstChild);
    }

    setInterval(function () { if (ST === 0) { load(); } else { draw(); } }, 500);
    window.addEventListener('hashchange', function () { setTimeout(draw, 80); });
}());
