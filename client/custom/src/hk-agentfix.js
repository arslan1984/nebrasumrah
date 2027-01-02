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
        s.textContent = '#hk-af-link{margin:16px 0 4px;text-align:center}#hk-af-link a{display:inline-block;margin:4px 3px;color:#f3d98a;font-size:13px;font-weight:800;text-decoration:none;cursor:pointer;border:1px solid #d9b45a;border-radius:20px;padding:8px 16px;background:rgba(217,180,90,.12)}#hk-af-link a:hover{background:#d9b45a;color:#0b2557}';
        (document.head || document.documentElement).appendChild(s);
    }

    var onMain = host === 'nebrasumrah.com' || host === 'www.nebrasumrah.com';
    var ADMIN = 'https://nebrasumrah.com/?staff=1', STAFF = 'https://crm.nebrasumrah.com/?staff=1';

    function addLink(text, url) {
        var f = document.querySelector('#login form') || document.querySelector('#login');
        if (!f || !f.parentNode) { return; }
        css();
        var d = document.getElementById('hk-af-link');
        if (!d) {
            d = document.createElement('div');
            d.id = 'hk-af-link';
            if (f.nextSibling) { f.parentNode.insertBefore(d, f.nextSibling); } else { f.parentNode.appendChild(d); }
        }
        var as = d.querySelectorAll('a'), i;
        for (i = 0; i < as.length; i++) { if (as[i].getAttribute('href') === url) { return; } }
        var a = document.createElement('a');
        a.textContent = text; a.href = url;
        d.appendChild(a);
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
                var sb = document.querySelector('.hk-brand .s'); if (sb) { sb.textContent = onMain ? 'ADMIN LOGIN' : 'STAFF OR SUB ADMIN LOGIN'; }
                if (document.body.classList.contains('hk-show-login')) {
                    addLink('Agent Login', PORTAL + '?login=1');
                    addLink(onMain ? 'Staff or Sub Admin Login' : 'Admin Login', onMain ? STAFF : ADMIN);
                    if (document.querySelectorAll('#hk-af-link a').length > 1) { clearInterval(t); }
                }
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
        addLink('Staff or Sub Admin Login', STAFF);
        addLink('Admin Login', ADMIN);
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

/* HKAF4 - After sign-in from the website the address stays ".../agent-login", so pictures with page-relative
   addresses (airline logos, profile picture) broke until a refresh. Point them at the app root instead.
   The address itself is left alone, because the menu and cards navigation depend on it. */
(function () {
    'use strict';
    setInterval(function () {
        var p = window.location.pathname || '';
        if (!/\/agent-login\/?$/.test(p)) { return; }
        var base = window.location.origin + p.replace(/agent-login\/?$/, '');
        var im = document.querySelectorAll('img[src^="?entryPoint="]'), i;
        for (i = 0; i < im.length; i++) { im[i].setAttribute('src', base + im[i].getAttribute('src')); }
    }, 100);
}());

/* HKAF5 - receipts: clean print (the old print showed a blank page) and the on-hold box
   (countdown, agent credit, Pay from credit). Used by the Umrah package and flight group receipts. */
(function () {
    'use strict';

    window.hkPrintCard = function (card, pdfName) { /* HKDP483 */
        if (!card) { window.print(); return; }
        var base = window.location.origin + (window.location.pathname || '').replace(/agent-login\/?$/, '');
        var clone = card.cloneNode(true), i, imgs = clone.querySelectorAll('img'), hbs = clone.querySelectorAll('.hk-hb');
        for (i = 0; i < hbs.length; i++) { hbs[i].parentNode.removeChild(hbs[i]); }
        Array.prototype.forEach.call(clone.querySelectorAll('.fh:not(.pki)'), function (h) { var n = h.firstChild; if (n && n.nodeType === 3 && String(n.nodeValue).trim()) { var sp = document.createElement('span'); sp.className = 'ftb'; sp.textContent = String(n.nodeValue).trim(); h.replaceChild(sp, n); } }); /* HKTG501: only the heading word is highlighted */
        for (i = 0; i < imgs.length; i++) {
            var s = imgs[i].getAttribute('src') || '';
            if (s.charAt(0) === '?') { imgs[i].setAttribute('src', base + s); }
        }
        var links = '', ls = document.querySelectorAll('link[rel="stylesheet"]');
        for (i = 0; i < ls.length; i++) { links += '<link rel="stylesheet" href="' + ls[i].href + '">'; }
        var st = document.getElementById('hk-rc-css'), css = st ? st.textContent : ''; if (pdfName) { css = css.replace(/@media\s+print/g, '@media all'); }
        var fr = document.createElement('iframe');
        fr.setAttribute('aria-hidden', 'true');
        fr.style.cssText = 'position:fixed;left:-9999px;top:0;width:900px;height:1200px;border:0';
        document.body.appendChild(fr);
        var d = fr.contentWindow.document;
        d.open();
        d.write('<!doctype html><html><head><meta charset="utf-8"><title>Nebras</title>' + links + '<style>' + css +
            '*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0;background:#fff!important}' +
            '.hk-rc{max-width:none!important;margin:0!important;border-radius:0!important;box-shadow:none!important;position:static!important;width:auto!important}' +
            '@page{size:A4;margin:8mm}</style></head><body>' + clone.outerHTML + '</body></html>');
        d.close();
        var fit = function () { /* HKA4467: A4 with 8 mm margins = 733 x 1040 px; a longer document is scaled down to fit one page (not below 55%) */
            try {
                var dd = fr.contentWindow.document, c = dd.querySelector('.hk-rc'), W = 733, H = 1000 /* HKA4472 */, z = 1, h, wr;
                if (!c) { return; }
                fr.style.width = W + 'px';
                c.style.setProperty('width', W + 'px', 'important'); h = c.offsetHeight;
                if (h > H) {
                    for (z = 0.98; z >= 0.55; z -= 0.02) { c.style.setProperty('width', (W / z) + 'px', 'important'); h = c.offsetHeight; if (h * z <= H) { break; } }
                    if (z < 0.55) { z = 0.55; c.style.setProperty('width', (W / z) + 'px', 'important'); h = c.offsetHeight; }
                    wr = dd.createElement('div'); wr.style.cssText = 'width:' + W + 'px;height:' + Math.ceil(h * z) + 'px;overflow:hidden;break-inside:avoid;page-break-after:avoid'; dd.documentElement.style.cssText = 'height:' + Math.ceil(h * z) + 'px;overflow:hidden'; dd.body.style.cssText = 'height:' + Math.ceil(h * z) + 'px;overflow:hidden;margin:0';
                    c.parentNode.insertBefore(wr, c); wr.appendChild(c); c.style.transformOrigin = '0 0'; c.style.transform = 'scale(' + z + ')';
                }
            } catch (e) {}
        };
        var done = false, go = function () {
            if (done) { return; }
            done = true;
            fit();
            if (pdfName) { /* HKDP483: save as an A4 PDF straight to the computer */
                var ld = function (u) { /* HKDQ484 */ window.__hkLibP = window.__hkLibP || {}; return window.__hkLibP[u] || (window.__hkLibP[u] = new Promise(function (ok, no) { var d = window.define, t = document.createElement('script'); window.define = undefined; t.src = u; t.onload = function () { window.define = d; ok(); }; t.onerror = function () { window.define = d; no(); }; document.head.appendChild(t); })); };
                Promise.resolve(window.html2canvas || ld('/client/custom/lib/html2canvas.min.js')).then(function () { return window.jspdf || ld('/client/custom/lib/jspdf.umd.min.js'); }) /* HKDQ484 */.then(function () {
                    var dd = fr.contentWindow.document, el = dd.body;
                    return window.html2canvas(el, {scale: 2.2, backgroundColor: '#ffffff', useCORS: true, logging: false, width: 733, windowWidth: 733, height: el.scrollHeight});
                }).then(function (cv) {
                    var pw = 194, ph = cv.height * pw / cv.width, pdf = new window.jspdf.jsPDF({orientation: 'p', unit: 'mm', format: 'a4'});
                    if (ph > 281) { pw = pw * 281 / ph; ph = 281; }
                    pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 8 + (194 - pw) / 2, 8, pw, ph);
                    pdf.save(pdfName);
                    if (window.hkPdfDone) { window.hkPdfDone(true); }
                }).catch(function () { if (window.hkPdfDone) { window.hkPdfDone(false); } }).then(function () { if (fr.parentNode) { fr.parentNode.removeChild(fr); } });
                return;
            }
            try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e) { window.print(); }
            setTimeout(function () { if (fr.parentNode) { fr.parentNode.removeChild(fr); } }, 60000);
        };
        var tries = 0, wait = setInterval(function () {
            tries++;
            var im = fr.contentWindow.document.images, ok = true, j;
            for (j = 0; j < im.length; j++) { if (!im[j].complete) { ok = false; } }
            if (ok || tries > 20) { clearInterval(wait); setTimeout(go, 150); }
        }, 150);
    };

    var money = function (n) { return 'PKR. ' + Number(n || 0).toLocaleString('en-US', {maximumFractionDigits: 0}); };

    window.hkHoldBox = function ($r, scope, b, onPaid) {
        var host = $r && $r[0];
        if (!host) { return; }
        var old = host.querySelector('.hk-hb');
        if (old) { old.parentNode.removeChild(old); }
        if (window.__hkHbT) { clearInterval(window.__hkHbT); window.__hkHbT = null; }
        if (!b || b.status !== 'On Hold') { return; }

        if (!document.getElementById('hk-hb-css')) {
            var cs = document.createElement('style');
            cs.id = 'hk-hb-css';
            cs.textContent = '.hk-hb{margin:14px 0 4px;color:#0b2557;font-family:Arial,Helvetica,sans-serif}' +
                '.hk-hb .tm{display:flex;align-items:center;gap:14px;background:#fff8e6;border:1.5px solid #d9b45a;border-radius:10px;padding:10px 14px}' +
                '.hk-hb .c{font-size:26px;font-weight:800;font-variant-numeric:tabular-nums;min-width:150px}.hk-hb .c.x{color:#8a1f12;font-size:18px}' +
                '.hk-hb .tm b{font-size:13px;letter-spacing:.04em}.hk-hb .tm small{display:block;color:#475569;font-size:11px;margin-top:2px}' +
                '.hk-hb .cr{display:flex;gap:8px;margin:10px 0 0}.hk-hb .cr div{flex:1;background:#f7f1e1;border-radius:9px;padding:8px 10px;text-align:center}' +
                '.hk-hb .cr b{display:block;font-size:15px}.hk-hb .cr small{font-size:10px;color:#64748b;letter-spacing:.04em}' +
                '.hk-hb .wn{margin:10px 0 0;background:#fdecea;border:1.5px solid #c0392b;color:#8a1f12;border-radius:9px;padding:8px 10px;font-size:11px;font-weight:700;text-transform:uppercase}' +
                '.hk-hb .pay{margin-top:10px;border:0;border-radius:9px;padding:10px 20px;font-weight:800;font-size:13px;letter-spacing:.03em;cursor:pointer;background:linear-gradient(135deg,#c99a2e,#e7c873);color:#0b2557}' +
                '.hk-hb .pay[disabled]{cursor:not-allowed;opacity:.55}.hk-hb .pn{margin-left:8px;font-size:11px;color:#64748b}' +
                '.hk-hnote{margin-top:12px;padding:8px 12px;border:1.5px solid #d9b45a;background:#fff8e6;border-radius:8px;font-weight:700;color:#0b2557;font-size:12px}';
            document.head.appendChild(cs);
        }

        var box = document.createElement('div');
        box.className = 'hk-hb';
        box.innerHTML = '<div class="tm"><div class="c">--:--:--</div><div><b>TIME LEFT TO PAY</b><small>THE BOOKING IS CANCELLED AUTOMATICALLY WHEN THE TIME ENDS</small></div></div><div class="more"></div>';
        var card = host.querySelector('.hk-rc'), inf = card && card.querySelector('.info');
        if (inf && inf.parentNode) { inf.parentNode.insertBefore(box, inf.nextSibling); } else { host.insertBefore(box, card); }

        var exp = b.holdExpiry ? new Date(String(b.holdExpiry).replace(' ', 'T') + 'Z').getTime() : 0;
        var c = box.querySelector('.c'), gone = false;
        var tick = function () {
            if (!exp) { c.textContent = 'NO TIME LIMIT'; c.className = 'c x'; return; }
            var left = exp - Date.now();
            if (left <= 0) { c.textContent = 'TIME IS UP'; c.className = 'c x'; gone = true; var p = box.querySelector('.pay'); if (p) { p.disabled = true; } return; }
            var s = Math.floor(left / 1000), dd = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
            var z = function (n) { return (n < 10 ? '0' : '') + n; };
            c.textContent = (dd ? dd + 'D ' : '') + z(hh) + ':' + z(mm) + ':' + z(ss);
        };
        tick();
        window.__hkHbT = setInterval(function () { if (!document.body.contains(box)) { clearInterval(window.__hkHbT); window.__hkHbT = null; return; } tick(); }, 1000);

        Espo.Ajax.getRequest('HkPay/' + scope + '/' + b.id).then(function (i) {
            if (!i || !i.portal) { return; }
            var more = box.querySelector('.more'), h = '';
            h += '<div class="cr"><div><small>CREDIT LIMIT</small><b>' + money(i.limit) + '</b></div><div><small>USED (INCL. OTHER HOLDS)</small><b>' + money(Number(i.balance) + Number(i.held)) + '</b></div><div><small>AVAILABLE</small><b>' + money(Math.max(0, i.available)) + '</b></div></div>';
            if (i.limit <= 0) { h += '<div class="wn">No credit limit is set for your account. The office confirms this booking when your payment is received.</div>'; }
            else if (!i.enough) { h += '<div class="wn">Credit available is less than the total of ' + money(i.total) + '. Pay the difference to the office or wait for approval.</div>'; }
            var ok = i.enough && !gone;
            h += '<button class="pay"' + (ok ? '' : ' disabled') + '>PAY ' + money(i.total) + ' FROM CREDIT</button>' + (ok ? '' : '<span class="pn">(disabled until credit is enough)</span>');
            more.innerHTML = h;
            var btn = more.querySelector('.pay');
            if (btn) {
                btn.addEventListener('click', function () {
                    if (btn.disabled) { return; }
                    Espo.Ui.confirm('PAY ' + money(i.total) + ' FROM YOUR CREDIT NOW? IT IS DEDUCTED FROM YOUR AVAILABLE CREDIT AND SHOWN IN YOUR LEDGER.', {confirmText: 'Pay now', cancelText: 'Cancel'}, function () {
                        btn.disabled = true;
                        Espo.Ajax.postRequest('HkPay/' + scope + '/' + b.id).then(function () {
                            Espo.Ui.success('PAID FROM CREDIT');
                            if (onPaid) { onPaid(); }
                        }).catch(function () { btn.disabled = false; });
                    });
                });
            }
        }).catch(function (x) { if (x) { x.errorIsHandled = true; } });
    };
}());


/* HKAF6 - agent voucher form: only Draft (and Pending when the office allowed it) is offered, never Approved */
(function () {
    if (!/\/portal\//.test(location.pathname)) { return; }
    var allowed = null, loading = false;
    function load() {
        if (loading || allowed) { return; }
        loading = true;
        Espo.Ajax.getRequest('CTravelAgent', {maxSize: 1, select: 'portalVoucherPending'}).then(function (r) {
            allowed = (r.list && r.list[0] && r.list[0].portalVoucherPending) ? ['Draft', 'Pending'] : ['Draft'];
        }).catch(function () { allowed = ['Draft']; });
    }
    setInterval(function () {
        if (!/CHotelVoucher/.test(location.hash)) { return; }
        load();
        if (!allowed) { return; }
        document.querySelectorAll('[data-name="status"] select, select[data-name="status"]').forEach(function (sel) {
            [].slice.call(sel.options).forEach(function (o) { if (allowed.indexOf(o.value) < 0) { o.remove(); } });
        });
    }, 400);
}());
