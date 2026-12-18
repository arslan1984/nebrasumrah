/* Office logo: people who work for an office (a Sub Admin and his office staff) see their office's logo at the top of the menu.
   offices.json maps the Sub Admin's username to a logo file in client/custom/res/offices/. Everybody else keeps the Nebras logo.
   The right logo shows straight away: the menu logo stays hidden until we know whose logo it is, and the answer is remembered
   in this browser so the next page load shows it instantly (the memory is cleared whenever the sign-in screen appears). */
(function () {
    'use strict';
    var KEY = 'hk-office-logo', done = false, tries = 0, url = null, known = false, timerIv = null;
    var SEL = '.navbar-brand img, #navbar .navbar-header img, .navbar-header .logo';

    function root() {
        var r = document.baseURI.replace(/[?#].*$/, '').replace(/\/portal(\/.*)?$/, '/');
        if (r.charAt(r.length - 1) !== '/') { r = r.replace(/[^\/]*$/, ''); }
        return r;
    }
    function get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
    function put(v) { try { if (v === null) { localStorage.removeItem(KEY); } else { localStorage.setItem(KEY, JSON.stringify(v)); } } catch (e) { /* ignore */ } }

    /* hide the menu logo until the right one is known (never longer than 6 seconds) */
    var st = document.createElement('style');
    st.textContent = 'html:not(.hk-oc) #navbar .navbar-brand img,html:not(.hk-oc) #navbar .navbar-header img,html:not(.hk-oc) .navbar-header .logo{visibility:hidden!important}';
    (document.head || document.documentElement).appendChild(st);
    function reveal() { document.documentElement.classList.add('hk-oc'); }
    setTimeout(reveal, 6000);

    function apply() {
        var imgs = document.querySelectorAll(SEL);
        if (!imgs.length) { return false; }
        imgs.forEach(function (i) {
            if (!url) { return; }
            if (i.getAttribute('data-hk-office') === url && i.getAttribute('src') === url) { return; }
            i.setAttribute('data-hk-office', url);
            i.removeAttribute('srcset');
            i.src = url;
            i.style.objectFit = 'contain';
        });
        return true;
    }

    /* browser-tab icon: an office with a file called <name>-favicon.png next to its logo gets it; everybody else keeps the default icon */
    var iconDone = '';
    function setIcon() {
        if (!url) { return; }
        var f = url.replace(/-logo(\.[a-z]+)$/i, '-favicon$1');
        var fv = f + '?v=5';
        if (f === url || iconDone === fv) { return; }
        var ls = document.querySelectorAll('link[rel~="icon"]');
        if (!ls.length) { var n = document.createElement('link'); n.rel = 'icon'; document.head.appendChild(n); ls = [n]; }
        for (var k = 0; k < ls.length; k++) { ls[k].type = 'image/png'; ls[k].removeAttribute('sizes'); ls[k].href = fv; }
        iconDone = fv;
    }
    /* tab title: the office name replaces the default "NebrasCRM" (name taken from the logo file name, e.g. skypass-logo.png -> SkypassCRM) */
    var tOn = false;
    function fixTitle() {
        if (!url) { return; }
        var m = /\/([a-z0-9]+)-logo\.[a-z]+$/i.exec(url); if (!m) { return; }
        var nm = m[1].charAt(0).toUpperCase() + m[1].slice(1) + 'CRM';
        if (document.title.indexOf('NebrasCRM') !== -1) { document.title = document.title.replace(/NebrasCRM/g, nm); }
        if (!tOn) {
            var te = document.querySelector('title');
            if (te) { tOn = true; new MutationObserver(function () { fixTitle(); }).observe(te, {childList: true, characterData: true, subtree: true}); }
        }
    }
    function settle(u) {           /* u = logo url, or '' when this person has no office logo */
        url = u || null; known = true;
        put({u: u || ''});
        apply(); setIcon(); fixTitle();
        reveal();
    }

    /* the sign-in screen means a new person may log in: forget the remembered logo */
    var waiting = false;
    function loginSeen() {
        if (document.getElementById('login') && !document.querySelector('#navbar')) {
            put(null); known = false; url = null;
            if (done && !waiting) { waiting = true; done = false; tries = 0; document.documentElement.classList.remove('hk-oc'); setTimeout(function () { waiting = false; run(); }, 400); setTimeout(reveal, 6000); }
        }
    }

    var c = get();
    if (c && typeof c.u === 'string') { url = c.u || null; known = true; if (url) { apply(); setIcon(); fixTitle(); } reveal(); }

    var mo = new MutationObserver(function () { loginSeen(); if (url) { apply(); } });
    function watch() { mo.observe(document.documentElement, {childList: true, subtree: true}); }
    if (document.documentElement) { watch(); }

    function run() {
        if (done) { return; }
        if (!window.Espo || !Espo.Ajax) { if (tries++ < 200) { setTimeout(run, 100); } else { reveal(); } return; }
        if (document.getElementById('login') && !document.querySelector('#navbar')) { setTimeout(run, 400); return; }
        Espo.Ajax.getRequest('MyTeam/Office').then(function (o) {
            if (!o || !o.office) { done = true; settle(''); return; }
            var base = root() + 'client/custom/res/offices/';
            return fetch(base + 'offices.json?v=' + Date.now(), {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) {
                var f = (m || {})[String(o.office).toLowerCase()];
                done = true;
                settle(f ? base + f : '');
            });
        }, function (x) { if (x) { x.errorIsHandled = true; } done = true; reveal(); });
    }

    run();
    window.addEventListener('hashchange', function () { loginSeen(); if (!done) { setTimeout(run, 300); } });
    timerIv = setInterval(function () { if (url) { apply(); setIcon(); fixTitle(); } }, 2000);
}());
