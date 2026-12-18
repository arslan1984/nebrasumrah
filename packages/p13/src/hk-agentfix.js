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
        s.textContent = '#hk-af-link{margin:14px 0 2px;text-align:center}#hk-af-link a{color:#e7c873;font-size:12px;font-weight:700;text-decoration:underline;cursor:pointer}';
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
                if (document.body.classList.contains('hk-show-login')) { addLink('Travel agent? Sign in at the Agent Portal', PORTAL + '?login=1'); if (document.getElementById('hk-af-link')) { clearInterval(t); } }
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
        addLink('Office staff or admin? Sign in here', 'https://crm.nebrasumrah.com/?staff=1');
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
