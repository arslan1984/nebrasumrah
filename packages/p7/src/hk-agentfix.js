/* HKAF1 - Agent login: an agent typing the details on the main site gets "Access denied" because agents belong to the Agent Portal.
   When the main login answers 403 to a sign-in attempt, send the agent to /portal/ with the login open and a short note. */
(function () {
    'use strict';
    var path = window.location.pathname || '';
    var inPortal = /\/portal(\/|$)/.test(path);

    function origin() { return window.location.origin + (window.location.pathname.replace(/\/(portal|agent-login)(\/.*)?$/, '/').replace(/[^\/]*$/, '')); }

    if (!inPortal) {
        var open = XMLHttpRequest.prototype.open, send = XMLHttpRequest.prototype.send, sh = XMLHttpRequest.prototype.setRequestHeader;
        XMLHttpRequest.prototype.open = function (m, u) { this._hkU = String(u || ''); return open.apply(this, arguments); };
        XMLHttpRequest.prototype.setRequestHeader = function (k, v) { if (/^espo-authorization$/i.test(k) && v) { this._hkA = 1; } return sh.apply(this, arguments); };
        XMLHttpRequest.prototype.send = function () {
            var x = this;
            if (/\/api\/v1\/App\/user(\?|$)/.test(x._hkU)) {
                x.addEventListener('loadend', function () {
                    if (x._hkA && x.status === 403) { window.location.replace(origin() + 'portal/?agent=1'); }
                });
            }
            return send.apply(this, arguments);
        };
        return;
    }

    if (!/[?&]agent=1/.test(window.location.search)) { return; }
    var tries = 0, t = setInterval(function () {
        tries++;
        var lg = document.querySelector('#hk-nav .lg'), f = document.querySelector('#login form, #login');
        if (lg && !document.body.classList.contains('hk-show-login')) { lg.click(); }
        if (document.body.classList.contains('hk-show-login') && f && !document.getElementById('hk-af-note')) {
            var n = document.createElement('div');
            n.id = 'hk-af-note';
            n.textContent = 'AGENT ACCOUNTS SIGN IN HERE. PLEASE ENTER YOUR USERNAME AND PASSWORD AGAIN.';
            n.style.cssText = 'margin:0 0 12px;padding:10px 12px;border-radius:8px;background:#fff8e6;border:1px solid #d9b45a;color:#0b2557;font-size:12px;font-weight:700;text-align:center;letter-spacing:.03em';
            f.parentNode.insertBefore(n, f);
            clearInterval(t);
        }
        if (tries > 40) { clearInterval(t); }
    }, 300);
}());
