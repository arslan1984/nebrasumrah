/* HKAF2 - Agent / staff login routing.
   Agents sign in at crm.nebrasumrah.com/portal, office staff at crm.nebrasumrah.com, the administrator at nebrasumrah.com.
   - The website's "Agent Login" button opens the Agent Portal login straight away (one login only).
   - Small links swap between the agent login and the staff login.
   - A login refused on the wrong address sends the person to the right one (safety net). */
(function () {
    'use strict';
    var host = (window.location.hostname || '').toLowerCase();
    var path = window.location.pathname || '';
    var qs = window.location.search || '';
    var inPortal = /\/portal(\/|$)/.test(path);
    var site = host === 'nebrasumrah.com' || host === 'www.nebrasumrah.com' || host === 'crm.nebrasumrah.com';
    var PORTAL = 'https://crm.nebrasumrah.com/portal/';
    var staffMode = /[?&]staff=1/.test(qs);

    function css() {
        if (document.getElementById('hk-af-css')) { return; }
        var s = document.createElement('style');
        s.id = 'hk-af-css';
        s.textContent = '#hk-af-link{margin:16px 0 4px;text-align:center}#hk-af-link a{display:inline-block;color:#f3d98a;font-size:13px;font-weight:800;text-decoration:none;cursor:pointer;border:1px solid #d9b45a;border-radius:20px;padding:8px 16px;background:rgba(217,180,90,.12)}#hk-af-link a:hover{background:#d9b45a;color:#0b2557}';
        (document.head || document.documentElement).appendChild(s);
    }

    function addLink(text, url) {
        if (document.getElementById('hk-af-link')) { return; }
        var f = document.querySelector('#login form') || document.querySelector('#login');
        if (!f || !f.parentNode) { return; }
        css();
        var d = document.createElement('div');
        d.id = 'hk-af-link';
        var a = document.createElement('a');
        a.textContent = text; a.href = url;
        d.appendChild(a);
        if (f.nextSibling) { f.parentNode.insertBefore(d, f.nextSibling); } else { f.parentNode.appendChild(d); }
    }

    /* ---------- profile picture fallback: a picture that cannot load becomes the person's initials (navy circle, gold ring) ---------- */
    (function () {
        function initials(img) {
            var box = img.closest('a, li, .dropdown-menu, .user-menu, .navbar') || img.parentNode, t = '';
            try { t = (box && box.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) {}
            var w = t.split(' ').filter(function (x) { return /[A-Za-z0-9]/.test(x); });
            var i = (w[0] ? w[0].charAt(0) : 'U') + (w[1] ? w[1].charAt(0) : '');
            return i.toUpperCase();
        }
        function swap(img) {
            if (img.getAttribute('data-hk-av') || !img.parentNode) { return; }
            img.setAttribute('data-hk-av', '1');
            var w = Math.max(img.width || 0, img.clientWidth || 0, 28), s = document.createElement('span');
            s.textContent = initials(img);
            s.className = 'hk-av';
            s.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;width:' + w + 'px;height:' + w + 'px;border-radius:50%;background:#0b2557;color:#f3d98a;border:2px solid #d9b45a;font:800 ' + Math.max(10, Math.round(w * 0.38)) + 'px/1 inherit;vertical-align:middle;box-sizing:border-box;margin-right:6px;flex:0 0 auto';
            img.style.display = 'none';
            img.parentNode.insertBefore(s, img);
        }
        function scan() {
            document.querySelectorAll('img[src*="entryPoint=avatar"]').forEach(function (img) {
                if (img.getAttribute('data-hk-av')) { return; }
                if (img.complete && img.naturalWidth === 0) { swap(img); return; }
                if (!img.getAttribute('data-hk-l')) { img.setAttribute('data-hk-l', '1'); img.addEventListener('error', function () { swap(img); }); }
            });
        }
        setInterval(scan, 500);
    }());

    /* ---------- wrong-address safety net: refused login -> right address ---------- */
    if (site && !inPortal) {
        var open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send, sh = XMLHttpRequest.prototype.setRequestHeader;
        XMLHttpRequest.prototype.open = function (m, u) { this._hkU = String(u || ''); return open.apply(this, arguments); };
        XMLHttpRequest.prototype.setRequestHeader = function (k, v) { if (/^espo-authorization$/i.test(k) && v) { this._hkA = 1; } return sh.apply(this, arguments); };
        XMLHttpRequest.prototype.send = function () {
            var x = this;
            if (/\/api\/v1\/(portal-access\/[^\/]+\/)?App\/user(\?|$)/.test(x._hkU)) {
                x.addEventListener('loadend', function () {
                    if (!x._hkA || x.status !== 403) { return; }
                    var why = '';
                    try { why = x.getResponseHeader('X-Status-Reason') || ''; } catch (e) {}
                    if (/sub-?admin/i.test(why)) { window.location.replace('https://crm.nebrasumrah.com/?staff=1'); }
                    else if (/administrator/i.test(why)) { window.location.replace('https://nebrasumrah.com/?staff=1'); }
                    else if (/portal|agent|denied/i.test(why) || why === '') { window.location.replace(PORTAL + '?agent=1'); }
                });
            }
            return send.apply(this, arguments);
        };

        /* the website's Agent Login button -> the Agent Portal login (not in staff mode) */
        document.addEventListener('click', function (e) {
            if (staffMode || !e.target || !e.target.closest) { return; }
            var b = e.target.closest('#hk-nav .lg, [data-go="login"]');
            if (!b) { return; }
            e.preventDefault(); e.stopImmediatePropagation();
            window.location.href = PORTAL + '?login=1';
        }, true);

        /* staff mode: open the staff login box and offer the way back for agents */
        if (staffMode) {
            var n = 0, t = setInterval(function () {
                n++;
                var lg = document.querySelector('#hk-nav .lg');
                if (lg && !document.body.classList.contains('hk-show-login')) { lg.click(); }
                var sb = document.querySelector('.hk-brand .s'); if (sb) { sb.textContent = 'STAFF OR SUB ADMIN LOGIN'; }
                if (document.body.classList.contains('hk-show-login')) { addLink('Agent Login', PORTAL + '?login=1'); if (document.getElementById('hk-af-link')) { clearInterval(t); } }
                if (n > 50) { clearInterval(t); }
            }, 300);
        }
        return;
    }

    if (!inPortal) { return; }

    /* ---------- Agent Portal page ---------- */
    var agent1 = /[?&]agent=1/.test(qs), openLogin = agent1 || /[?&]login=1/.test(qs);
    var tries = 0, opened = false;
    setInterval(function () {
        if (!document.getElementById('login') && !document.querySelector('#login input')) { return; }
        var b = document.querySelector('.hk-brand .n b');
        if (b && /travel voucher/i.test(b.textContent)) { b.textContent = 'Agent Portal'; }
        var sb2 = document.querySelector('.hk-brand .s'); if (sb2 && !/^agent login$/i.test(sb2.textContent.trim())) { sb2.textContent = 'AGENT LOGIN'; }
        addLink('Staff or Sub Admin Login', 'https://crm.nebrasumrah.com/?staff=1');
    }, 400);

    if (!openLogin) { return; }
    var t2 = setInterval(function () {
        tries++;
        var lg = document.querySelector('#hk-nav .lg'), f = document.querySelector('#login form, #login');
        if (lg && !opened) { opened = true; lg.click(); }
        if (document.body.classList.contains('hk-show-login') && f && agent1 && !document.getElementById('hk-af-note')) {
            var n2 = document.createElement('div');
            n2.id = 'hk-af-note';
            n2.textContent = 'AGENT ACCOUNTS SIGN IN HERE. PLEASE ENTER YOUR USERNAME AND PASSWORD AGAIN.';
            n2.style.cssText = 'margin:0 0 12px;padding:10px 12px;border-radius:8px;background:#fff8e6;border:1px solid #d9b45a;color:#0b2557;font-size:12px;font-weight:700;text-align:center;letter-spacing:.03em';
            f.parentNode.insertBefore(n2, f);
        }
        if (document.body.classList.contains('hk-show-login') && (!agent1 || document.getElementById('hk-af-note'))) { clearInterval(t2); }
        if (tries > 50) { clearInterval(t2); }
    }, 300);
}());

/* HKAF3 - After sign-in the website login page leaves the address as ".../agent-login".
   Pictures (airline logos, profile picture) use addresses relative to the page, so they broke until a refresh.
   Once the person is signed in, put the address back to the app root. */
(function () {
    'use strict';
    var n = 0;
    var t = setInterval(function () {
        n++;
        var p = window.location.pathname || '';
        if (/\/agent-login\/?$/.test(p) && document.querySelector('.navbar .nav-link')) {
            try {
                var np = p.replace(/agent-login\/?$/, '');
                window.history.replaceState(window.history.state, '', np + window.location.search + window.location.hash);
            } catch (e) {}
        }
        if (n > 7200) { clearInterval(t); }
    }, 500);
}());
