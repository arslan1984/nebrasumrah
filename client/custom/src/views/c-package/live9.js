/* HKGR309 */
define('custom:views/c-package/live9', ['view'], function (Dep) {

    var R = 'client/custom/res/hotels/';
    function grLook() { /* HKGM397 */
        var on = !!window.HKTBAON && !(window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000);
        $('.hk-up .fld').each(function () {
            var t = $(this).find('label').text().toUpperCase(); if (t.indexOf('MAKKAH HOTEL') < 0 && t.indexOf('MADINAH HOTEL') < 0) { return; }
            var $s = $(this).find('select');
            if (on) { if (!$s.data('hkg')) { $s.data('hkg', 1).prop('disabled', true); $(this).css({opacity: 0.45, filter: 'grayscale(1)', pointerEvents: 'none'}); } }
            else if ($s.data('hkg')) { $s.data('hkg', 0).prop('disabled', false); $(this).css({opacity: '', filter: '', pointerEvents: ''}); }
        });
        if (!$('#hk-gs-css').length) { $('head').append('<style id="hk-gs-css">@property --hkc{syntax:"<angle>";inherits:false;initial-value:0deg}.hk-up .sd.hk-gs{position:relative;isolation:isolate;background:none;border:0;padding:12px}.hk-up .sd.hk-gs::before{content:"";position:absolute;inset:-2px;border-radius:12px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hkc),#9a7620 0deg,#9a7620 120deg,#f3d98b 170deg,#fff6d6 190deg,#9a7620 200deg,#9a7620 300deg,#f3d98b 330deg,#fff6d6 350deg,#9a7620 360deg);animation:hkrlc 4.8s linear infinite}.hk-up .sd.hk-gs::after{content:"";position:absolute;inset:1px;border-radius:9px;z-index:-1;pointer-events:none;background:linear-gradient(135deg,#0b2a5b,#16438c)}@keyframes hkrlc{to{--hkc:360deg}}@media (prefers-reduced-motion:reduce){.hk-up .sd.hk-gs::before{animation:none}}</style>'); } /* HKRS433 */
        $('.hk-up .sd').addClass('hk-gs'); /* HKRV434 */
        $('.hk-up .sd').each(function () { var n = this.firstChild; if (n && n.nodeType === 3) { var w = on ? 'Select Flight' : 'View Options & Prices'; if (n.nodeValue !== w) { n.nodeValue = w; } } });
    }
    function hkDates() { /* HKDT118: today's date, normal and Hijri (Umm al-Qura) */
        var n = new Date(), g = '', w = '', h = '';
        try { g = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}).format(n); w = new Intl.DateTimeFormat('en-GB', {weekday: 'long'}).format(n); } catch (e) {}
        try { var p = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day: 'numeric', month: 'long', year: 'numeric'}).formatToParts(n).forEach(function (x) { p[x.type] = x.value; }); h = p.day + ' ' + p.month + ' ' + p.year; } catch (e) {}
        return (g ? '<div class="cnt dd"><b>' + g + '</b><small>' + w.toUpperCase() + '</small></div>' : '') + (h ? '<div class="cnt dd"><b>' + h + '</b><small>HIJRI</small></div>' : '');
    }
    /* HKGR307: the date line under the title: weekday | day month year, and the Hijri date */
    function hkDateLine() {
        var n = new Date(), g = '', w = '', h = '';
        try { g = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}).format(n); w = new Intl.DateTimeFormat('en-GB', {weekday: 'long'}).format(n); } catch (e) {}
        try { var q = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day: 'numeric', month: 'long', year: 'numeric'}).formatToParts(n).forEach(function (x) { q[x.type] = x.value; }); h = q.day + ' ' + q.month + ' ' + q.year; } catch (e) {}
        return '<div class="dl">' + w + ' | ' + g + (h ? ' &nbsp;&middot;&nbsp; ' + h + ' Hijri' : '') + '</div>';
    }
    /* P127: background data requests never raise the red "Timeout" pop-up (a sleeping or idle tab used to trigger it); a slow answer is simply waited for */
    (function () { if (window.__hkAjaxQuiet || !window.Espo || !Espo.Ajax) { return; } window.__hkAjaxQuiet = 1; var o = Espo.Ajax.request; Espo.Ajax.request = function (u, m, d, op) { op = op || {}; if (!('timeout' in op) && /^(Notification\/action\/notReadCount|HkAlert|UmrahPlan\/Data|CPackage|CPackageLot|CFlight)/.test(String(u))) { op = Object.assign({}, op, {timeout: 0}); } return o.call(this, u, m, d, op); }; })();
    function hkSk(n, tabs) { if (!document.getElementById('hk-sk-css')) { var st = document.createElement('style'); st.id = 'hk-sk-css'; st.textContent = '@keyframes hksk{0%{opacity:.55}50%{opacity:1}100%{opacity:.55}}.hk-sk{animation:hksk 1.1s ease-in-out infinite}.hk-sk div{background:#e9e1d0;border-radius:10px;margin:0 0 10px}'; document.head.appendChild(st); } var h = '<div class="hk-sk">'; if (tabs) { h += '<div style="height:44px"></div><div style="height:38px;background:#0b2a5b"></div>'; } else { h += '<div style="height:92px;background:#0b2a5b"></div><div style="height:44px"></div>'; } for (var i = 0; i < n; i++) { h += '<div style="height:' + (tabs ? 46 : 150) + 'px;background:#fff;border:1px solid #e3d9c2"></div>'; } return h + '</div>'; }
    function hkRetry(fn, n) { return fn().catch(function (e) { if (n <= 0) { throw e; } return new Promise(function (r) { setTimeout(r, 900); }).then(function () { return hkRetry(fn, n - 1); }); }); }
    function hkPool(fns, n) { var res = new Array(fns.length), i = 0; function next() { if (i >= fns.length) { return Promise.resolve(); } if (window.HKPAUSE && Date.now() < window.HKPAUSE) { return new Promise(function (r) { setTimeout(r, 250); }).then(next); } /* HKFH401 */ var k = i++; return fns[k]().then(function (x) { res[k] = x; return next(); }); } var w = []; for (var j = 0; j < n; j++) { w.push(next()); } return Promise.all(w).then(function () { return res; }); }
    function hkFetchAll() { return Promise.all([
                (function allPk() { /* HKALL74: every open package, not only the first 200 */ var q = function (off) { return hkRetry(function () { return Espo.Ajax.getRequest('CPackage', {maxSize: 200, offset: off, orderBy: 'departureDate', order: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Opened'}]}); }, 2); }; return q(0).then(function (x) { var all = x.list || [], tot = x.total || 0, ps = []; for (var o = 200; o < tot; o += 200) { ps.push((function (o) { return function () { return q(o); }; })(o)); } return hkPool(ps, 3).then(function (rs) { rs.forEach(function (y) { all = all.concat(y.list || []); }); return {list: all, total: tot}; }); }); })(),
                (function allLots() { /* HKFAST105: first page tells the total, then every other page is asked at the same time instead of one after the other */ var q = function (off) { return hkRetry(function () { return Espo.Ajax.getRequest('CPackageLot', {maxSize: 200, offset: off, orderBy: 'createdAt', order: 'asc'}); }, 2); }; return q(0).then(function (x) { var all = x.list || [], tot = x.total || 0, ps = []; for (var o = 200; o < tot; o += 200) { ps.push((function (o) { return function () { return q(o); }; })(o)); } return hkPool(ps, 3).then(function (rs) { rs.forEach(function (y) { all = all.concat(y.list || []); }); return {list: all}; }); }); })(),
                hkRetry(function () { return Espo.Ajax.getRequest('CFlight', {maxSize: 200, select: 'id,logoId,name,code'}); }, 2),
                Espo.Ajax.getRequest('UmrahPlan/Data').catch(function () { return {}; })
            ]); }
    window.hkPkPrefetch = function () { var G = window.HKPK = window.HKPK || {}; if (!G.p || (Date.now() - (G.t || 0)) > 60000) { var p = G.p = hkFetchAll(); G.t = Date.now(); p.then(function (r) { G.r = r; }, function () { if (G.p === p) { G.p = null; } }); } return G.p; };
    var LGK = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgcm9sZT0iaW1nIiBhcmlhLWxhYmVsPSJLYWFiYSI+CiAgPGRlZnM+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImtsIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMCI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMmIyYjJlIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTExMTEzIi8+PC9saW5lYXJHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ia3IiIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIwIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiMxYjFiMWUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwNTA1MDYiLz48L2xpbmVhckdyYWRpZW50PgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJrZyIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2YzZDk4YiIvPjxzdG9wIG9mZnNldD0iLjUiIHN0b3AtY29sb3I9IiNkOWIyNWYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNhOTdjMmEiLz48L2xpbmVhckdyYWRpZW50PgogIDwvZGVmcz4KICA8ZWxsaXBzZSBjeD0iNTEiIGN5PSI4NiIgcng9IjQyIiByeT0iNCIgZmlsbD0iIzAwMCIgb3BhY2l0eT0iLjE2Ii8+CiAgPHBvbHlnb24gcG9pbnRzPSIxMiwzMCA1MiwzOCA1Miw4OCAxMiw4MCIgZmlsbD0idXJsKCNrbCkiLz4KICA8cG9seWdvbiBwb2ludHM9IjUyLDM4IDkwLDI4IDkwLDc2IDUyLDg4IiBmaWxsPSJ1cmwoI2tyKSIvPgogIDxwb2x5Z29uIHBvaW50cz0iMTIsMzAgNTAsMjIgOTAsMjggNTIsMzgiIGZpbGw9IiMzYTNhM2YiLz4KICA8cG9seWdvbiBwb2ludHM9IjEyLDQwIDUyLDQ4IDUyLDU3IDEyLDQ5IiBmaWxsPSJ1cmwoI2tnKSIvPgogIDxwb2x5Z29uIHBvaW50cz0iNTIsNDggOTAsMzggOTAsNDcgNTIsNTciIGZpbGw9InVybCgja2cpIiBvcGFjaXR5PSIuOSIvPgogIDxnIHN0cm9rZT0iI2Q5YjI1ZiIgc3Ryb2tlLXdpZHRoPSIuNyIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iLjg1Ij4KICAgIDxwb2x5bGluZSBwb2ludHM9IjEyLDQ0LjUgNTIsNTIuNSA5MCw0Mi41Ii8+CiAgPC9nPgogIDxnIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4wNyIgc3Ryb2tlLXdpZHRoPSIuNiI+CiAgICA8bGluZSB4MT0iMjIiIHkxPSI1MCIgeDI9IjIyIiB5Mj0iODIiLz48bGluZSB4MT0iMzIiIHkxPSI1MiIgeDI9IjMyIiB5Mj0iODQiLz48bGluZSB4MT0iNDIiIHkxPSI1NCIgeDI9IjQyIiB5Mj0iODYiLz4KICAgIDxsaW5lIHgxPSI2MiIgeTE9IjU4IiB4Mj0iNjIiIHkyPSI4NSIvPjxsaW5lIHgxPSI3MiIgeTE9IjU1IiB4Mj0iNzIiIHkyPSI4MiIvPjxsaW5lIHgxPSI4MiIgeTE9IjUyIiB4Mj0iODIiIHkyPSI3OSIvPgogIDwvZz4KICA8cG9seWdvbiBwb2ludHM9IjY0LDY2LjUgNzYsNjMuNSA3Niw3OCA2NCw4MS41IiBmaWxsPSJ1cmwoI2tnKSIvPgogIDxwb2x5Z29uIHBvaW50cz0iNjYuNSw2OSA3My41LDY3LjIgNzMuNSw3NiA2Ni41LDc4IiBmaWxsPSIjOGE2NDIwIiBvcGFjaXR5PSIuNTUiLz4KPC9zdmc+Cg==', LGM = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgcm9sZT0iaW1nIiBhcmlhLWxhYmVsPSJHcmVlbiBkb21lIG9mIE1hc2ppZCBhbi1OYWJhd2kiPgogIDxkZWZzPgogICAgPHJhZGlhbEdyYWRpZW50IGlkPSJkZyIgY3g9Ii42MiIgY3k9Ii4zOCIgcj0iLjc1Ij48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNiN2UwNGEiLz48c3RvcCBvZmZzZXQ9Ii4yOCIgc3RvcC1jb2xvcj0iIzNmYWUzZiIvPjxzdG9wIG9mZnNldD0iLjciIHN0b3AtY29sb3I9IiMxYjdkMmUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwZTVhMjIiLz48L3JhZGlhbEdyYWRpZW50PgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJkZCIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzJhOWEzYyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBlNWEyMiIvPjwvbGluZWFyR3JhZGllbnQ+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImRnb2xkIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZjNkOThiIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjYjg4NjJkIi8+PC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPGVsbGlwc2UgY3g9IjUwIiBjeT0iOTMiIHJ4PSI0MCIgcnk9IjMuNSIgZmlsbD0iIzAwMCIgb3BhY2l0eT0iLjE2Ii8+CiAgPHJlY3QgeD0iNDkiIHk9IjUiIHdpZHRoPSIyIiBoZWlnaHQ9IjE0IiBmaWxsPSJ1cmwoI2Rnb2xkKSIvPgogIDxjaXJjbGUgY3g9IjUwIiBjeT0iNiIgcj0iMyIgZmlsbD0idXJsKCNkZ29sZCkiLz4KICA8cGF0aCBkPSJNMTkgNzAgQzE5IDQyIDM0IDI2IDUwIDE5IEM2NiAyNiA4MSA0MiA4MSA3MCBaIiBmaWxsPSJ1cmwoI2RnKSIvPgogIDxwYXRoIGQ9Ik0zMCA2NiBDMzEgNDggNDAgMzYgNTAgMjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xOCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KICA8ZyBzdHJva2U9IiMwZTVhMjIiIHN0cm9rZS1vcGFjaXR5PSIuMzUiIHN0cm9rZS13aWR0aD0iLjciIGZpbGw9Im5vbmUiPgogICAgPHBhdGggZD0iTTUwIDE5IEM0MiAzNCAzOCA1MiAzOCA3MCIvPjxwYXRoIGQ9Ik01MCAxOSBDNTggMzQgNjIgNTIgNjIgNzAiLz4KICAgIDxwYXRoIGQ9Ik01MCAxOSBDMzYgMzYgMjggNTQgMjggNzAiLz48cGF0aCBkPSJNNTAgMTkgQzY0IDM2IDcyIDU0IDcyIDcwIi8+CiAgPC9nPgogIDxyZWN0IHg9IjE1IiB5PSI3MCIgd2lkdGg9IjcwIiBoZWlnaHQ9IjQiIGZpbGw9InVybCgjZGdvbGQpIi8+CiAgPHJlY3QgeD0iMTciIHk9Ijc0IiB3aWR0aD0iNjYiIGhlaWdodD0iMTIiIGZpbGw9InVybCgjZGQpIi8+CiAgPGcgZmlsbD0iIzBlNWEyMiIgb3BhY2l0eT0iLjQ1Ij4KICAgIDxyZWN0IHg9IjI0IiB5PSI3NyIgd2lkdGg9IjYiIGhlaWdodD0iNyIgcng9IjMiLz48cmVjdCB4PSIzNiIgeT0iNzciIHdpZHRoPSI2IiBoZWlnaHQ9IjciIHJ4PSIzIi8+PHJlY3QgeD0iNDciIHk9Ijc3IiB3aWR0aD0iNiIgaGVpZ2h0PSI3IiByeD0iMyIvPjxyZWN0IHg9IjU4IiB5PSI3NyIgd2lkdGg9IjYiIGhlaWdodD0iNyIgcng9IjMiLz48cmVjdCB4PSI3MCIgeT0iNzciIHdpZHRoPSI2IiBoZWlnaHQ9IjciIHJ4PSIzIi8+CiAgPC9nPgogIDxyZWN0IHg9IjEzIiB5PSI4NiIgd2lkdGg9Ijc0IiBoZWlnaHQ9IjQiIHJ4PSIxIiBmaWxsPSJ1cmwoI2Rnb2xkKSIvPgo8L3N2Zz4K';
    function lg(t) { return '<img class="lg" alt="" src="' + (t === 'md' ? LGM : LGK) + '" style="height:28px;width:auto;object-fit:contain;flex:none;margin-right:8px;vertical-align:middle">'; }
    var COMP = {
        'LANDPREMIUM': {label: 'LAND PREMIUM', area: 'MAKKAH', note: '', m: 1100, walk: 14, dir: 'https://www.google.com/maps/search/?api=1&query=Land+Premium+Hotel+Makkah', ph: [R + 'land-premium/', 1, 11]},
        'WHITELION': {label: 'WHITE LION', area: 'HIJRA ROAD', note: 'AFTER LAND PREMIUM HOTEL', m: 1200, walk: 15, dir: 'https://maps.app.goo.gl/QzjufufVXvM48xzj6', ph: [R + 'white-lion/', 1, 9]},
        'MASARATGOLDEN': {label: 'MASARAT GOLDEN', area: 'IBRAHIM KHALIL ROAD', note: 'INSIDE KUBRI (BRIDGE)', m: 600, walk: 8, dir: 'https://maps.app.goo.gl/k7fwMuCfxFuv3LLk7', ph: [R + 'masarat-golden/', 1, 8]},
        'MASARATKHALIL': {label: 'MASARAT KHALIL', area: 'IBRAHIM KHALIL ROAD', note: 'INSIDE KUBRI (BRIDGE)', m: 750, walk: 10, dir: 'https://maps.app.goo.gl/Xp5Ydw48yzoNsoSF9', ph: [R + 'masarat-khalil/', 1, 8]},
        'NADAHIJRA': {label: 'NADA AL HIJRA', area: 'IBRAHIM KHALIL ROAD', note: 'INSIDE KUBRI (BRIDGE)', m: 750, walk: 10, dir: 'https://maps.app.goo.gl/xp3FgELbJTNcLGGN6', ph: [R + 'masarat-khalil/', 9, 13]},
        'WEDAMSIX': {label: 'WEDAM SIX', area: 'IBRAHIM KHALIL ROAD', note: '', shuttle: true, dir: 'https://maps.app.goo.gl/QYPhh7stvPWbAFXB7', ph: [R + 'wedam-six/', 1, 9]},
        'HAMOUDAALMASI': {label: 'HAMOUDA AL MASI', area: 'MASJID BILAL SIDE', note: '', m: 650, walk: 8, dir: 'https://maps.app.goo.gl/gTV4vaLfPzwzZnWD9', ph: [R + 'hamouda-al-masi/', 1, 9]},
        'HAMOUDANEBRAS12OLDBURJHAKEEM': {label: 'HAMOUDA NEBRAS 1&2', area: 'MASJID BILAL SIDE', note: '', m: 450, walk: 6, dir: 'https://maps.app.goo.gl/Y6vf9WqiVPbu1kG57', ph: [R + 'hamouda-nebras-12/', 1, 9]},
        'HAMOUDANEBRASSILVER': {label: 'HAMOUDA NEBRAS SILVER', area: 'AL MUGHAISILAH AREA', note: '', m: 550, walk: 7, dir: 'https://maps.app.goo.gl/jdFqEedPhZHHaNkGA', ph: null},
        'QADATALDIYAFAH': {label: 'QADAT AL DIYAFAH', area: 'QADAT AL DIYAFAH', note: '', shuttle: true, dir: 'https://maps.app.goo.gl/1nBuzCQPoDooHpMc7', ph: [R + 'qadat-al-diyafah/', 1, 7]}
    };
    var ALIAS = {'QADATALDYAFAH': 'QADATALDIYAFAH', 'NADAALHIJRA': 'NADAHIJRA', 'HAMOUDANEBRAS12': 'HAMOUDANEBRAS12OLDBURJHAKEEM', 'HAMOUDANEBRAS1AND2': 'HAMOUDANEBRAS12OLDBURJHAKEEM'};
    var HCACHE = {};
    function hm(name) {
        var key = String(name || '').trim().toUpperCase();
        if (HCACHE[key] !== undefined) { return HCACHE[key]; }
        var parts = key.replace(/\s*\bOR\s+SIMILAR\b/g, '').replace(/\s*\/?\s*\bSIMILAR\b/g, '').split('/'), comps = [];
        parts.forEach(function (x) { var k = x.replace(/&/g, 'AND').replace(/[^A-Z0-9]/g, ''), c = COMP[ALIAS[k] || k] || COMP[(ALIAS[k] || k).replace(/AND/g, '')]; if (!c && /^HAMOUDANEBRAS12/.test(k)) { c = COMP.HAMOUDANEBRAS12OLDBURJHAKEEM; } if (c && comps.indexOf(c) < 0) { comps.push(c); } });
        if (!comps.length) { HCACHE[key] = null; return null; }
        var m = {area: comps[0].area, note: comps.length > 1 ? '' : comps[0].note, m: comps[0].m, walk: comps[0].walk, shuttle: comps.every(function (c) { return c.shuttle; }), n: 0, groups: [], maps: [], urls: [], names: []};
        comps.forEach(function (c) {
            m.maps.push([c.label, c.dir]);
            if (c.ph) { var f = m.n + 1; for (var k = c.ph[1]; k <= c.ph[2]; k++) { m.urls.push(c.ph[0] + k + '.jpg'); m.n++; } m.groups.push([c.label, f, m.n]); }
        });
        m.many = parts.length > 1 || comps.length > 1;
        m.url = function (k) { var u = m.urls[k - 1] || ''; return /^(https?:)?\//.test(u) ? u : '/' + u; };
        m.dir = m.maps[0][1];
        HCACHE[key] = m; return m;
    }

    return Dep.extend({

        templateContent: '<div class="hk-up"></div>',

        setup: function () { this.q = this.q0(); this.cards = []; },

        defN: function () { var ds = {}, mx = 0; (this.cards || []).forEach(function (g) { ds[g.days] = 1; if (g.days > mx) { mx = g.days; } }); return '18-22'; /* HKFILT233 */ },
        q0: function () { return {text: '', m: '', d: '', s: '', p: 0, h: '', md: '', a: '', n: this.defN(), cd: '', fx: 1, cm: '', city: '', dist: 0, t: '', ns: 0, inf: 0, bag: 0, so: 'd', qk: {}, more: false}; },

        onRemove: function () { window.HKTBAON = false; $('#hk-tba-bar').remove(); $('#hk-grbar').remove(); $('.hkp-ov').remove(); /* HKTBA281: no pop-up is left over the next screen */ },

        /* HKGR309: the group reservation bar, shown when the agent starts a group reservation (list button or the header button of this page) */
        tbaBar: function () {
            window.HKTBAON = false; $('#hk-tba-bar').remove(); $('#hk-grbar').remove();
            var gp = window.HKGRPICK; /* HKGS315: the agent came from the group page to book passengers from the hold */
            if (gp && Date.now() - gp.t < 3600000) {
                $('body').append('<div id="hk-grbar" style="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:1040;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1.5px solid #d9b25f;border-radius:12px;padding:10px 18px;font-weight:700;box-shadow:0 6px 24px rgba(7,29,66,.45);display:flex;gap:14px;align-items:center">BOOK FROM HOLD UR# ' + $('<div>').text(gp.name).html() + ' (' + (parseInt(gp.seats, 10) || 0) + ' seats on hold): choose the same package and a price.<button type="button" data-x style="background:#d9b25f;color:#1a1a1a;border:0;border-radius:8px;padding:5px 14px;font-weight:800;cursor:pointer">Cancel</button></div>');
                $('#hk-grbar [data-x]').on('click', function () { window.HKGRPICK = null; $('#hk-grbar').remove(); });
            }
            if (window.HKTBAMODE && Date.now() - window.HKTBAMODE < 600000) {
                window.HKTBAMODE = 0; window.HKTBAON = true;
                $('body').append('<div id="hk-tba-bar" style="position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:1040;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1.5px solid #d9b25f;border-radius:12px;padding:10px 18px;font-weight:700;box-shadow:0 6px 24px rgba(7,29,66,.45);display:flex;gap:14px;align-items:center">' + (window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000 ? (window.HKTBAADD.mode === 'beds' ? 'UR# ' + window.HKTBAADD.name + ': choose a room of the same package to add beds.' : 'UR# ' + window.HKTBAADD.name + ': choose another hotel or package to add to this UR.') : 'GROUP RESERVATION: Choose the Flight and Reserve # of Seats') + '<button type="button" data-x style="background:#d9b25f;color:#1a1a1a;border:0;border-radius:8px;padding:5px 14px;font-weight:800;cursor:pointer">Cancel</button></div>');
                $('#hk-tba-bar [data-x]').on('click', function () { window.HKTBAADD = null; window.HKTBAON = false; $('#hk-tba-bar').remove(); });
                if (!(window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000)) { /* HKGC393 */
                    var $gb = $('#hk-tba-bar').hide(), $gc = $('<div id="hk-tba-card" style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1050;width:min(480px,92vw);box-sizing:border-box;background:#fff;border:2px solid #d9b25f;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(8,34,68,.4)"><div style="background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:13px 20px;font-weight:700;font-size:16px;letter-spacing:.3px;border-bottom:4px solid #d9b25f;text-align:center">Group Reservation</div><div style="padding:20px 26px 6px;text-align:center;color:#0b2a5b;font-size:14.5px;font-weight:600;line-height:1.5">Choose the Flight and Reserve # of Seats</div><div style="display:flex;justify-content:center;gap:12px;padding:14px 24px 22px"><button type="button" data-gc style="min-width:130px;height:42px;border-radius:21px;background:#fff;border:1.5px solid #c9a646;color:#0b2a5b;font-weight:800;cursor:pointer">Cancel</button><button type="button" data-go style="min-width:130px;height:42px;border-radius:21px;background:linear-gradient(135deg,#f6dc8c,#d9a93f);border:0;color:#3a2600;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(217,169,63,.45)">OK</button></div></div>');
                    $('body').append($gc);
                    $gc.find('[data-go]').on('click', function () { $gc.remove(); /* HKNB398 */ });
                    $gc.find('[data-gc]').on('click', function () { $gc.remove(); window.HKTBAADD = null; window.HKTBAON = false; $gb.remove(); $('.hk-up [data-act="grb"]').removeClass('on'); });
                }
            }
            $('.hk-up [data-act="grb"]').toggleClass('on', !!window.HKTBAON);
        },

        afterRender: function () {
            var self = this; this.css(); /* HKNF362 */ /* HKGM397 */ try { var gob = new MutationObserver(grLook); gob.observe(this.$el[0], {childList: true, subtree: true}); var giv = setInterval(function () { if (!$.contains(document.body, self.$el[0])) { clearInterval(giv); gob.disconnect(); return; } grLook(); }, 400); } catch (er) {} if (!(window.HKPK && window.HKPK.r)) { this.$el.find('.hk-up').html(hkSk(3, false)); } this.load();
            /* HKTBA274: opened from TBA Groups > New TBA Group: the package the agent picks is held as a TBA group */
            /* HKGR309 */ this.tbaBar();
            var hkRj = function (done) { var t = window.__hkRjAt || 0; if (Date.now() - t < 60000) { return; } window.__hkRjAt = Date.now(); try { fetch('?entryPoint=RunJobs', {credentials: 'same-origin', headers: {'X-Requested-With': 'XMLHttpRequest'}}).then(function (r) { return r.json(); }).then(function (j) { if (j && j.released > 0) { window.HKPK = null; if (done) { done(); } } }).catch(function () {}); } catch (e) {} };
            hkRj(function () { self.load(); });
            if (window.__hkLive) { window.__hkLive.watch(self, ['CPackage', 'CPackageLot', 'CPackageBooking', 'CAirGroup'], function () { window.HKPK = null; self.load(); }); }
            /* HKFLT126: when the date changes (midnight) the month and day move on by themselves */
            clearInterval(this._iv); this._day = this.todayIso();
            this._iv = setInterval(function () {
                if (!self.$el || !self.$el[0] || !$.contains(document.body, self.$el[0])) { clearInterval(self._iv); return; }
                var t = self.todayIso(); if (t !== self._day) { self._day = t; if (self.cards && self.cards.length) { self.draw(); } }
            }, 60000);
        },

        css: function () {
            if ($('#hk-up-css').length) { return; }
            $('head').append('<style id="hk-up-css">' +
                '.hk-up{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-up .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}' +
                '.hk-up .hero .dl{margin-top:4px;color:#dbe6fb;font-size:14px;font-weight:600}.hk-up .hk-grb{background:linear-gradient(135deg,#f3d98b,#d9b25f);color:#0b2a5b;border:0;border-radius:12px;padding:6px 20px;font-weight:800;font-size:14px;cursor:pointer;white-space:nowrap}.hk-up .hk-grb:hover{filter:brightness(1.06)}.hk-up .hk-grb.on{background:#fff;color:#0b2a5b;box-shadow:inset 0 0 0 2px #d9b25f}.hk-up .hk-grb i{margin-right:8px}' +
                '.hk-up .dts{display:flex;gap:8px;align-items:stretch;flex-wrap:wrap}.hk-up .cnt.dd b{font-size:15px}.hk-up .cnt.dd{min-width:118px;display:flex;flex-direction:column;justify-content:center}' +
                '.hk-up .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-up .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-up .cnt{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:12px;padding:6px 18px;text-align:center}.hk-up .cnt b{display:block;font-size:22px;color:#f3d98b}.hk-up .cnt small{font-size:11px;letter-spacing:1px}' +
                '.hk-up .fb{display:flex;flex-wrap:nowrap;align-items:center;gap:10px;margin:16px 0}' +
                '.hk-up .fb input,.hk-up .fb select{height:44px;flex:1 1 120px;min-width:90px;border:1px solid #d9dfeb;border-radius:10px;padding:0 12px;background:#fff;font-size:14px;color:#0b2a5b}' +
                '.hk-up .fb .clr{height:44px;flex:0 0 auto;white-space:nowrap;border:0;border-radius:10px;padding:0 16px;font-weight:700;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f;cursor:pointer}' +
                '.pk-leg .pt .dw{display:inline-block;vertical-align:middle;text-align:left}.pk-leg .pt.r .dw{text-align:right}' +
                '.pk-leg .pt .wd{display:block;font-size:10px;font-weight:800;color:#d9a02f;letter-spacing:1px;line-height:1;margin-bottom:2px;text-transform:uppercase}' +
                '.hk-up .mfb{display:flex;gap:10px;align-items:center;margin:14px 0 0;flex-wrap:wrap;text-transform:uppercase}' +
                '.hk-up .mfb .fld{flex:1 1 130px;min-width:120px;position:relative}' +
                '.hk-up .mfb .fld label{position:absolute;top:-7px;left:10px;background:#f3ead9;padding:0 5px;font-size:9px;font-weight:800;color:#6b7690;letter-spacing:.5px;z-index:1;margin:0}' +
                '.hk-up .mfb select,.hk-up .mfb .dd{width:100%;height:44px;border:1px solid #d9dfeb;border-radius:10px;padding:0 24px 0 10px;background:#fff;font:600 12.5px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase;cursor:pointer;text-overflow:ellipsis}' +
                '.hk-up .mfb .has{border-color:#0b2a5b;box-shadow:0 0 0 1px #0b2a5b}' +
                '.hk-up .mfb .dd{padding-right:28px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative}.hk-up .mfb .dd:after{content:"";position:absolute;right:11px;top:17px;width:7px;height:7px;border-right:2px solid #0b2a5b;border-bottom:2px solid #0b2a5b;transform:rotate(45deg)}' +
                '.hk-up .mfb .pp{display:none;position:absolute;z-index:30;top:48px;left:0;min-width:min(400px,92vw);background:#fff;border:1px solid #d9b25f;border-radius:12px;box-shadow:0 14px 30px rgba(11,42,91,.2);padding:6px;max-height:360px;overflow:auto}.hk-up .mfb .pp.open{display:block}.hk-up .mfb .pp.rt{left:auto;right:0}' +
                '.hk-up .ri{display:flex;width:100%;align-items:center;gap:8px;border:0;background:#fff;border-radius:8px;padding:8px 10px;cursor:pointer;font:700 12px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase;text-align:left}.hk-up .ri:hover{background:#f6e7c1}.hk-up .ri.on{background:#0b2a5b;color:#fff}.hk-up .ri[disabled]{opacity:.4;cursor:default}.hk-up .ri .nm{flex:1;min-width:0}.hk-up .ri .ch{min-width:64px;text-align:center;box-sizing:border-box}' +
                '.hk-up .ri .ch{font-size:10px;font-weight:800;background:#f6e7c1;border-radius:6px;padding:2px 7px;white-space:nowrap}.hk-up .ri .ch.sh{background:#f6e7c1}.hk-up .ri .ch.pr{background:#fff;border:1px solid #d9b25f;color:#9a6f12}.hk-up .ri.on .ch{background:#d9b25f;color:#0b2a5b}.hk-up .ri.on .ch.pr{background:#0b2a5b;color:#d9b25f}.hk-up .ri small{color:#6b7690;font-weight:700;min-width:16px;text-align:right}.hk-up .ri.on small{color:#d9b25f}' +
                '.hk-up .mfb .clr{height:44px;flex:0 0 auto;margin-left:6px;white-space:nowrap;border-radius:10px;padding:0 16px;font-weight:700;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f;cursor:pointer;text-transform:uppercase}' +
                '.hk-up .mfb .fld.cf{flex:1.4 1 200px}.hk-up .mfb .dtb{width:100%;min-height:44px;border:1px solid #d9dfeb;border-radius:10px;padding:5px 28px 5px 10px;background:#fff;font:600 13px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase;cursor:pointer;text-align:left;white-space:normal;line-height:1.25;position:relative}.hk-up .mfb .dtb:after{content:"";position:absolute;right:11px;top:50%;margin-top:-6px;width:7px;height:7px;border-right:2px solid #0b2a5b;border-bottom:2px solid #0b2a5b;transform:rotate(45deg)}.hk-up .mfb .dtb.has{border-color:#0b2a5b;box-shadow:0 0 0 1px #0b2a5b}' +
                '.hk-up .cpp{display:none;position:absolute;z-index:30;top:48px;left:0;width:min(520px,92vw);background:#fff;border:1px solid #d9b25f;border-radius:12px;box-shadow:0 14px 30px rgba(11,42,91,.2);padding:10px;text-transform:uppercase}.hk-up .cpp.open{display:block}' +
                '.hk-up .cpp .td{background:#0b2a5b;color:#f3d98b;border-radius:8px;padding:5px 10px;font:700 12px Segoe UI,sans-serif;margin-bottom:8px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}.hk-up .cpp .td b{color:#fff;font-weight:700}' +
                '.hk-up .cpp .ch{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap}.hk-up .cpp .cn{display:flex;align-items:center;gap:8px}.hk-up .cpp .cn b{font-size:14px;font-weight:800;color:#0b2a5b;min-width:130px;text-align:center}.hk-up .cpp .cn button{width:26px;height:26px;border:1px solid #d9b25f;border-radius:8px;background:#fff;color:#0b2a5b;font-weight:800;cursor:pointer;line-height:1;padding:0}' +
                '.hk-up .cpp .tg{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:700;color:#0b2a5b;margin:0;cursor:pointer;height:auto}.hk-up .cpp .tg input{width:16px;height:16px;min-width:16px;accent-color:#0b2a5b;margin:0}.hk-up .cpp .gd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}' +
                '.hk-up .cpp .hd{font-size:9px;font-weight:800;letter-spacing:.03em;color:#b8861c;text-align:center;overflow:hidden}.hk-up .cpp .dy{height:36px;border-radius:7px;border:1px solid #efe6c8;padding:2px 5px;display:flex;flex-direction:column;justify-content:center;cursor:pointer;background:#fffdf7;color:#0b2a5b;line-height:1.15}' +
                '.hk-up .cpp .dy .n{font-size:13px;font-weight:800}.hk-up .cpp .dy .c{font-size:9px;color:#b8861c;font-weight:800}.hk-up .cpp .dy.off{background:transparent;border-color:transparent;color:#b6bcc8;cursor:default}.hk-up .cpp .dy.rg{background:#f7ecc8;border-color:#d9b25f}.hk-up .cpp .dy.sel{background:#0b2a5b;color:#fff;border-color:#0b2a5b}.hk-up .cpp .dy.sel .c{color:#f3d98b}.hk-up .cpp .dy.today{border:2px solid #b8861c;padding:1px 4px}.hk-up .cpp .dy.today.off{color:#0b2a5b}' +
                '.hk-up .cpp .ft{margin-top:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;font:700 12px Segoe UI,sans-serif;color:#0b2a5b;flex-wrap:wrap}.hk-up .cpp .ft button{border:1px solid #d9b25f;background:#fff;color:#0b2a5b;border-radius:8px;padding:4px 12px;font:800 11px Segoe UI,sans-serif;text-transform:uppercase;cursor:pointer}' +
                '.hk-up .mfb .fld .cpp label.tg{position:static;top:auto;left:auto;background:none;padding:0;font-size:11.5px;letter-spacing:0;color:#0b2a5b}' +
                '@media(max-width:760px){.hk-up .cpp .hd{font-size:7.5px}.hk-up .cpp .dy{height:34px;padding:2px 3px}.hk-up .cpp .dy .c{font-size:7.5px}}' +
                '.hk-up .qk{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:14px 0 0;text-transform:uppercase}.hk-up .qk .lab{font-size:10px;font-weight:800;color:#6b7690;margin-right:2px}' +
                '.hk-up .qk .pill{border:1px solid #d9dfeb;background:#fff;color:#0b2a5b;border-radius:999px;padding:5px 12px;font:700 12px Segoe UI,sans-serif;text-transform:uppercase;cursor:pointer}.hk-up .qk .pill:hover{border-color:#d9b25f}.hk-up .qk .pill.on{background:#0b2a5b;color:#fff;border-color:#0b2a5b}' +
                '.hk-up .qk .mbtn{background:none;border:0;color:#0b2a5b;font:800 11px Segoe UI,sans-serif;text-transform:uppercase;cursor:pointer;text-decoration:underline;padding:4px}' +
                '.hk-up .mfm{display:none;grid-template-columns:repeat(4,1fr);gap:14px 10px;background:#fff;border:1px solid #d9dfeb;border-radius:12px;padding:12px;margin:4px 0 8px;text-transform:uppercase}.hk-up .mfm.show{display:grid}.hk-up .mfm .fld{flex:none;min-width:0;position:relative}.hk-up .mfm .fld label{position:absolute;top:-7px;left:10px;padding:0 5px;font-size:9px;font-weight:800;color:#6b7690;letter-spacing:.5px;z-index:1;margin:0;background:#fff;text-transform:uppercase}' +
                '.hk-up .mfm select,.hk-up .mfm input[data-q]{width:100%;height:44px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px;background:#fff;font:600 13px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase}.hk-up .mfm .has{border-color:#0b2a5b;box-shadow:0 0 0 1px #0b2a5b}' +
                '.hk-up .mfm .chk{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700;cursor:pointer;height:44px;margin:0;color:#0b2a5b}.hk-up .mfm .chk input{width:17px;height:17px;min-width:17px;accent-color:#0b2a5b;margin:0}' +
                '.hk-up .msb{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:14px 0 12px;flex-wrap:wrap;text-transform:uppercase}.hk-up .msb .say{font-size:12px;font-weight:700;color:#6b7690}.hk-up .msb .say b{color:#0b2a5b}.hk-up .msb .fld{flex:0 0 190px;position:relative}.hk-up .msb .fld label{position:absolute;top:-7px;left:10px;background:#f3ead9;padding:0 5px;font-size:9px;font-weight:800;color:#6b7690;z-index:1;margin:0}.hk-up .msb select{width:100%;height:34px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px;background:#fff;font:600 12px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase}' +
                '.pk-card .nx{position:absolute;top:0;left:52px;background:#d9a02f;color:#0b2a5b;font:800 9px Segoe UI,sans-serif;letter-spacing:1px;padding:2px 10px;border-radius:0 0 8px 8px;z-index:3}' +
                '.pk-card .rt .hn2{display:block;color:#d9b25f;font-size:9px;font-weight:700;margin-top:2px;text-transform:uppercase}' +
                '#hk-pd .hfo{background:#f6e7c1;border:1px solid #d9b25f;border-radius:10px;padding:7px 12px;margin:8px 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font:700 12px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase}#hk-pd .hfo em{font-style:normal;background:#0b2a5b;color:#fff;border-radius:6px;padding:1px 8px}#hk-pd .hfo button{margin-left:auto;border:0;background:#d9b25f;color:#0b2a5b;border-radius:8px;padding:6px 12px;font:800 11px Segoe UI,sans-serif;cursor:pointer;text-transform:uppercase}' +
                '@media(max-width:760px){.hk-up .mfm{grid-template-columns:1fr 1fr}}' +
                '.pk-card{display:flex;background:#fff;border-left:6px solid #d9b25f;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.12);margin-bottom:16px;overflow:hidden}' +
                '.pk-card .lf{width:190px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;border-right:1px solid #eee6cc;text-align:center}' +
                '.pk-card .lf img{max-width:130px;max-height:54px;object-fit:contain}.pk-card .lf b{font-size:12.5px;color:#0b2a5b}' +
                '.pk-card .md{flex:1;padding:14px 22px;display:flex;flex-direction:column;justify-content:center;gap:10px;min-width:0}' +
                '.pk-leg{display:grid;grid-template-columns:130px 1fr 130px;align-items:center;gap:12px}' +
                '.pk-leg .pt{font-size:16px;font-weight:800;color:#0b2a5b}.pk-leg .pt .c{display:inline-block;background:#e8eefb;border-radius:14px;padding:1px 10px;font-size:12px;margin-right:6px}.pk-leg .pt.r{text-align:right}.pk-leg small{display:block;color:#64748b;font-size:12px;font-weight:500;margin-top:3px}' +
                '.pk-leg .ln{text-align:center;font-size:12px;color:#475569}.pk-leg .ln i{display:block;height:2px;background:#cbd5e1;margin:5px 8px;position:relative}.pk-leg .ln i:before,.pk-leg .ln i:after{content:"";position:absolute;top:-4px;width:9px;height:9px;border-radius:50%;border:2px solid #d9a02f;background:#fff}.pk-leg .ln i:before{left:-8px}.pk-leg .ln i:after{right:-8px}' +
                '.pk-meal{text-align:center;font-size:12px;font-weight:700;color:#0b2a5b;margin-top:6px}.pk-meal svg{fill:#d9a02f;vertical-align:-3px;margin-right:6px}.pk-bag{text-align:center;font-size:12px;font-weight:700;color:#0b2a5b}.pk-bag i{color:#d9a02f;margin-right:5px}' +
                '.pk-card .rt{width:230px;padding:14px 18px;border-left:1px solid #eee6cc;position:relative;display:flex;flex-direction:column;justify-content:center}' +
                '.pk-card .rt small{color:#64748b;font-size:12px}.pk-card .pr{font-size:25px;font-weight:800;color:#b8862d;margin:2px 0}' +
                '.pk-card .sr{font-size:15px;font-weight:800;color:#0b2a5b;margin:-2px 0 2px}.pk-card .dy{position:absolute;top:12px;right:14px;background:#e8eefb;color:#0b2a5b;border-radius:14px;padding:2px 12px;font-size:11px;font-weight:700}' +
                '.pk-card .st{margin:4px 0 10px;font-size:13px;font-weight:700;color:#0b2a5b}.pk-card .st i{color:#d9a02f;margin-right:5px}.pk-card .st .stv{vertical-align:middle;margin-right:7px}' +
                '.pk-card .sd{border:1px solid #d9b25f;border-radius:10px;padding:11px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '.hk-up .em{text-align:center;color:#64748b;padding:50px}' +
                '.pk-card{position:relative}.pk-card .gcd{position:absolute;top:6px;left:10px;z-index:2;min-width:30px;height:30px;padding:0 4px;box-sizing:border-box;border-radius:50%;background:#071d42;color:#f3d98b;border:2px solid #d9b25f;font:800 10px/26px Segoe UI,sans-serif;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.3)}' +
                '#hk-pd{position:fixed;inset:0;z-index:20000;background:rgba(8,20,48,.62);overflow:auto;overscroll-behavior:contain;padding:22px 5vw}' +
                '#hk-pd .bx{max-width:min(1400px,96vw);margin:0 auto;background:#fff;border-radius:16px;border-left:6px solid #d9b25f;padding:16px 18px 10px;box-shadow:0 25px 70px rgba(0,0,0,.45)}' +
                '#hk-pd .bar{display:flex;justify-content:flex-end;gap:10px;margin-bottom:8px}#hk-pd .bar button{border:1px solid #d9b25f;border-radius:8px;padding:6px 16px;font-weight:700;cursor:pointer;background:#fff;color:#0b2a5b}#hk-pd .bar .pp{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '#hk-pd .pk-card{box-shadow:none;border:1px solid #e6dcc0;border-left:6px solid #d9b25f}#hk-pd .sd{display:none}' +
                '#hk-pd .ps{display:flex;align-items:center;gap:12px;margin:14px 0 10px}#hk-pd .ps .t{border:1px solid #c9d6ee;border-radius:14px;padding:3px 14px;font-size:12px;color:#0b2a5b;background:#f3f7ff}#hk-pd .ps .ln{flex:1;height:1px;background:#d9b25f}#hk-pd .ps .ch{background:#0b2a5b;color:#f3d98b;border-radius:4px;padding:4px 10px;font-size:12px;font-weight:700}' +
                '#hk-pd table{width:100%;border-collapse:separate;border-spacing:0 5px}#hk-pd th{font-size:12.5px;padding:10px;text-align:center;background:#0b2a5b;color:#f3d98b}#hk-pd th.h{background:#d9a02f;color:#fff;text-align:left}' +
                '#hk-pd td{background:#f4f8ff;padding:9px 10px;font-size:12px;font-weight:700;color:#0b2a5b;vertical-align:middle}#hk-pd td.p{text-align:center;font-size:14px;background:#fff;border:1px solid #cbd5e1}' +
                '#hk-pd td.hn small{display:block;color:#64748b;font-weight:500;margin-top:2px;font-size:11px}#hk-pd td i{color:#0b2a5b;margin-right:8px;font-size:18px}#hk-pd td i.fa-kaaba{background:linear-gradient(#111 68%,#d9a02f 68%);-webkit-background-clip:text;background-clip:text;color:transparent}#hk-pd td i.fa-mosque{color:#1a8f4c}' +
                '#hk-pd .bk{border:1px solid #d9b25f;border-radius:8px;padding:5px 14px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;line-height:1.2}#hk-pd .bk small{color:#dbe6fb;font-weight:500}' +
                '#hk-pd td.p .sc{display:block;font-size:11px;color:#0b2a5b;font-weight:700}#hk-pd td.p{line-height:1.25}' +
                '#hk-pd .gen{text-align:right;color:#94a3b8;font-size:10.5px;margin-top:6px}' +
                '@media(max-width:900px){.pk-card{flex-direction:column}.pk-card .lf,.pk-card .rt{width:auto;border:0}.pk-leg{grid-template-columns:1fr}}' +
                '@media print{body>*:not(#hk-pd){display:none!important}#hk-pd{position:static;background:#fff;padding:0}#hk-pd .bar{display:none}#hk-pd .bx{box-shadow:none;max-width:none}}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        legs: function (j) { try { return JSON.parse(j || '[]') || []; } catch (e) { return []; } },
        fd: function (d) { if (!d) { return ''; } var p = d.split('-'), m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; return p[2] + ' ' + m[+p[1] - 1]; },
        cell: function (x) { if (!x) { return '-'; } return this.nf(x.pkr) + (x.sar > 0 ? '<small class="sc">+ SAR ' + this.nf(x.sar) + '</small>' : ''); },
        nf: function (n) { return n ? Number(n).toLocaleString('en-US', {maximumFractionDigits: 0}) : '-'; },

        load: function () {
            /* HKFAST105: packages are asked for once, the welcome page can ask in advance, and a page opened again draws at once from what is already here, then refreshes quietly */
            var G = window.HKPK = window.HKPK || {}, self = this, build = function (r) {
                var self = this, lots = {}, logos = {}, booked = {}, now = Date.now();
                (r[3].list || []).forEach(function (b) { if (b.status === 'On Hold' && b.holdExpiry && new Date(b.holdExpiry.replace(' ', 'T') + 'Z').getTime() < now) { return; } booked[b.packageId] = (booked[b.packageId] || 0) + (parseInt(b.seats, 10) || 0); });
                (r[1].list || []).forEach(function (l) { (lots[l.packageId] = lots[l.packageId] || []).push(l); });
                var lbn = {}; (r[2].list || []).forEach(function (f) { if (f.logoId) { logos[f.id] = f.logoId; lbn[String(f.name || '').toUpperCase().trim()] = f.logoId; lbn[String(f.code || '').toUpperCase().trim()] = f.logoId; } });
                var groups = {}, order = [];
                (r[0].list || []).forEach(function (p) {
                    var L = lots[p.id] || []; if (!L.length) { return; }
                    var min = function (k) { var v = null; L.forEach(function (l) { var x = parseFloat(l[k]); if (x > 0 && (v === null || x < v)) { v = x; } }); return v; };
                    var seats = L.reduce(function (a, l) { return a + (parseInt(l.seatsOpened, 10) || 0); }, 0) - (parseInt(p.seatsBooked, 10) || 0);
                    if (seats <= 0) { return; }
                    if (p.agentClosed && self.getUser().isPortal()) { return; } /* HKSW198 */
                    var out = self.legs(p.outbound), inn = p.groupType === 'Return/Two way' ? self.legs(p.inbound) : [];
                    var key = [p.airlineId, out.map(function (l) { return l.flightCode + l.flightNo + l.depDate; }).join(','), inn.map(function (l) { return l.flightCode + l.flightNo + l.depDate; }).join(',')].join('|');
                    var roe = parseFloat(p.roe) || 0, f = function (k) { return parseFloat(p[k]) || 0; };
                    var splitOf = function (price, room, pre) { if (!price) { return null; } var sar = (roe > 0 && !p.umrahKey) ? f(pre + 'Visa') + f(pre + 'Mk' + room) + f(pre + 'Md' + room) + f(pre + 'MkZiarat') + f(pre + 'MdZiarat') : 0, pkr = Math.round((price - sar * roe) * 100) / 100; if (pkr < 0) { pkr = 0; sar = Math.round(price / roe * 100) / 100; } return {pkr: pkr, sar: sar, price: price}; };
                    var opt = {id: p.id, no: p.name || '', code: self.codeOf(p.umrahKey, r[3]), mk: p.makkahHotel || '', md: p.madinahHotel || '', mk2: p.makkahHotel2 || '', mkD: p.makkahDistance || '', mdD: p.madinahDistance || '',
                        mkN: parseInt(p.makkahNights, 10) || 0, mdN: parseInt(p.madinahNights, 10) || 0, mk2N: parseInt(p.makkahNights2, 10) || 0,
                        S: min('adultSharing'), Q: min('adultQuad'), Qn: min('adultQuint'), T: min('adultTriple'), D: min('adultDouble'), cS: min('childSharing'), inf: min('infantPrice'), seats: seats, roe: roe, um: !!p.umrahKey, hs: !!p.agentHideSeats, mm: p.mealMode || 'Automatic'};
                    opt.sp = {S: splitOf(opt.S, 'Sharing', 'adult'), Q: splitOf(opt.Q, 'Quad', 'adult'), Qn: splitOf(opt.Qn, 'Quint', 'adult'), T: splitOf(opt.T, 'Triple', 'adult'), D: splitOf(opt.D, 'Double', 'adult')};
                    if (!groups[key]) { groups[key] = {key: key, p: p, out: out, inn: inn, opts: [], logo: logos[p.airlineId] || lbn[String(p.airlineName || '').toUpperCase().trim()] || '', airline: p.airlineName || ''}; order.push(key); }
                    groups[key].opts.push(opt);
                });
                this.cards = order.map(function (k) {
                    var g = groups[k], all = [];
                    g.opts.forEach(function (o) { [o.S, o.Q, o.T, o.D].forEach(function (v) { if (v) { all.push(v); } }); });
                    var pr = function (o) { var v = [o.S, o.D, o.T, o.Q].filter(function (x) { return x > 0; }); return v.length ? o.S > 0 ? o.S : Math.min.apply(null, v) : 1e12; }, key = function (o) { return String(o.mk || '').toUpperCase().replace(/\s+/g, ' ').trim(); }, low = {};
                    g.opts.forEach(function (o) { var k = key(o); low[k] = Math.min(low[k] === undefined ? 1e12 : low[k], pr(o)); });
                    /* Makkah hotels together, cheapest hotel first; inside a Makkah hotel the cheapest Madinah hotel first */
                    g.opts.sort(function (a, b) { var ka = key(a), kb = key(b); if (ka !== kb) { return low[ka] - low[kb] || (ka < kb ? -1 : 1); } return pr(a) - pr(b) || (String(a.md) < String(b.md) ? -1 : 1); });
                    g.price = all.length ? Math.min.apply(null, all) : null;
                    g.split = null; g.opts.forEach(function (o) { ['S', 'Q', 'T', 'D'].forEach(function (k) { if (o.sp[k] && (!g.split || o.sp[k].price < g.split.price)) { g.split = o.sp[k]; } }); });
                    g.seats = g.opts.every(function (o) { return o.um; }) ? Math.max.apply(null, g.opts.map(function (o) { return o.seats; })) : g.opts.reduce(function (a, o) { return a + o.seats; }, 0);
                    g.hideSeats = self.getUser().isPortal() && g.opts.every(function (o) { return o.hs; }); /* HKSW198 */
                    g.meal = g.opts.some(function (o) { return o.mm === 'Included'; }) || (!g.opts.some(function (o) { return o.mm === 'Not included'; }) && /jinnah/i.test(g.airline || ''));
                    var f = g.out[0] || {}, last = g.out[g.out.length - 1] || {}, i0 = g.inn[0] || {};
                    var nights = Math.max.apply(null, g.opts.map(function (o) { return o.mkN + o.mdN + o.mk2N; }));
                    var days = nights + 1;
                    if (g.inn.length && (last.arrDate || last.depDate) && i0.depDate) { days = Math.round((new Date(i0.depDate) - new Date(last.arrDate || last.depDate)) / 86400000) + 1; }
                    g.days = days;
                    g.dep = f.depDate || '';
                    var sec = function (a) { var c = []; a.forEach(function (l) { if (!c.length || c[c.length - 1] !== l.depCode) { c.push(l.depCode); } c.push(l.destCode); }); return c.join('-'); };
                    g.sector = sec(g.out) + (g.inn.length ? ' / ' + sec(g.inn) : '');
                    g.child = g.opts.map(function (o) { return o.cS; }).filter(Boolean).sort(function (a, b) { return a - b; })[0] || null;
                    g.infant = g.opts.map(function (o) { return o.inf; }).filter(Boolean).sort(function (a, b) { return a - b; })[0] || null;
                    return g;
                });
                if (!this._nInit) { this._nInit = 1; this.q.n = this.defN(); }
                this.draw();
            };
            if (G.r) { G.shown = G.r; build.call(self, G.r); }
            window.hkPkPrefetch().then(function (r) { if (G.shown !== r) { G.shown = r; build.call(self, r); } });
        },

        wday: function (d) { if (!d) { return ''; } var p = d.split('-'); if (p.length < 3) { return ''; } return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()]; },

        dtag: function (d, t) { var w = this.wday(d); return '<span class="dw">' + (w ? '<span class="wd">' + w + '</span>' : '') + this.esc(this.fd(d)) + (t ? '<small>' + this.esc(t) + '</small>' : '') + '</span>'; },

        legBlock: function (legs) {
            var e = this.esc.bind(this); if (!legs.length) { return ''; }
            var a = legs[0], z = legs[legs.length - 1], fl = legs.map(function (l) { return (l.flightCode || '') + ' ' + (l.flightNo || ''); }).join(' + ');
            return '<div class="pk-leg"><div class="pt"><span class="c">' + e(a.depCode) + '</span>' + this.dtag(a.depDate, a.depTime) + '</div>' +
                '<div class="ln">' + e(fl) + '<i></i>' + (legs.length > 1 ? (legs.length - 1) + ' Stop' + (legs.length > 2 ? 's' : '') : 'Non Stop') + '</div>' +
                '<div class="pt r"><span class="c">' + e(z.destCode) + '</span>' + this.dtag(z.arrDate || z.depDate, z.arrTime) + '</div></div>';
        },

        /* Group code as on the Umrah sheet: G<flight group number>-<row> */
        codeOf: function (key, d) {
            try {
                var plan = (d || {}).plan, ids = String(key || '').split('|'); if (!plan || ids.length < 2) { return ''; }
                var gi = -1, g = null; plan.groups.forEach(function (x, i) { if (x.id === ids[0]) { gi = i; g = x; } }); if (gi < 0) { return ''; }
                var m = (g.outDate || '').slice(0, 7), cur = plan.effFrom || '0000-00', books = plan.books || {}, ks = Object.keys(books).sort(), pick = null, b = plan;
                if (ks.length && m && m < cur) { ks.forEach(function (k) { if (k <= m) { pick = k; } }); b = books[pick || ks[0]]; }
                var hot = {}; b.hotels.forEach(function (x) { hot[x.id] = x; });
                var rn = 0, row = 0; (b.combos || []).forEach(function (c) { if (!c.active || !hot[c.mk] || !hot[c.md]) { return; } rn++; if (c.id === ids[1]) { row = rn; } });
                return row ? 'G' + (gi + 1) + '-' + row : '';
            } catch (x) { return ''; }
        },

        gcode: function (g) {
            var c0 = ((g.opts || []).filter(function (o) { return o.code; })[0] || {}).code;
            if (c0) { return '<span class="gcd" title="Group code ' + c0.split('-')[0] + '">' + c0.split('-')[0] + '</span>'; }
            var n = (g.opts || []).map(function (o) { return parseInt(String(o.no || '').replace(/\D/g, ''), 10) || 0; }).filter(Boolean).sort(function (a, b) { return a - b; });
            if (!n.length) { return ''; }
            return '<span class="gcd" title="Group code G' + n[0] + ' - packages ' + n.map(function (x) { return 'PKG-' + ('0000' + x).slice(-5); }).join(', ') + '">G' + n[0] + '</span>';
        },

        cardHtml: function (g, details) {
            var e = this.esc.bind(this), bagO = (g.out[0] || {}).baggage, bagI = (g.inn[0] || {}).baggage;
            var kg = function (v) { return String(v || '').replace(/\s*KG\s*$/i, '').trim(); }; bagO = kg(bagO); bagI = kg(bagI);
            var bag = (bagO ? 'Departure ' + e(bagO) + ' KG' : '') + (bagO && bagI ? ' | ' : '') + (bagI ? 'Arrival ' + e(bagI) + ' KG' : '');
            return '<div class="pk-card">' + (details ? '' : this.gcode(g)) + (g.nx && !details ? '<span class="nx">NEXT DEPARTURE</span>' : '') + '<div class="lf">' + (g.logo ? '<img src="?entryPoint=image&id=' + g.logo + '">' : '') + '<b>' + e(g.airline) + '</b></div>' +
                '<div class="md">' + this.legBlock(g.out) + this.legBlock(g.inn) + (bag ? '<div class="pk-bag"><i class="fas fa-suitcase"></i>' + bag + '</div>' : '') + (g.meal ? '<div class="pk-meal"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M7 2v8a2 2 0 0 0 1.5 1.9V22h2V11.9A2 2 0 0 0 12 10V2h-1.5v6H9.7V2H8.3v6H7.5V2zM17 2c-1.7 0-3 2.2-3 5s1 4.4 2.3 4.9V22h2V2z"/></svg>In-flight Meal Included</div>' : '') + '</div>' +
                '<div class="rt"><span class="dy">' + g.days + ' Days</span><small>' + (g.hnote ? 'From (Your Hotel Choice)' : 'Starting Price') + '</small><div class="pr">PKR. ' + this.nf(g.split ? g.split.pkr : g.price) + '</div>' + (g.split && g.split.sar > 0 ? '<div class="sr">+ SAR ' + this.nf(g.split.sar) + '</div>' : '') + '<small>Per Person</small><div class="st"><svg class="stv" viewBox="112 28 346 532" width="15" height="23" aria-hidden="true"><g id="far-leg-assembly" stroke="#475569" stroke-width="2" stroke-linejoin="round"><path d="M 245,420 L 270,518 L 282,518 L 258,420 Z" fill="#94a3b8"/><path d="M 155,415 L 145,532 L 158,532 L 170,415 Z" fill="#cbd5e1"/><path d="M 135,532 L 166,532 L 168,542 L 133,542 Z" fill="#64748b"/><circle cx="143" cy="530" r="3.5" fill="#334155"/><path d="M 262,516 L 288,516 L 290,524 L 260,524 Z" fill="#64748b"/></g><g id="under-seat-structure"><path d="M 275,515 L 395,525" stroke="#94a3b8" stroke-width="8" stroke-linecap="round"/><path d="M 275,513 L 395,523" stroke="#e2e8f0" stroke-width="2.5" stroke-linecap="round"/><path d="M 152,528 L 352,546" stroke="#94a3b8" stroke-width="9" stroke-linecap="round"/><path d="M 152,526 L 352,544" stroke="#f8fafc" stroke-width="3" stroke-linecap="round"/><path d="M 152,418 L 325,432 L 325,478 C 325,482 321,485 316,485 L 158,468 C 154,468 152,464 152,460 Z" fill="#2d3138" stroke="#1e2228" stroke-width="2"/><path d="M 148,412 L 332,426 L 332,436 L 148,422 Z" fill="#3f4550" stroke="#1e2228" stroke-width="1.5"/></g><g id="far-armrest"><path d="M 225,285 L 245,285 L 245,310 L 225,310 Z" fill="#cbd5e1" stroke="#64748b" stroke-width="1.5"/><path d="M 142,292 C 142,286 148,283 156,283 L 235,282 C 242,282 246,287 246,293 L 246,304 L 142,306 Z" fill="#e8e6df" stroke="#94a3b8" stroke-width="1.5"/><path d="M 178,283 L 235,282 C 240,282 243,284 244,288 L 178,289 Z" fill="#9e6b0b"/><path d="M 138,291 L 158,290 L 158,308 L 138,308 C 135,308 134,305 134,300 C 134,295 135,291 138,291 Z" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/><circle cx="145" cy="299" r="3" fill="#334155"/></g><g id="backrest"><path d="M 278,52 C 280,38 292,32 310,32 L 425,32 C 442,32 452,44 452,65 L 446,340 L 418,355 L 265,330 Z" fill="#ebe9e1" stroke="#94a3b8" stroke-width="2"/><path d="M 432,34 C 446,36 452,48 452,65 L 446,340 L 428,348 L 434,65 C 434,50 430,38 422,33 Z" fill="#dcd9ce"/><path d="M 284,42 L 424,42 C 434,42 438,50 438,62 L 426,338 L 262,325 Z" fill="#524632"/><path d="M 280,126 C 282,118 290,114 300,114 L 414,114 C 424,114 430,120 429,130 L 408,332 C 407,340 400,344 390,344 L 242,336 C 234,335 230,328 232,318 Z" fill="#d4a024" stroke="#7a5610" stroke-width="2"/><path d="M 418,116 C 426,118 430,124 429,132 L 408,332 C 407,338 403,342 397,343 L 416,336 C 423,334 426,328 427,320 L 442,148 C 443,138 436,130 428,128 Z" fill="#b38216" stroke="#6e4d0c" stroke-width="1.5"/><path d="M 326,115 L 288,338" stroke="#7a5610" stroke-width="1.5" opacity="0.75"/><path d="M 378,115 L 348,341" stroke="#7a5610" stroke-width="1.5" opacity="0.75"/><g id="headrest"><path d="M 284,46 C 285,39 292,36 302,36 L 420,36 C 429,36 435,41 434,50 L 430,116 L 276,116 Z" fill="#d4a024" stroke="#7a5610" stroke-width="1.8"/><rect x="284" y="42" width="136" height="64" rx="16" ry="16" fill="#d4a024" stroke="#7a5610" stroke-width="2"/><path d="M 404,42 C 414,42 420,49 420,58 L 420,90 C 420,99 414,106 404,106 L 396,106 C 404,106 408,99 408,90 L 408,58 C 408,49 404,42 396,42 Z" fill="#ba8818"/><rect x="318" y="41" width="60" height="66" rx="4" ry="4" fill="#9e6b0b" stroke="#6b4604" stroke-width="1.5"/><path d="M 324,41 L 328,36 L 374,36 L 372,41 Z" fill="#6b4604"/></g></g><g id="seat-cushion"><path d="M 234,326 L 402,336 L 368,402 C 364,408 356,410 346,410 L 130,392 C 118,391 114,382 118,370 C 122,356 132,348 148,346 Z" fill="#d4a024" stroke="#7a5610" stroke-width="2"/><path d="M 118,372 C 114,384 116,404 126,410 L 348,428 C 358,428 364,420 366,408 L 368,400 C 364,407 356,410 346,410 L 130,392 C 121,391 117,383 118,372 Z" fill="#ba8818" stroke="#6e4d0c" stroke-width="1.8"/><path d="M 215,342 L 385,352" stroke="#7a5610" stroke-width="1.2" opacity="0.6"/></g><g id="near-side-assembly"><path d="M 342,428 L 402,422 L 452,352" fill="none" stroke="#94a3b8" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M 342,428 L 402,422 L 452,352" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M 332,418 L 396,412 L 448,342 C 452,336 452,326 444,322 L 424,316 L 392,388 L 332,394 Z" fill="#ebe9e1" stroke="#94a3b8" stroke-width="2" stroke-linejoin="round"/><path d="M 332,394 L 362,392 L 360,545 C 360,552 354,556 346,555 C 338,554 334,548 334,540 Z" fill="#ebe9e1" stroke="#94a3b8" stroke-width="2"/><path d="M 362,392 L 372,396 L 368,546 C 368,552 362,555 354,555 L 360,545 Z" fill="#d6d3c7" stroke="#94a3b8" stroke-width="1.5"/><circle cx="348" cy="544" r="4" fill="#64748b" stroke="#334155" stroke-width="1.5"/><path d="M 398,415 L 385,522 L 396,522 L 410,408 Z" fill="#cbd5e1" stroke="#475569" stroke-width="1.8"/></g><g id="near-armrest"><ellipse cx="430" cy="312" rx="14" ry="18" fill="#ebe9e1" stroke="#94a3b8" stroke-width="2"/><circle cx="431" cy="312" r="5" fill="#94a3b8" stroke="#475569" stroke-width="1.5"/><path d="M 340,308 C 340,301 346,297 355,297 L 426,297 C 434,297 438,303 438,311 L 434,322 L 340,324 Z" fill="#ebe9e1" stroke="#94a3b8" stroke-width="2"/><path d="M 340,320 L 434,318 L 432,325 L 342,327 Z" fill="#d6d3c7"/><path d="M 374,297 L 428,297 C 434,297 438,300 438,305 L 374,306 Z" fill="#9e6b0b" stroke="#6b4604" stroke-width="1.5"/><path d="M 336,307 L 366,306 L 366,326 L 336,326 C 332,326 331,322 331,316 C 331,311 332,307 336,307 Z" fill="#cbd5e1" stroke="#64748b" stroke-width="1.8"/><rect x="336" y="311" width="22" height="10" rx="2" fill="#94a3b8"/></g></svg>' + (g.hideSeats ? 'Seats available' : g.seats + ' seat' + (g.seats === 1 ? '' : 's')) + '</div>' +
                '<button class="sd" data-k="' + e(g.key) + '">View Options & Prices' + (g.hnote ? '<span class="hn2">' + e(g.hnote) + '</span>' : '') + '</button></div></div>';
        },

        todayIso: function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },

        addDays: function (iso, n) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)).toISOString().slice(0, 10); },
        fpd: function (d) { /* HKPIPE239 Monday | 28 December 2026 */ if (!d) { return ''; } var p = String(d).split('-'); if (p.length < 3) { return String(d); } return this.wday(d) + ' | ' + p[2].slice(0, 2) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+p[1] - 1] + ' ' + p[0]; },
        wday: function (d) { if (!d) { return ''; } var p = d.split('-'); return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()]; },
        hkey: function (n) { return String(n || '').toUpperCase().replace(/\s+/g, ' ').trim(); },
        omet: function (o) { var h = hm(o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk); return {sh: !!(h && h.shuttle), m: (h && h.m) || 0}; },
        oprice: function (o) { var v = [o.S, o.Q, o.T, o.D].filter(function (x) { return x > 0; }); return v.length ? Math.min.apply(null, v) : 0; },
        rowOn: function () { var q = this.q; return !!(q.h || q.md || q.dist || q.qk.shuttle || q.qk.near); },
        rowOk: function (o, skipH) {
            var q = this.q, mt = this.omet(o);
            if (!skipH && q.h && this.hkey(o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk) !== q.h) { return false; }
            if (q.md && this.hkey(o.md) !== q.md) { return false; }
            if (q.qk.shuttle && !mt.sh) { return false; }
            if (q.qk.near && (mt.sh || !mt.m || mt.m > 700)) { return false; }
            if (q.dist && (mt.sh || !mt.m || mt.m > q.dist)) { return false; }
            return true;
        },
        gprice: function (g) {
            var self = this; if (!this.rowOn()) { return g.price || 1e12; }
            var v = g.opts.filter(function (o) { return self.rowOk(o); }).map(function (o) { return self.oprice(o); }).filter(Boolean);
            return v.length ? Math.min.apply(null, v) : 1e12;
        },
        sk: function (g) { var a = g.out[0] || {}, z = g.out[g.out.length - 1] || {}; return (a.depCode || '') + '-' + (z.destCode || ''); },

        passes: function (g, skip) {
            var q = this.q, self = this, today = this.todayIso();
            if (!this.showPast && g.dep && g.dep < today) { return false; }
            if (skip !== 'm' && q.m && (g.dep || '').slice(0, 7) !== q.m) { return false; }
            if (skip !== 'd' && skip !== 'm' && q.d && g.dep !== q.d) { return false; }
            if (skip !== 's' && q.s && this.sk(g) !== q.s) { return false; }
            if (skip !== 'p' && q.p && this.gprice(g) > q.p) { return false; }
            if (skip !== 'c' && q.cd) { var lo = q.fx ? this.addDays(q.cd, -2) : q.cd, hi = q.fx ? this.addDays(q.cd, 2) : q.cd; if (g.dep < lo || g.dep > hi) { return false; } }
            if (skip !== 'city' && q.city && String((g.out[0] || {}).depCode || '').split('-')[0] !== q.city) { return false; } /* HKCITY240 */
            if (q.qk.soon && g.dep > this.addDays(today, 14)) { return false; }
            if (q.qk.few && g.seats > 10) { return false; }
            if (q.qk.meal && !g.meal) { return false; }
            if (q.a && g.airline !== q.a) { return false; }
            if (q.n) { var rg = ({'18-22': [18, 22], '14-17': [14, 17], '28-29': [28, 29]})[q.n]; if (rg && (g.days < rg[0] || g.days > rg[1])) { return false; } }
            if (q.t) { var h = parseInt(String((g.out[0] || {}).depTime || '').split(':')[0], 10); if (isNaN(h)) { return false; } var bk = h >= 5 && h < 12 ? 'm' : (h >= 12 && h < 18 ? 'e' : 'n'); if (bk !== q.t) { return false; } }
            if (q.ns && (g.out.length > 1 || g.inn.length > 1)) { return false; }
            if (q.inf && !g.infant) { return false; }
            if (q.bag && (parseInt(String((g.out[0] || {}).baggage || ''), 10) || 0) < 30) { return false; }
            if (skip !== 'h') { if (!g.opts.some(function (o) { return self.rowOk(o); })) { return false; } }
            else if (!g.opts.some(function (o) { return self.rowOk(o, 1); })) { return false; }
            if (q.text) {
                var hay = (g.airline + ' ' + g.sector + ' ' + g.days + ' days day ' + g.days + 'd ' + g.out.concat(g.inn).map(function (l) { return (l.flightCode || '') + (l.flightNo || '') + ' ' + (l.flightCode || '') + ' ' + (l.flightNo || ''); }).join(' ') + ' ' + g.opts.map(function (o) { return o.mk + ' ' + o.md; }).join(' ')).toLowerCase();
                if (hay.indexOf(q.text.toLowerCase()) < 0) { return false; }
            }
            return true;
        },

        CITY: {ISB: 'Islamabad', KHI: 'Karachi', LHE: 'Lahore', PEW: 'Peshawar', MUX: 'Multan', SKT: 'Sialkot', UET: 'Quetta', FSD: 'Faisalabad', LYP: 'Faisalabad', DXB: 'Dubai', SHJ: 'Sharjah', AUH: 'Abu Dhabi', DOH: 'Doha', JED: 'Jeddah', MED: 'Madinah', RUH: 'Riyadh', DMM: 'Dammam', KWI: 'Kuwait', BAH: 'Bahrain', MCT: 'Muscat', IST: 'Istanbul', SKZ: 'Sukkur', GWD: 'Gwadar', RYK: 'Rahim Yar Khan', BHV: 'Bahawalpur'},
        cityName: function (k) { var self = this; return String(k).split('-').map(function (c) { return (self.CITY[c] || c) + ' (' + c + ')'; }).join(' - '); },

        filterHtml: function (list) {
            var self = this, e = this.esc.bind(this), q = this.q, MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            var pass = function (skip) { return self.cards.filter(function (g) { return self.passes(g, skip); }); };
            var dl = function (d) { return self.fpd(d); };
            var kk = function (v) { return 'PKR. ' + Math.round(v / 1000) + 'K'; };
            var op = function (v, t, cur, dis) { return '<option value="' + e(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + (dis ? ' disabled' : '') + '>' + e(t) + '</option>'; };
            var sel = function (key, label, inner, on) { return '<div class="fld"><label>' + label + '</label><select data-sel="' + key + '"' + (on ? ' class="has"' : '') + '>' + inner + '</select></div>'; };
            var dd = function (key, label, items, cur, right) {
                var s0 = items.filter(function (i) { return i.v === cur; })[0] || items[0];
                return '<div class="fld"><label>' + label + '</label><button type="button" class="dd' + (cur ? ' has' : '') + '" data-dd="' + key + '">' + e(s0.name) + '</button><div class="pp' + (right ? ' rt' : '') + '">' +
                    items.map(function (i) { return '<button type="button" class="ri' + (i.v === cur ? ' on' : '') + '" data-pick="' + key + '" data-val="' + e(i.v) + '"' + (i.dis ? ' disabled' : '') + '><span class="nm">' + e(i.name) + '</span>' + (i.ch || []).map(function (c) { return '<span class="ch ' + c[1] + '">' + e(c[0]) + '</span>'; }).join('')  + '</button>'; }).join('') + '</div></div>';
            };
            /* month */
            var pm = pass('m'), mo = {}, nxt = ''; pm.forEach(function (g) { var k = (g.dep || '').slice(0, 7); if (k) { mo[k] = (mo[k] || 0) + 1; if (!nxt || g.dep < nxt) { nxt = g.dep; } } });
            var nm = nxt.slice(0, 7), ml = function (k) { return MF[+k.slice(5) - 1] + ' ' + k.slice(0, 4); };
            var mh = op('', q.m ? 'All months' : (nm ? ml(nm) : 'All months'), q.m) + Object.keys(mo).sort().filter(function (k) { return q.m || k !== nm; }).map(function (k) { return op(k, ml(k), q.m); }).join('');
            /* day */
            var pd = pass('d'), dc = {}; pd.forEach(function (g) { if (g.dep && (!q.m || g.dep.slice(0, 7) === q.m)) { dc[g.dep] = (dc[g.dep] || 0) + 1; } });
            var dk = Object.keys(dc).sort(), nd = dk[0] || '', dh = op('', q.m ? 'Any day of ' + MF[+q.m.slice(5) - 1] : (nd ? dl(nd) + ' (' + dc[nd] + ')' : 'Any day'), q.d);
            if (q.m) { dh += dk.map(function (d) { return op(d, dl(d) + ' (' + dc[d] + ')', q.d); }).join(''); }
            else { var cm = ''; dk.filter(function (d) { return d !== nd; }).forEach(function (d) { var m = d.slice(0, 7); if (m !== cm) { if (cm) { dh += '</optgroup>'; } cm = m; dh += '<optgroup label="' + ml(m) + '">'; } dh += op(d, dl(d) + ' (' + dc[d] + ')', q.d); }); if (cm) { dh += '</optgroup>'; } }
            /* sector with its lowest price */
            var ps = pass('s'), sc = {}, sp = {}, lab = {};
            ps.forEach(function (g) { var k = self.sk(g), a = g.out[0] || {}, z = g.out[g.out.length - 1] || {}; sc[k] = (sc[k] || 0) + 1; lab[k] = (self.CITY[a.depCode] || a.depCode || '') + ' → ' + (z.destCode || ''); var m = self.gprice(g); if (!sp[k] || m < sp[k]) { sp[k] = m; } });
            var sItems = [{v: '', name: 'All sectors'}].concat(Object.keys(sc).sort().map(function (k) { return {v: k, name: lab[k], ch: sp[k] < 1e12 ? [['From ' + kk(sp[k]), 'pr']] : [], cnt: sc[k]}; }));
            /* price */
            var pp = pass('p'), pv = pp.map(function (g) { return self.gprice(g); }).filter(function (v) { return v < 1e12; }).sort(function (a, b) { return a - b; }), th = [];
            if (pv.length) { for (var t = Math.ceil(pv[0] / 50000) * 50000; t < pv[pv.length - 1] + 50000; t += 50000) { th.push(t); } while (th.length > 5) { th.splice(Math.floor(th.length / 2), 1); } }
            if (q.p && th.indexOf(q.p) < 0) { th.push(q.p); th.sort(function (a, b) { return a - b; }); }
            var ph = op(0, 'Any price', q.p) + th.map(function (v) { return op(v, 'Up to PKR. ' + v.toLocaleString('en-US'), q.p); }).join('');
            /* hotel with walking distance and lowest price */
            var ph2 = pass('h'), hot = {}; ph2.forEach(function (g) { var seen = {}; g.opts.forEach(function (o) { var k = self.hkey(o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk); if (!k) { return; } var h = hot[k] || (hot[k] = {name: o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk, mt: self.omet(o), best: 0, cnt: 0}); if (self.rowOk(o, 1)) { var p = self.oprice(o); if (p && (!h.best || p < h.best)) { h.best = p; } } if (!seen[k]) { seen[k] = 1; h.cnt++; } }); });
            var hk = Object.keys(hot).sort(function (a, b) { var x = hot[a].mt, y = hot[b].mt; return (x.sh ? 9e9 : (x.m || 8e9)) - (y.sh ? 9e9 : (y.m || 8e9)) || (a < b ? -1 : 1); });
            var hItems = [{v: '', name: 'All hotels'}].concat(hk.map(function (k) { var h = hot[k], ch = []; if (h.mt.sh) { ch.push(['Shuttle', 'sh']); } else if (h.mt.m) { ch.push([h.mt.m + ' M', '']); } return {v: k, name: h.name, ch: ch, cnt: h.cnt, dis: !h.best}; }));
            /* calendar: package count per departure date, flexible plus or minus 2 days */
            var pc = pass('c'), cc = {}, firstD = ''; pc.forEach(function (g) { if (g.dep) { cc[g.dep] = (cc[g.dep] || 0) + 1; if (!firstD || g.dep < firstD) { firstD = g.dep; } } });
            var today = this.todayIso(), cm = q.cm || (q.cd ? q.cd.slice(0, 7) : '') || today.slice(0, 7);
            var cy = +cm.slice(0, 4), cmo = +cm.slice(5, 7), dim = new Date(Date.UTC(cy, cmo, 0)).getUTCDate(), lead = (new Date(Date.UTC(cy, cmo - 1, 1)).getUTCDay() + 6) % 7;
            var DNF = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], lo = q.cd ? (q.fx ? this.addDays(q.cd, -2) : q.cd) : '', hi = q.cd ? (q.fx ? this.addDays(q.cd, 2) : q.cd) : '';
            var fl = function (d) { return self.fpd(d); }, fs = function (d) { return self.wday(d).slice(0, 3) + ' ' + d.slice(8) + ' ' + MN[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4); }, rng = '';
            if (q.cd && q.fx) { rng = lo.slice(5, 7) === hi.slice(5, 7) ? self.wday(lo) + ' ' + lo.slice(8) + ' to ' + self.wday(hi) + ' ' + hi.slice(8) + ' ' + MF[+hi.slice(5, 7) - 1] : self.wday(lo) + ' ' + lo.slice(8) + ' ' + MF[+lo.slice(5, 7) - 1] + ' to ' + self.wday(hi) + ' ' + hi.slice(8) + ' ' + MF[+hi.slice(5, 7) - 1]; }
            var cal = '<div class="cpp' + (this._co ? ' open' : '') + '"><div class="td"><span>Today</span><b>' + e(fl(today)) + '</b></div><div class="ch"><div class="cn"><button type="button" data-cmv="-1" aria-label="Previous month">&lsaquo;</button><b>' + MF[cmo - 1] + ' ' + cy + '</b><button type="button" data-cmv="1" aria-label="Next month">&rsaquo;</button></div><label class="tg"><input type="checkbox" data-chk="fx"' + (q.fx ? ' checked' : '') + '> Flexible: plus or minus 2 days</label></div><div class="gd">' + DNF.map(function (x) { return '<div class="hd">' + x + '</div>'; }).join('');
            for (var li = 0; li < lead; li++) { cal += '<div class="dy off"></div>'; }
            for (var dn = 1; dn <= dim; dn++) { var iso = cm + '-' + ('0' + dn).slice(-2), cn = cc[iso] || 0, cls = 'dy' + (cn ? '' : ' off') + (iso === today ? ' today' : '') + (cn && lo && iso >= lo && iso <= hi ? ' rg' : '') + (iso === q.cd ? ' sel' : ''); cal += '<div class="' + cls + '"' + (cn || iso === q.cd ? ' data-cd="' + iso + '"' : '') + '><span class="n">' + dn + '</span><span class="c">' + (cn ? cn + ' package' + (cn > 1 ? 's' : '') : (iso === today ? 'Today' : '')) + '</span></div>'; }
            cal += '</div><div class="ft"><span>' + (q.cd ? e(fl(q.cd) + (rng ? ' · ' + rng : '')) + ' · ' + list.length + ' package' + (list.length === 1 ? '' : 's') : 'All upcoming packages') + '</span><button type="button" data-cdclr>Any date</button></div></div>';
            var dtf = '<div class="fld cf"><label>DATE</label><button type="button" class="dtb has" data-calbtn>' + e(fl(q.cd || today) + (q.cd && q.fx ? ' ±2 days' : '')) /* HKFULLDATE232 */ + '</button>' + cal + '</div>';
            /* packages (days) default 21, departing city, airline, hotels */
            var dset = {}; self.cards.forEach(function (g) { dset[g.days] = 1; });
            var dh2 = [['18-22', '18 – 22 days'], ['14-17', '14 – 17 days'], ['28-29', '28 – 29 days'], ['all', 'All durations']].map(function (x) { return op(x[0], x[1], q.n); }).join('');
            var pcty = pass('city'), ct = {}; pcty.forEach(function (g) { var c = String((g.out[0] || {}).depCode || '').split('-')[0]; if (c) { ct[c] = (ct[c] || 0) + 1; } });
            if (q.city && !ct[q.city]) { ct[q.city] = 0; }
            var cth = op('', 'Any city', q.city) + Object.keys(ct).sort().map(function (k) { return op(k, self.cityName(k), q.city); }).join('');
            var as = {}, ac = {}, ms = {}, mdd = {}; self.cards.forEach(function (g) { as[g.airline] = 1; if (!ac[g.airline]) { ac[g.airline] = (g.out[0] || {}).flightCode || ''; } g.opts.forEach(function (o) { if (o.md) { var k0 = self.hkey(o.md); ms[k0] = o.md; if (o.mdD && !mdd[k0]) { mdd[k0] = o.mdD; } } }); });
            var mch = function (k) { var m = hm(ms[k]); if (m) { return m.shuttle ? [['Shuttle', 'sh']] : (m.m ? [[m.m + ' M', '']] : []); } var d = String(mdd[k] || '').trim(); if (!d) { return []; } var n = d.match(/^(\d[\d,.]*)\s*(m|meters?|metres?)?$/i); return [[n ? n[1].replace(/,/g, '') + ' M' : d.toUpperCase(), '']]; };
            hItems[0].name = 'Any hotel'; this._cm = cm;
            var aname = function (k) { return (/^PAKISTAN INTERNATIONAL/.test(k) ? 'PIA' : String(k).replace(/^FLY(DUBAI|NAS)$/i, 'FLY $1').toUpperCase()) + (ac[k] ? ' (' + ac[k] + ')' : ''); }, arank = function (k) { return /^SAUDI/.test(k) ? 0 : (/^PAKISTAN INTERNATIONAL/.test(k) ? 1 : 2); };
            var main = '<div class="mfb">' + dtf + sel('n', 'PACKAGE DURATION', dh2, 0) + sel('city', 'DEPARTING CITY', cth, q.city) + sel('a', 'AIRLINE', op('', 'Any airline', q.a) + Object.keys(as).sort(function (x, y) { return arank(x) - arank(y) || (aname(x) < aname(y) ? -1 : 1); }).map(function (k) { return op(k, aname(k), q.a); }).join(''), q.a) + dd('h', 'MAKKAH HOTEL', hItems, q.h) +
                dd('md', 'MADINAH HOTEL', [{v: '', name: 'Any hotel'}].concat(Object.keys(ms).sort(function (x, y) { var rk = function (k) { var m = hm(ms[k]), mt = (m && m.m) || parseInt(String(mdd[k] || '').replace(/[^\d]/g, ''), 10) || 0, sh = m && m.shuttle; return [/MARKAZIA/i.test(ms[k]) ? 0 : (sh ? 3 : (mt ? 1 : 2)), mt]; }, a = rk(x), b = rk(y); return a[0] - b[0] || a[1] - b[1] || (ms[x] < ms[y] ? -1 : 1); }).map(function (k) { return {v: k, name: ms[k], ch: mch(k)}; })), q.md, true) + '<button class="clr" data-act="clear"><i class="fas fa-times-circle"></i> Clear</button></div>';
            var Q = [['soon', 'Leaving soon'], ['few', 'Few seats left'], ['meal', 'Meal included'], ['shuttle', 'Free shuttle'], ['near', 'Walking distance']];
            var qk = '<div class="qk"><span class="lab">Quick picks</span>' + Q.map(function (x) { return '<button class="pill' + (q.qk[x[0]] ? ' on' : '') + '" data-qk="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<span style="flex:1"></span><button class="mbtn" data-more>' + (q.more ? 'Fewer filters &#9652;' : 'More filters &#9662;') + '</button></div>';
            var more = '<div class="mfm' + (q.more ? ' show' : '') + '">' +
                sel('p', 'PRICE', ph, q.p) +
                sel('dist', 'MAKKAH DISTANCE', op(0, 'Any distance', q.dist) + [300, 500, 700, 1500].map(function (v) { return op(v, 'Up to ' + v.toLocaleString('en-US') + ' M', q.dist); }).join(''), q.dist) +
                sel('t', 'DEPARTURE TIME', op('', 'Any time', q.t) + [['m', 'Morning · 05:00 – 12:00'], ['e', 'Afternoon · 12:00 – 18:00'], ['n', 'Night · 18:00 – 05:00']].map(function (x) { return op(x[0], x[1], q.t); }).join(''), q.t) +
                '<label class="chk"><input type="checkbox" data-chk="ns"' + (q.ns ? ' checked' : '') + '> Non-stop only</label><label class="chk"><input type="checkbox" data-chk="inf"' + (q.inf ? ' checked' : '') + '> Infant price available</label><label class="chk"><input type="checkbox" data-chk="bag"' + (q.bag ? ' checked' : '') + '> Baggage 30 KG or more</label>' +
                '<div class="fld"><label>SEARCH</label><input data-q="text" placeholder="Keyword or days" value="' + e(q.text) + '"></div>' +
                '<label class="chk"><input type="checkbox" data-act="past"' + (this.showPast ? ' checked' : '') + '> Show past</label></div>';
            var bits = []; if (q.m) { bits.push(ml(q.m)); } if (q.d) { bits.push(this.fpd(q.d)); } if (q.s && lab[q.s]) { bits.push(lab[q.s]); } if (q.p) { bits.push('up to ' + kk(q.p)); }
            if (this.rowOn()) { var hb = []; if (q.h && hot[q.h]) { hb.push(hot[q.h].name); } if (q.qk.shuttle) { hb.push('free shuttle'); } if (q.qk.near) { hb.push('walking distance'); } if (q.dist) { hb.push('up to ' + q.dist + ' M'); } if (q.md) { hb.push(ms[q.md] || q.md); } bits.push(hb.join(' · ')); }
            if (q.qk.soon) { bits.push('leaving soon'); } if (q.qk.few) { bits.push('few seats'); } if (q.qk.meal) { bits.push('meal included'); } if (q.a) { bits.push(q.a); } if (q.n) { bits.push(q.n === 'all' ? 'all durations' : q.n.replace('-', ' – ') + ' days'); } if (q.t) { bits.push({m: 'morning', e: 'afternoon', n: 'night'}[q.t] + ' flight'); } if (q.ns) { bits.push('non-stop'); } if (q.inf) { bits.push('infant price'); } if (q.bag) { bits.push('30 KG+'); } if (q.city) { bits.push((self.CITY[q.city] || q.city) + ' departures'); } if (q.cd) { bits.push(q.fx ? 'around ' + q.cd.slice(8) + ' ' + MN[+q.cd.slice(5, 7) - 1] : q.cd.slice(8) + ' ' + MN[+q.cd.slice(5, 7) - 1]); }
            this._hnote = this.rowOn() ? bits.filter(function (b, i) { return i >= (q.m ? 1 : 0) + (q.d ? 1 : 0) + (q.s && lab[q.s] ? 1 : 0) + (q.p ? 1 : 0); })[0] || '' : '';
            var sortSel = '<div class="msb"><div class="say"><b>' + list.length + ' package' + (list.length === 1 ? '' : 's') + '</b>' + (bits.length ? ' · ' + e(bits.join(' · ')) : '') + '</div><div class="fld"><label>SORT BY</label><select data-sel="so">' +
                [['d', 'Soonest first'], ['p', 'Cheapest first'], ['n', 'Nearest to Haram'], ['s', 'Most seats']].map(function (x) { return op(x[0], x[1], q.so); }).join('') + '</select></div></div>';
            return qk + main + more + sortSel;
        },

        draw: function () {
            var self = this, e = this.esc.bind(this), q = this.q;
            var list = this.cards.filter(function (g) { return self.passes(g); });
            var near = function (g) { var v = g.opts.filter(function (o) { return self.rowOk(o); }).map(function (o) { var m = self.omet(o); return m.sh ? 5000 : (m.m || 9999); }); return v.length ? Math.min.apply(null, v) : 9999; };
            list.sort(function (a, b) { if (q.so === 'p') { return self.gprice(a) - self.gprice(b); } if (q.so === 's') { return b.seats - a.seats; } if (q.so === 'n') { return near(a) - near(b); } return a.dep < b.dep ? -1 : (a.dep > b.dep ? 1 : 0); });
            /* HKFAST108: draw the first 30 packages at once and the rest as the page is scrolled */
            var sig = JSON.stringify(q) + (this.showPast ? 1 : 0); if (sig !== this._sig) { this._sig = sig; this.lim = 30; } var lim = this.lim || 30, shown = list.slice(0, lim);
            var fh = this.filterHtml(list), hn = this._hnote || '', cmNow = this._cm || '';
            var h = '<div class="hero"><div><h2>Umrah Packages</h2>' + hkDateLine() + '</div><div class="dts"><button type="button" class="hk-grb" data-act="grb"><i class="fas fa-users"></i> Group Reservation</button><div class="cnt"><b>' + this.cards.filter(function (g) { return self.showPast || !(g.dep && g.dep < self.todayIso()); }).length + '</b><small>LIVE PACKAGES</small></div></div></div>' + fh +
                (list.length ? shown.map(function (g, i) {
                    var g2 = g;
                    if (self.rowOn()) { var best = null, n = 0; g.opts.forEach(function (o) { if (!self.rowOk(o)) { return; } n++; ['S', 'Q', 'T', 'D'].forEach(function (k) { var sp = o.sp[k]; if (sp && (!best || sp.price < best.price)) { best = sp; } }); }); if (best) { g2 = $.extend({}, g, {price: best.price, split: best, hnote: n + ' for ' + hn}); } }
                    if (i === 0 && q.so === 'd' && !q.d) { g2 = $.extend({}, g2, {nx: 1}); }
                    return self.cardHtml(g2, true).replace('<div class="pk-card">', '<div class="pk-card">' + (g2.nx ? '<span class="nx">NEXT DEPARTURE</span>' : ''));
                }).join('') + (list.length > lim ? '<div class="em" data-act="more" style="padding:22px;cursor:pointer;font-weight:700">Showing ' + lim + ' of ' + list.length + ' - scroll or click for more</div>' : '') : '<div class="em">No packages found. Try another month or press Clear.</div>');
            var $r = this.$el.find('.hk-up').html(h);
            var set = function (k, v) {
                if (['p', 'dist'].indexOf(k) > -1) { v = +v || 0; } q[k] = v;
                if (k === 'm' && q.d && q.m && q.d.slice(0, 7) !== q.m) { q.d = ''; }
                if (k === 'd' && q.d) { q.m = q.d.slice(0, 7); }
                self.draw();
            };
            $r.find('select[data-sel]').on('change', function () { set($(this).data('sel'), $(this).val()); });
            $r.find('.dd').on('click', function (ev) { ev.stopPropagation(); self._co = 0; $r.find('.cpp').removeClass('open'); var $p = $(this).next('.pp'), was = $p.hasClass('open'); $r.find('.pp.open').removeClass('open'); if (!was) { $p.addClass('open'); } });
            $r.find('.ri').on('click', function () { if ($(this).prop('disabled')) { return; } set($(this).attr('data-pick'), $(this).attr('data-val')); });
            $(document).off('click.hkdd').on('click.hkdd', function (ev) { if (!$(ev.target).closest('.pp,.dd').length) { $('.hk-up .pp.open').removeClass('open'); } });
            $r.find('[data-qk]').on('click', function () { var k = $(this).attr('data-qk'); if (q.qk[k]) { delete q.qk[k]; } else { q.qk[k] = 1; if (k === 'shuttle') { delete q.qk.near; } if (k === 'near') { delete q.qk.shuttle; } } self.draw(); });
            $r.find('[data-more]').on('click', function () { q.more = !q.more; self.draw(); });
            $r.find('[data-chk]').on('change', function () { q[$(this).attr('data-chk')] = $(this).is(':checked') ? 1 : 0; self.draw(); });
            $r.find('[data-calbtn]').on('click', function (ev) { ev.stopPropagation(); self._co = self._co ? 0 : 1; $r.find('.pp.open').removeClass('open'); $r.find('.cpp').toggleClass('open', !!self._co); });
            $r.find('.cpp').on('click', function (ev) { ev.stopPropagation(); });
            $(document).off('click.hkcal').on('click.hkcal', function (ev) { if (self._co && $.contains(document.documentElement, ev.target) && !$(ev.target).closest('.cpp,.dtb').length) { self._co = 0; $('.hk-up .cpp').removeClass('open'); } });
            $r.find('[data-cd]').on('click', function () { var v = $(this).attr('data-cd'); q.cd = q.cd === v ? '' : v; self._co = 0; self.draw(); });
            $r.find('[data-cdclr]').on('click', function () { q.cd = ''; self._co = 0; self.draw(); });
            $r.find('[data-cmv]').on('click', function () { var c = q.cm || (q.cd ? q.cd.slice(0, 7) : '') || cmNow, p = c.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1 + (+$(this).attr('data-cmv')), 1)); q.cm = d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2); self.draw(); });
            $r.find('input[data-q="text"]').off('change').on('keyup', function (ev) { if (ev.key === 'Enter') { q.text = $(this).val(); self.draw(); } }).on('change', function () { q.text = $(this).val(); self.draw(); });
            $r.find('[data-act="grb"]').toggleClass('on', !!window.HKTBAON).on('click', function () { if (window.HKTBAON) { window.HKTBAADD = null; window.HKTBAON = false; $('#hk-tba-bar').remove(); $(this).removeClass('on'); return; } window.HKTBAADD = null; window.HKTBAMODE = Date.now(); self.tbaBar(); /* HKGR309: start here, no trip to the list and back */ });
            $r.find('[data-act="clear"]').on('click', function () { self.q = self.q0(); self.draw(); });
            $r.find('[data-act="past"]').on('change', function () { self.showPast = $(this).is(':checked'); self.draw(); });
            $r.find('.sd').on('click', function () { self.details($(this).data('k')); });
            var $m = $r.find('[data-act="more"]'); if ($m.length) { var more = function () { self.lim = lim + 60; self.draw(); }; $m.on('click', more); if (window.IntersectionObserver) { var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); more(); } }, {rootMargin: '600px'}); io.observe($m[0]); } }
        },

        HM: {
            'WHITE LION': {area: 'Hijra Road', note: 'After Land Premium Hotel', m: 1200, walk: 15, n: 9, dir: 'https://maps.app.goo.gl/QzjufufVXvM48xzj6', base: 'client/custom/res/hotels/white-lion/'},
            'MASARAT GOLDEN': {area: 'Ibrahim Khalil Road', note: 'Inside Kubri (Bridge)', m: 600, walk: 8, n: 8, dir: 'https://maps.app.goo.gl/k7fwMuCfxFuv3LLk7', base: 'client/custom/res/hotels/masarat-golden/'},
            'MASARAT KHALIL / NADA HIJRA': {area: 'Ibrahim Khalil Road', note: 'Inside Kubri (Bridge)', m: 750, walk: 10, n: 13, groups: [['MASARAT KHALIL', 1, 8], ['NADA AL HIJRA', 9, 13]], maps: [['Khalil', 'https://maps.app.goo.gl/Xp5Ydw48yzoNsoSF9'], ['Nada', 'https://maps.app.goo.gl/xp3FgELbJTNcLGGN6']], dir: 'https://maps.app.goo.gl/Xp5Ydw48yzoNsoSF9', base: 'client/custom/res/hotels/masarat-khalil/'},
            'HAMOUDA AL MASI': {area: 'Masjid Bilal Side', note: '', m: 650, walk: 8, n: 9, dir: 'https://maps.app.goo.gl/gTV4vaLfPzwzZnWD9', base: 'client/custom/res/hotels/hamouda-al-masi/'},
            'HAMOUDA NEBRAS 1&2 (OLD BURJ HAKEEM)': {area: 'Masjid Bilal Side', note: '', m: 450, walk: 6, n: 9, dir: 'https://maps.app.goo.gl/Y6vf9WqiVPbu1kG57', base: 'client/custom/res/hotels/hamouda-nebras-12/'},
            'HAMOUDA NEBRAS SILVER': {area: 'Al Mughaisilah Area', note: '', m: 550, walk: 7, n: 0, dir: 'https://maps.app.goo.gl/jdFqEedPhZHHaNkGA', base: ''},
            'AFFAQ AL MASI / QADAT AL DYAFAH / HAMOUDA NEBRAS GOLDEN': {area: '', note: '', shuttle: true, n: 7, groups: [['QADAT AL DIYAFAH', 1, 7]], maps: [['Qadat', 'https://maps.app.goo.gl/1nBuzCQPoDooHpMc7']], dir: 'https://maps.app.goo.gl/1nBuzCQPoDooHpMc7', base: 'client/custom/res/hotels/qadat-al-diyafah/'},
            'WEDAM SIX': {area: 'Ibrahim Khalil Road', note: '', shuttle: true, n: 9, dir: 'https://maps.app.goo.gl/QYPhh7stvPWbAFXB7', base: 'client/custom/res/hotels/wedam-six/'}
        },

        hmCss: function () {
            if ($('#hk-hm-css').length) { return; }
            $('head').append('<style id="hk-hm-css">' +
                '#hk-pd td.hn .hm{display:flex;gap:10px;align-items:center}#hk-pd td.hn .hm .th{position:relative;flex:0 0 76px;height:56px;border-radius:8px;overflow:hidden;cursor:pointer;border:1px solid #d9b25f}#hk-pd td.hn .hm .th img{width:100%;height:100%;object-fit:cover;display:block}#hk-pd td.hn .hm .th u{position:absolute;left:0;right:0;bottom:0;background:rgba(7,29,66,.85);color:#f3d98b;font:700 9px/14px Segoe UI,sans-serif;text-align:center;text-decoration:none}' +
                '#hk-pd .hmr{display:flex;gap:5px;flex-wrap:wrap;margin:4px 0 2px}#hk-pd .hmr .c{font:700 10px/1 Segoe UI,sans-serif;padding:4px 7px;border-radius:10px;text-decoration:none;white-space:nowrap}#hk-pd .hmr .g{background:#dff5e5;color:#17703a}#hk-pd .hmr .a{background:#fdf1d3;color:#8a5b00}#hk-pd .hmr .r{background:#fde2e2;color:#a12626}#hk-pd .hmr .w{background:#e8eefb;color:#1d3f85}#hk-pd .hmr .k{background:#071d42;color:#f3d98b}#hk-pd .hmr .k i{font-size:11px;margin:0 3px 0 0;color:#f3d98b}' +
                '#hk-pd table{table-layout:fixed}#hk-pd td.hn{vertical-align:middle;padding:10px}#hk-pd td.hn .hm{align-items:flex-start}#hk-pd td.hn .hm .th{margin-top:2px}#hk-pd td.hn .hb{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}' +
                '#hk-pd td.hn .nm{display:flex;align-items:flex-start;gap:6px;min-height:34px;line-height:17px;font-size:13px;font-weight:800;color:#071d42}#hk-pd td.hn .nm span{font-weight:800}#hk-pd .hmr .c.k{font-weight:400}#hk-pd .hmr .c.k i{font-weight:900}#hk-pd td.hn .nm i{flex:0 0 20px;width:20px;margin:0;text-align:center;line-height:16px}#hk-pd td.hn .nm span{flex:1;min-width:0}' +
                '#hk-pd td.hn .hmr{min-height:22px;margin:0;align-items:center}#hk-pd td.hn small{display:flex;flex-direction:column;gap:2px;margin:0}#hk-pd td.hn small .lc{display:block;min-height:30px;line-height:15px}#hk-pd td.hn small .nt{display:block;line-height:15px;font-weight:700;color:#0b2a5b}' +
                                '#hk-pd td.hn .hm .th.pb{position:static;flex:none;width:auto;height:24px;margin:0;border-radius:99px;background:#fff8e6;border:1px solid #d9b25f;color:#0b2a5b;font:800 10.5px/22px Segoe UI,sans-serif;padding:0 9px;display:inline-flex;align-items:center;gap:4px;overflow:visible}#hk-pd td.hn .hm .th.pb .fas{font-size:11px}#hk-pd .hmr .c.pn{width:24px;height:24px;border-radius:50%;padding:0;display:inline-flex;align-items:center;justify-content:center;background:#0b2a5b;color:#f3d98b;font-size:11px}#hk-pd td.hn .nm{min-height:0}#hk-pd td.hn small .lc{min-height:15px}#hk-pd td.hn{padding:6px 8px}' +
                '#hk-pd td.hn .hr1{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}#hk-pd td.hn .hr1 .nm{flex:1;min-width:0}#hk-pd .hic{display:inline-flex;gap:5px;align-items:center;flex:none}#hk-pd .hic .c.pn{width:24px;height:24px;border-radius:50%;padding:0;display:inline-flex;align-items:center;justify-content:center;background:#0b2a5b;color:#f3d98b;font-size:11px;line-height:1}#hk-pd .hic .c.pn i{margin:0;padding:0;line-height:1;display:block;width:auto;text-align:center}#hk-pd td.hn .hb{flex:1;min-width:0}@media print{#hk-pd .hic{display:none}}' +
                '#hk-pd td.pno{text-align:center;vertical-align:middle;background:#fff8e6;border:1px solid #ecd9a6;color:#0b2a5b;font:800 12px Segoe UI,sans-serif;white-space:nowrap}#hk-pd th.pno{text-align:center;white-space:nowrap}' +
                '#hk-pd td.hn{text-transform:uppercase}#hk-pd td.hn .hmr .c{text-transform:uppercase}#hk-pd td.pno b{font-size:13px}#hk-pd table th.h{background:#0b2a5b;color:#f3d98b;text-align:center}#hk-pd table th{text-transform:uppercase}' +
                '#hk-pd td.pno{background:#f3f6fc;border:0}#hk-pd td.pno .gr{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:50%;box-sizing:border-box;background:#071d42;color:#f3d98b;border:2px solid #d9b25f;font:800 11px/1 Segoe UI,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.25)}' +
                '#hk-pd td.hb1{position:relative;padding-left:50px}#hk-pd .gb{position:absolute;top:8px;left:8px;z-index:3;width:42px;height:42px;padding:0;box-sizing:border-box;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;background:#071d42;color:#f3d98b;border:2px solid #d9b25f;font:800 10.5px/1 Segoe UI,sans-serif;letter-spacing:.2px;box-shadow:0 2px 5px rgba(7,29,66,.35)}#hk-pd td.hb1 .hm{padding-left:0}' +
                '#hk-pd td.hn small{display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;gap:0 8px;margin:2px 0 0}#hk-pd td.hn small .lc{display:inline;min-height:0;font-size:10.5px;font-weight:700;color:#64748b}#hk-pd td.hn small .nt{display:inline;font-size:10.5px;font-weight:800;color:#0b2a5b}#hk-pd td.hn small .nt:before{content:"\\00b7";margin-right:8px;color:#94a3b8}#hk-pd td.hn small .lc:empty+.nt:before{content:none}#hk-pd td.hn .hmr{margin:2px 0}' +
                '#hk-pd td.hn .hm .th.nop{background:#eef2f9;cursor:default;border-style:dashed}#hk-pd td.hn .hm .th.nop u{background:none;color:#64748b;top:20px;bottom:auto}@media print{#hk-pd .hmr .k{display:none}}' +
                '#hk-pd td.hn .nm{align-items:flex-start}#hk-pd td.hn .nm span{white-space:nowrap;overflow:hidden;font-size:12.5px;line-height:16px}#hk-pd td.hn .nm span.wr{white-space:normal;overflow:visible;line-height:16px}#hk-pd td.hn .hr1{flex-direction:row;align-items:center;gap:8px}#hk-pd td.hn .hic{align-self:center;margin-left:auto}#hk-pd td.hn .nm i{margin-top:0}' +
                '@property --hka{syntax:"<angle>";initial-value:0deg;inherits:false}#hk-pd .bk{position:relative;isolation:isolate;transition:box-shadow .2s}#hk-pd .bk b{display:block;font-size:14px;color:#fff;line-height:1.1}#hk-pd .bk small{color:#f3d98b!important;font-size:9.5px!important;font-weight:700!important;text-transform:uppercase;letter-spacing:0}#hk-pd .bk::before{content:"";position:absolute;inset:-2px;border-radius:10px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hka),transparent 0deg,transparent 120deg,#d9b25f 170deg,#fff6d0 190deg,transparent 200deg,transparent 300deg,#d9b25f 330deg,#fff 350deg,transparent 360deg);animation:hkrun 4.8s linear infinite}#hk-pd .bk::after{content:"";position:absolute;inset:1px;border-radius:7px;z-index:-1;pointer-events:none;background:linear-gradient(135deg,#0b2a5b,#16438c)}#hk-pd .bk:hover{box-shadow:0 0 12px 2px rgba(243,217,139,.55)}@keyframes hkrun{to{--hka:360deg}}@media(prefers-reduced-motion:reduce){#hk-pd .bk::before{animation:none;background:#d9b25f}}' +

                '#hk-pd td.hn .hs{display:flex;align-items:center;gap:8px;margin-top:3px;padding-left:2px;flex-wrap:wrap}#hk-pd td.hn .hd{border-radius:99px;padding:1px 8px;font-size:10.5px;font-weight:800;text-transform:uppercase;background:#eef3ff;color:#1e4fae}#hk-pd td.hn .hd.g{background:#e3f6ea;color:#1a7a43}#hk-pd td.hn .hd.a{background:#fff4dc;color:#9a6a00}#hk-pd td.hn .hd.r{background:#fde6e6;color:#a32020}#hk-pd td.hn .hn{font-size:10.5px;font-weight:800;color:#0b2a5b}#hk-pd td.hn .hdet.hpic{min-width:0;max-width:none;width:max-content;margin-top:0;padding:6px 8px}#hk-pd td.hn .hdet.hpic::before{content:"";position:absolute;left:0;right:0;top:-10px;height:10px}#hk-pd td.hn .hpic .th.pb{height:26px;font-size:12px;line-height:24px;padding:0 14px;background:#0b2a5b;color:#f3d98b;text-transform:uppercase;letter-spacing:.03em}' +

                '#hk-pd td.p:last-child{padding:4px 5px}#hk-pd .bk{display:block;width:100%;box-sizing:border-box;padding:5px 2px;font-size:13px}#hk-pd .bk small{font-size:11px;white-space:nowrap}' +
                '#hk-pd td.p{padding:4px 5px}#hk-pd .pbk{padding:5px 2px}#hk-pd td.hn .hd,#hk-pd td.hn .hd.g,#hk-pd td.hn .hd.a,#hk-pd td.hn .hd.r,#hk-pd td.hn .hd.w{background:#e8eefb;color:#1e4fae}#hk-pd table td.hn + td.hn{border-left:10px solid #fff;padding-left:16px}#hk-pd table td.hn:first-child{padding-right:14px}#hk-pd table th:nth-child(2){border-left:10px solid #fff}#hk-pd .pbk .sx{display:block;font-size:9px!important;color:#dbe6fb!important;font-weight:600!important;letter-spacing:.04em;margin-top:1px}#hk-pd .pbk small{display:block;white-space:nowrap}' +
                '#hk-pd table td.hn .hr1 .nm{font-weight:600;font-size:12px;line-height:1.25;align-items:center}#hk-pd table td.hn .hr1 .nm span,#hk-pd table td.hn .hr1 .nm span.wr{white-space:normal;overflow:visible;text-overflow:clip;font-size:12px;line-height:1.25;font-weight:600;overflow-wrap:anywhere}#hk-pd table td.hn .hd{width:112px;font-weight:700}#hk-pd table td.hn .hn{font-weight:700;width:50px}#hk-pd table td.hn .hdet.hpic{right:6px}' +
                '#hk-pd table th{position:sticky;top:-22px;z-index:40;box-shadow:0 4px 8px -4px rgba(7,29,66,.55)}#hk-pd table td{padding:3px 8px}#hk-pd table td.hn{padding:4px 10px}#hk-pd table td.p{padding:3px 4px}#hk-pd .bk{padding:3px 4px}#hk-pd table tr.hkn,#hk-pd table tr.hkx{display:none}@media print{#hk-pd table tr.hkx{display:table-row}#hk-pd .hkf,#hk-pd .hkm{display:none!important}}#hk-pd .hkf{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 4px}#hk-pd .hkf button{border:1px solid #d9b25f;border-radius:99px;padding:3px 14px;font:700 11px Segoe UI,sans-serif;background:#fff;color:#0b2a5b;cursor:pointer}#hk-pd .hkf button.on{background:#0b2a5b;color:#f3d98b}#hk-pd .hkf2{display:flex;flex-wrap:nowrap;justify-content:center;gap:5px;margin-top:7px;overflow:hidden}/* HKCHIP235 */#hk-pd table th:nth-child(n+3){background:#0b2a5b;border:1px solid #cfd8ea;box-shadow:0 4px 8px -4px rgba(7,29,66,.55)}#hk-pd table th:nth-child(n+4){border-left:0}/* HKBOX242 */#hk-pd table td.p{padding:6px 7px}#hk-pd table td.p .bk{padding:14px 2px;border-radius:12px}#hk-pd table td.p .bk b{font-size:17px;line-height:1.1}#hk-pd table td.p .bk small{font-size:11px}/* HKBIG243 */#hk-pd table th:nth-child(3){border-left:10px solid #fff;box-shadow:inset 1px 0 0 #cfd8ea,0 4px 8px -4px rgba(7,29,66,.55)}#hk-pd table td.hn + td.p{border-left:10px solid #fff}#hk-pd .hkf2 button{flex:0 1 auto;min-width:0;white-space:nowrap;border:1px solid #f6ecd2;border-radius:8px;padding:3px 9px 3px 7px;font:700 10.5px Segoe UI,sans-serif;background:#f6ecd2;color:#0b2a5b;cursor:pointer;letter-spacing:0;transition:background .15s,box-shadow .15s}#hk-pd .hkf2 button:before{content:\'\';display:inline-block;width:6px;height:6px;border-radius:50%;border:1.5px solid #c9992f;margin-right:6px;vertical-align:1px;box-sizing:content-box}#hk-pd .hkf2 button:hover{background:#fbf3df}#hk-pd .hkf2 button.on{background:#e2b857;border-color:#fbe9b0;box-shadow:0 2px 6px rgba(0,0,0,.35)}#hk-pd .hkf2 button.on:before{background:#0b2a5b;border-color:#0b2a5b}@media print{#hk-pd .hkf2{display:none!important}}#hk-pd .hkm{text-align:center;padding:8px}#hk-pd .hkm button{border:1px solid #d9b25f;border-radius:99px;padding:5px 20px;font:800 12px Segoe UI,sans-serif;background:#0b2a5b;color:#f3d98b;cursor:pointer}' +


                '#hk-pd td.hn .hb{display:flex;align-items:center;gap:10px;position:relative}#hk-pd td.hn .hb .hr1{flex:1 1 auto;min-width:0}#hk-pd td.hn .hs{flex:none;margin:0;padding:0;flex-wrap:nowrap;white-space:nowrap;gap:6px}#hk-pd td.hn .hdet.hpic{left:auto;right:0;top:50%;transform:translateY(-50%);margin:0;padding:3px;border-radius:99px;box-shadow:0 4px 14px rgba(7,29,66,.3);z-index:70}#hk-pd td.hn .hdet.hpic::before{display:none}#hk-pd td.hn .hpic .th.pb{height:24px;line-height:22px;padding:0 12px;font-size:11.5px}#hk-pd td.p:last-child,#hk-pd th:last-child{min-width:92px}#hk-pd .bk{display:block;width:100%;box-sizing:border-box;padding:5px 4px}#hk-pd .bk b{font-size:14px}#hk-pd .bk small{font-size:8px!important;letter-spacing:0;white-space:nowrap}' +
                '#hk-pd{overflow-x:hidden}#hk-pd td.hn{text-align:left;padding:5px 10px}#hk-pd td.hn .hb{flex-direction:row;flex-wrap:nowrap;gap:8px;min-height:26px}#hk-pd td.hn .hr1{flex:1 1 0;min-width:0;justify-content:flex-start}#hk-pd td.hn .hr1 .nm{display:flex;align-items:center;min-width:0;overflow:hidden;text-align:left}#hk-pd td.hn .hr1 .nm i,#hk-pd td.hn .hr1 .nm img{flex:none}#hk-pd td.hn .hr1 .nm span,#hk-pd td.hn .hr1 .nm span.wr{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;display:block}#hk-pd td.hn .hs{gap:6px;justify-content:flex-end}#hk-pd td.hn .hd{width:116px;font-size:10px;box-sizing:border-box;text-align:center;padding:2px 0}#hk-pd td.hn .hn{width:52px;text-align:right}' +


                '#hk-pd td.hn .hb{position:relative}#hk-pd td.hn .hdet{display:none;position:absolute;left:0;top:100%;margin-top:2px;z-index:60;min-width:230px;max-width:340px;background:#fff;border:1.5px solid #d9b25f;border-radius:10px;padding:8px 10px;box-shadow:0 10px 26px rgba(7,29,66,.28)}#hk-pd td.hn .hm:hover .hdet{display:block}#hk-pd td.hn .hdet .hmr{min-height:0;margin:0 0 6px}#hk-pd td.hn .hdet small .lc{min-height:0}#hk-pd td.hn .hm .nm{cursor:default}' +
                '.hm-gr{display:flex;gap:8px;padding:10px 14px;background:#f3f6fc}.hm-gr button{border:1px solid #c9d6ee;background:#fff;color:#0b2a5b;font:700 12px Segoe UI,sans-serif;padding:7px 14px;border-radius:16px;cursor:pointer}.hm-gr button.on{background:#071d42;color:#f3d98b;border-color:#071d42}.hm-ct b{color:#0b2a5b;font-size:14px}.hm-ct{font-size:13px!important}.hm-tb{align-items:center}.hm-gl{flex:0 0 auto;font:700 10px Segoe UI,sans-serif;color:#fff;background:#d9a02f;padding:4px 8px;border-radius:4px;margin:0 2px 0 8px;writing-mode:horizontal-tb;white-space:nowrap}.hm-gl:first-child{margin-left:0}' +
                '.hm-ov{position:fixed;inset:0;background:rgba(7,29,66,.78);z-index:999999;display:flex;align-items:center;justify-content:center}.hm-bx{background:#fff;border-radius:14px;width:min(860px,94vw);max-height:94vh;overflow:auto;border-bottom:5px solid #d9b25f;font-family:Segoe UI,sans-serif}.hm-hd{background:#071d42;color:#f3d98b;padding:12px 18px;display:flex;gap:14px;align-items:center;border-radius:14px 14px 0 0}.hm-hd b{font-size:17px}.hm-hd span{color:#dbe6fb;font-size:12px;flex:1}.hm-x{background:none;border:0;color:#fff;font-size:26px;cursor:pointer}' +
                '.hm-st{position:relative;background:#000;display:flex;align-items:center;justify-content:center;height:min(44vh,380px)}.hm-st img{max-width:100%;max-height:100%}.hm-p,.hm-nx{position:absolute;top:50%;transform:translateY(-50%);background:rgba(7,29,66,.7);color:#fff;border:0;font-size:30px;width:42px;height:62px;cursor:pointer}.hm-p{left:0}.hm-nx{right:0}.hm-ct{text-align:center;font-size:12px;color:#6b7280;padding:6px}' +
                '.hm-tb{display:flex;gap:6px;overflow-x:auto;padding:4px 14px 12px}.hm-tb img{height:54px;border-radius:6px;opacity:.55;cursor:pointer;border:2px solid transparent}.hm-tb img.on{opacity:1;border-color:#d9b25f}.hm-mp{display:block;margin:0 14px 14px;text-align:center;background:#071d42;color:#f3d98b;padding:10px;border-radius:8px;font-weight:700;text-decoration:none}</style>');
        },

        hcell: function (name, name2, nights, d, dist) {
            if (name2) { name = name + ' / ' + name2; }
            var m = hm(name), e = this.esc.bind(this), ic = lg(d === 'md' ? 'md' : 'mk');
            var nm = '<div class="hr1"><b class="nm">' + ic + '<span>' + e(name) + '</span></b></div>';
            if (!m) {
                return '<div class="hm"><div class="hb">' + nm + '<div class="hs">' + (dist ? '<span class="hd w">' + e(dist) + '</span>' : '') + '<span class="hn">' + nights + ' Nights</span></div></div></div>';
            }
            var c = m.shuttle ? 'w' : (m.m <= 700 ? 'g' : (m.m <= 1500 ? 'a' : 'r'));
            var pic = m.n ? '<div class="hdet hpic"><span class="th pb" data-gal="' + e(name) + '"><span class="fas fa-camera"></span>Pics ' + m.n + '</span></div>' : '';
            return '<div class="hm"><div class="hb">' + nm + '<div class="hs"><span class="hd ' + c + '">' + (m.shuttle ? 'Shuttle' : m.m.toLocaleString('en-US') + ' M') + '</span><span class="hn">' + nights + ' Nights</span></div>' + pic + '</div></div>';
        },

        gallery: function (name) {
            var m = hm(name), e = this.esc.bind(this); if (!m || !m.n) { return; } var i = 1;
            $('.hm-ov').remove();
            function gof(k) { var r = null; (m.groups || []).forEach(function (g) { if (k >= g[1] && k <= g[2]) { r = g; } }); return r; }
            var tb = ''; for (var k = 1; k <= m.n; k++) { var g0 = gof(k); if (g0 && g0[1] === k) { tb += '<span class="hm-gl">' + g0[0] + '</span>'; } tb += '<img data-k="' + k + '" src="' + m.url(k) + '">'; }
            var $o = $('<div class="hm-ov"><div class="hm-bx"><div class="hm-hd"><b>' + e(name) + '</b><span>' + (m.shuttle ? 'Shuttle' : m.m + ' M') + '</span><button class="hm-x">&times;</button></div><div class="hm-st"><button class="hm-p">&lsaquo;</button><img><button class="hm-nx">&rsaquo;</button></div><div class="hm-ct"></div><div class="hm-tb">' + tb + '</div>' + '</div></div>').appendTo('body');
            if (m.groups) { $o.find('.hm-st').before('<div class="hm-gr">' + m.groups.map(function (g) { return '<button data-f="' + g[1] + '">' + g[0] + ' (' + (g[2] - g[1] + 1) + ')</button>'; }).join('') + '</div>'); $o.on('click', '.hm-gr button', function () { show(+$(this).data('f')); }); }
            function show(k) { i = (k - 1 + m.n) % m.n + 1; $o.find('.hm-st img').attr('src', m.url(i)); var g1 = gof(i); $o.find('.hm-ct').html(g1 ? '<b>' + g1[0] + '</b> &middot; ' + (i - g1[1] + 1) + ' / ' + (g1[2] - g1[1] + 1) : i + ' / ' + m.n); $o.find('.hm-gr button').removeClass('on').filter(function () { return g1 && +$(this).data('f') === g1[1]; }).addClass('on'); $o.find('.hm-tb img').removeClass('on').filter('[data-k="' + i + '"]').addClass('on'); }
            show(1);
            $(document).off('keydown.hmg').on('keydown.hmg', function (ev) {
                if (!$.contains(document.body, $o[0])) { $(document).off('keydown.hmg'); return; }
                if (ev.key === 'ArrowRight') { show(i + 1); ev.preventDefault(); } else if (ev.key === 'ArrowLeft') { show(i - 1); ev.preventDefault(); } else if (ev.key === 'Escape') { $o.remove(); }
            });
            $o.on('click', '.hm-p', function () { show(i - 1); }).on('click', '.hm-nx', function () { show(i + 1); }).on('click', '.hm-tb img', function () { show(+$(this).data('k')); }).on('click', '.hm-x', function () { $o.remove(); }).on('click', function (ev) { if (ev.target === $o[0]) { $o.remove(); } });
        },

        /* HKTBA275: the Options & Prices screen the agent picked from, with the chosen hotel row and room highlighted, is turned into a PDF (the proof of the held rates) */
        /* HKTBA275: the Options & Prices screen the agent picked from, with the chosen hotel row and room highlighted, is turned into a PDF (the proof of the held rates) */
        tbaSnap: function ($m, $b, L) {
            var rm = String($b.attr('data-room') || ''), pid = String($b.data('b')), self = this;
            var lib = function (u) { /* the page uses RequireJS: a plain library must be loaded with define switched off, one at a time */ window.__hkLibP = window.__hkLibP || {}; return window.__hkLibP[u] || (window.__hkLibP[u] = new Promise(function (ok, no) { var d = window.define, s = document.createElement('script'); window.define = undefined; s.src = u; s.onload = function () { window.define = d; ok(); }; s.onerror = function () { window.define = d; no(); }; document.head.appendChild(s); })); };
            $b.attr('data-hkpick', '1');
            var $c = $m.clone(false); $b.removeAttr('data-hkpick');
            $c.attr('id', 'hk-pd').css({position: 'absolute', left: '-20000px', top: '0', width: '1400px', height: 'auto', maxHeight: 'none', overflow: 'visible', background: '#fff', display: 'block', transform: 'none', zIndex: -1});
            $c.find('.bx').css({maxHeight: 'none', height: 'auto', overflow: 'visible', width: '1400px', margin: 0, boxShadow: 'none'});
            $c.find('.bar, .hkm, .hfo').remove(); $c.find('.hkx').removeClass('hkx');
            var $p = $c.find('[data-hkpick]'), $tr = $p.closest('tr'), names = [];
            $tr.find('td.hn .nm span').each(function () { names.push($(this).text().trim()); });
            $tr.find('.bk').filter(function () { return (L.rooms[$(this).attr('data-room')] || 0) > 0; }).css({outline: '4px solid #b8862d', outlineOffset: '-2px', background: 'linear-gradient(135deg,#d9b25f,#f3d98b)', color: '#0b2a5b'}).find('b,small').css('color', '#0b2a5b');
            $c.find('th').filter(function () { var tx = $(this).text().trim(); return (L.rooms[tx.charAt(0).toUpperCase() + tx.slice(1).toLowerCase()] || 0) > 0; }).css({background: '#d9b25f', color: '#0b2a5b'});
            var at = new Date(), f = function (o) { return at.toLocaleString('en-GB', Object.assign({timeZone: 'Asia/Karachi'}, o)); };
            $c.find('.bx').prepend('<div style="background:#0b2a5b;color:#f3d98b;border:2px solid #d9b25f;border-radius:10px;padding:10px 16px;margin:0 0 10px;font:700 15px Arial,sans-serif;letter-spacing:.3px">SEATS ON HOLD: ' + $('<div>').text(names.join(' + ') + ' \u00b7 ' + L.txt).html() + ' &nbsp;\u00b7&nbsp; ' + f({weekday: 'long'}) + ' | ' + f({day: '2-digit', month: 'long', year: 'numeric'}) + ', ' + f({hour: '2-digit', minute: '2-digit', hour12: false}) + '</div>');
            window.HKTBASNAP = null;
            window.HKTBASNAPP = lib('/client/custom/lib/html2canvas.min.js').then(function () { return lib('/client/custom/lib/jspdf.umd.min.js'); }).then(function () { return new Promise(function (ok) { var n = 0, t = setInterval(function () { if (document.querySelector('[data-tbaname]') || ++n > 40) { clearInterval(t); setTimeout(ok, 250); } }, 100); }); }).then(function () { /* HKTBA278 */
                $('body').append($c);
                $c.find('th').css({position: 'static', boxShadow: 'none', top: 'auto'}); /* sticky headers and scroll boxes are opened up so every row is in the picture */
                $c.find('*').each(function () { var cs = window.getComputedStyle(this); if (/(auto|scroll|hidden)/.test(cs.overflowY) && this.scrollHeight > this.clientHeight + 2) { this.style.overflow = 'visible'; this.style.maxHeight = 'none'; this.style.height = 'auto'; } });
                return window.html2canvas($c[0], {scale: 1.4, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: 1400, windowHeight: $c[0].scrollHeight, height: $c[0].scrollHeight});
            }).then(function (cv) {
                $c.remove();
                var W = 297, ih = cv.height * W / cv.width, img = cv.toDataURL('image/jpeg', 0.88); /* HKTBA301: one page as big as the picture, so the package is read at full width */
                var pdf = new window.jspdf.jsPDF({orientation: ih > W ? 'p' : 'l', unit: 'mm', format: [Math.min(W, ih), Math.max(W, ih)]});
                pdf.addImage(img, 'JPEG', 0, 0, W, ih);
                var u8 = new Uint8Array(pdf.output('arraybuffer')), s = '', i;
                for (i = 0; i < u8.length; i += 8192) { s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); }
                window.HKTBASNAP = {pkg: pid, room: rm, data: 'data:application/pdf;base64,' + btoa(s), t: Date.now()};
            }).catch(function () { $c.remove(); window.HKTBASNAP = null; });
        },

        /* HKTBA284: pop-up asked when a price is picked: step 1 who is travelling (adults, children, infants), step 2 the rooms for those beds */
        /* HKGS315: the agent holds seats on this package: ask whether the passengers are booked from the hold (held rates) or as a new booking (today's rates) */
        grGo: function ($b, closeM, hold) {
            var rm = $b.attr('data-room'), id = $b.data('b');
            window.HKGR = hold ? {id: hold.id, name: hold.name, seats: hold.seats, pkg: String(id), t: Date.now()} : null;
            window.HKROOM = rm ? {id: String(id), room: rm, t: Date.now()} : null;
            window.location.hash = '#CPackageBooking/book/id=' + id; closeM();
        },
        grCheck: function ($m, $b, closeM) {
            var self = this, id = String($b.data('b')), pk = window.HKGRPICK;
            window.HKGR = null;
            if (pk && String(pk.pkg) === id && Date.now() - pk.t < 3600000) { window.HKGRPICK = null; $('#hk-grbar').remove(); self.grGo($b, closeM, pk); return; }
            if (!/\/portal(\/|$)/.test(window.location.pathname)) { self.grGo($b, closeM, null); return; }
            Espo.Ajax.getRequest('CPackageBooking', {maxSize: 20, orderBy: 'createdAt', order: 'asc', select: 'name,seats,tbaName,tbaDeadline,passengers', where: [{type: 'isTrue', attribute: 'tba'}, {type: 'equals', attribute: 'packageId', value: id}, {type: 'equals', attribute: 'stage', value: 'UR'}, {type: 'equals', attribute: 'status', value: 'On Hold'}, {type: 'isFalse', attribute: 'tbaClosed'}]}).then(function (r) {
                var hs = (r.list || []).filter(function (h) { return (parseInt(h.seats, 10) || 0) > 0 && /seatHold/.test(String(h.passengers || '')); });
                if (!hs.length) { self.grGo($b, closeM, null); return; }
                var fd = function (iso) { if (!iso) { return '-'; } var d = new Date(String(iso).replace(' ', 'T') + 'Z'), f = function (o) { return d.toLocaleString('en-GB', Object.assign({timeZone: 'Asia/Karachi'}, o)); }; return f({weekday: 'long'}) + ' | ' + f({day: 'numeric', month: 'long', year: 'numeric'}); };
                if (!$('#hk-ovz').length) { $('head').append('<style id="hk-ovz">.hkp-ov{z-index:20100!important}</style>'); }
                require(['custom:hk-pax3'], function (X) {
                    X.css();
                    X.modal('<h3>You Already Hold Seats On This Package</h3><div class="hkp-act" style="flex-direction:column;align-items:stretch">' +
                        hs.map(function (h, i) { return '<button class="hkp-b" data-h="' + i + '">Book Passengers From This Hold<small style="display:block;font-weight:400">UR# ' + $('<div>').text(h.name).html() + ' &middot; ' + $('<div>').text(h.tbaName || '').html() + ' &middot; ' + (parseInt(h.seats, 10) || 0) + ' Seats Still On Hold &middot; Ends ' + fd(h.tbaDeadline) + '</small></button>'; }).join('') +
                        '<button class="hkp-g" data-new>New Booking At Today\'s Rates</button><button class="hkp-g" data-c>Cancel</button></div>', function ($o, close) {
                        $o.find('[data-h]').on('click', function () { var h = hs[parseInt($(this).attr('data-h'), 10)]; close(); self.grGo($b, closeM, {id: h.id, name: h.name, seats: parseInt(h.seats, 10) || 0}); });
                        $o.find('[data-new]').on('click', function () { close(); self.grGo($b, closeM, null); });
                        $o.find('[data-c]').on('click', function () { close(); });
                    });
                });
            }, function () { self.grGo($b, closeM, null); });
        },

        tbaAsk: function ($m, $b, closeM) {
            var self = this, id = String($b.data('b')), size = {Sharing: 1, Quad: 4, Triple: 3, Double: 2}, found = [];
            $b.closest('tr').find('.bk').each(function () { var r = $(this).attr('data-room'); if (size[r] && found.indexOf(r) < 0) { found.push(r); } });
            var rooms = ['Sharing', 'Quad', 'Triple', 'Double'].filter(function (r) { return found.indexOf(r) > -1; }), st = {step: 1, adult: 0, childWith: 0, childWo: 0, kids: [], infant: 0, rooms: {}, share: '', shares: []}; /* HKTBA292: every sharing bed asks gender or family */ /* HKTBA286: like the Umrah package, a pop-up asks for every child (bed or not) and for the sharing type */
            var pk = function (v) { v = $.trim(v || ''); return v && v !== '-' ? 'PKR ' + v : ''; }, adP = pk($b.find('b').first().text()), chP = '', rmN = String($b.attr('data-room') || '').toUpperCase(); /* HKTBA288: the child pop-up shows the prices like the Umrah package */
            $m.find('.ps .ch').each(function () { var t = $(this).text(); if (/Child Without Bed/i.test(t)) { chP = pk(t.replace(/^[^:]*:/, '')); } });
            try { require(['custom:views/c-package-booking/reserve7'], function () {}); } catch (x) {} /* the hold screen code loads while the pop-ups are answered */
            rooms.forEach(function (r) { st.rooms[r] = 0; });
            if (!$('#hk-ovz').length) { $('head').append('<style id="hk-ovz">.hkp-ov{z-index:20100!important}</style>'); }
            require(['custom:hk-pax3'], function (X) {
                X.css();
                var cap = 0; /* HKTBA293: no more people than the seats of this package */
                (self.cards || []).forEach(function (g) { (g.opts || []).forEach(function (o) { if (String(o.id) === id) { cap = parseInt(o.seats, 10) || 0; } }); });
                var tot = function () { return st.adult + st.childWith + st.childWo + st.infant; }, sn = function () { return st.adult + st.childWith + st.childWo; }; /* HKNS388: an infant has no seat */
                var need = function () { return st.adult + st.childWith; };
                var shT = function () { var g = st.shares.filter(function (x) { return x === 'Gender'; }).length, f = st.shares.length - g; return [g ? g + ' GENDER' : '', f ? f + ' FAMILY' : ''].filter(Boolean).join(' + ') + ' SHARING'; }; /* HKTBA292 */
                var placed = function () { return rooms.reduce(function (a, r) { return a + st.rooms[r] * size[r]; }, 0); };
                var stp = function (k, key, v) { return '<button type="button" class="hkp-g" data-s="' + k + '" data-k="' + key + '" data-d="-1" style="min-width:34px">&minus;</button><b style="display:inline-block;min-width:34px;text-align:center;font-size:16px">' + v + '</b><button type="button" class="hkp-g" data-s="' + k + '" data-k="' + key + '" data-d="1" style="min-width:34px">+</button>'; };
                var row = function (t, sub, ctl) { return '<div style="display:flex;align-items:center;justify-content:space-between;gap:14px;padding:7px 0;border-bottom:1px solid #e8dfc8"><div><b>' + t + '</b><small style="display:block;color:#6b6b6b">' + sub + '</small></div><div style="white-space:nowrap">' + ctl + '</div></div>'; };
                var box = function (t) { return '<div style="margin:10px 0;background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;padding:8px 12px;font-weight:700;color:#7a5200">' + t + '</div>'; };
                X.modal('<div data-tq></div>', function ($o, close) {
                    var paint = function () {
                        var n = need(), p = placed(), h;
                        if (st.step === 1) {
                            h = '<h3>How many seats to hold?</h3>' +
                                row('ADULTS', '12 years and above', stp('p', 'adult', st.adult)) + row('CHILDREN', '2 to 11 years' + '', stp('p', 'child', st.childWith + st.childWo)) + row('INFANTS', 'under 2 years, no seat', stp('p', 'infant', st.infant)) +
                                box('Seats to hold: ' + sn() + (st.infant ? ' <span style="font-weight:400">+ ' + st.infant + (st.infant > 1 ? ' infants' : ' infant') + ' (no seat)</span>' : '') + (tot() > 0 && st.adult < 1 ? '<br><span style="color:#b00020">At least one adult is needed.</span>' : '')) + /* HKGS315 */
                                '<div class="hkp-act"><button class="hkp-g" data-c>Cancel</button><button class="hkp-b hkrl" data-go' + (tot() > 0 && st.adult >= 1 && (!cap || sn() <= cap) ? '' : ' disabled') + '>Hold Seats</button></div><style>@property --hkb{syntax:"<angle>";initial-value:0deg;inherits:false}.hkp-b.hkrl{position:relative;isolation:isolate;background:none!important;border:0!important;color:#f3d98b!important;font-weight:800}.hkp-b.hkrl::before{content:"";position:absolute;inset:-2px;border-radius:10px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hkb),#16438c 0deg,#16438c 120deg,#f3d98b 170deg,#fff 190deg,#16438c 200deg,#16438c 300deg,#f3d98b 330deg,#fff 350deg,#16438c 360deg);animation:hkrl 4.8s linear infinite}.hkp-b.hkrl::after{content:"";position:absolute;inset:1px;border-radius:8px;z-index:-1;pointer-events:none;background:linear-gradient(135deg,#0b2a5b,#16438c)}.hkp-b.hkrl:disabled::before{animation:none;opacity:.35}.hkp-b.hkrl:disabled{opacity:.7}@keyframes hkrl{to{--hkb:360deg}}@media (prefers-reduced-motion:reduce){.hkp-b.hkrl::before{animation:none}}</style>';
                        } else {
                            h = '<h3>Place the ' + n + ' beds in rooms</h3><p style="margin:0 0 8px">Step 2 of 2. ' + st.adult + ' adult(s), ' + (st.childWith + st.childWo) + ' child(ren), ' + st.infant + ' infant(s).</p>' +
                                rooms.map(function (r) { return row(r === 'Sharing' ? 'SHARING' : r.toUpperCase(), r === 'Sharing' ? 'seats, one person each' + (st.shares.length ? ' \u00b7 ' + shT() : '') : size[r] + ' people in a room', stp('r', r, st.rooms[r])); }).join('') +
                                box('Beds placed ' + p + ' of ' + n + (p > n ? '<br><span style="color:#b00020">Too many beds: remove a room.</span>' : '') + ' &nbsp;&middot;&nbsp; Passengers: ' + (n + st.infant)) +
                                '<div class="hkp-act"><button class="hkp-g" data-back>Back</button><button class="hkp-b" data-go' + (p === n && n > 0 && (!(st.rooms.Sharing > 0) || st.shares.length === st.rooms.Sharing) ? '' : ' disabled') + '>Continue</button></div>';
                        }
                        $o.find('[data-tq]').html(h);
                        $o.find('[data-s]').on('click', function () {
                            var k = $(this).data('k'), d = parseInt($(this).data('d'), 10), t = $(this).data('s');
                            if (t === 'p' && d > 0 && k !== 'infant' && cap && sn() >= cap) { X.info('Seats', 'Only ' + cap + ' seats are available in this package. You cannot book more than ' + cap + '.'); return; }
                            var reset = function () { rooms.forEach(function (r) { st.rooms[r] = 0; }); st.share = ''; st.shares = []; };
                            if (t === 'r') {
                                if (k === 'Sharing' && d > 0) {
                                    X.modal('<h3>Sharing bed ' + (st.shares.length + 1) + ': Please choose the sharing type</h3><div class="hkp-ch" style="grid-template-columns:repeat(2,1fr)"><button data-v="Gender">GENDER SHARING<small>Men with Men, Women with Women</small></button><button data-v="Family">FAMILY SHARING<small>Family with Family</small></button></div><div class="hkp-act"><button class="hkp-g" data-c>Cancel</button></div>', function ($s, closeS) {
                                        $s.find('[data-v]').on('click', function () { st.shares.push(String($(this).data('v'))); st.share = st.shares[0]; st.rooms.Sharing += 1; closeS(); paint(); });
                                        $s.find('[data-c]').on('click', function () { closeS(); });
                                    });
                                    return;
                                }
                                if (k === 'Sharing' && d < 0 && st.rooms.Sharing > 0) { st.shares.pop(); } st.rooms[k] = Math.max(0, st.rooms[k] + d); st.share = st.shares[0] || '';
                            } else if (k === 'child') {
                                if (d > 0) { st.childWith += 1; st.kids.push('With'); paint(); return; } /* HKGS315: seats only, no bed question */
                                if (d > 0) {
                                    X.modal('<h3>Child ' + (st.childWith + st.childWo + 1) + ': Please Choose</h3>' + (rmN ? '<p style="margin:0 0 6px;color:#6b6b6b;font-size:12px">Prices for the ' + rmN + ' room</p>' : '') + '<div class="hkp-ch" style="grid-template-columns:repeat(2,1fr)"><button data-v="With">CHILD WITH BED<small>' + (adP || 'adult room price') + '</small></button><button data-v="Without">CHILD WITHOUT BED<small>' + (chP || 'child price') + '</small></button></div><div class="hkp-act"><button class="hkp-g" data-c>Cancel</button></div>', function ($c2, closeK) {
                                        $c2.find('[data-v]').on('click', function () { var v = String($(this).data('v')); if (v === 'With') { st.childWith += 1; } else { st.childWo += 1; } st.kids.push(v); reset(); closeK(); paint(); });
                                        $c2.find('[data-c]').on('click', function () { closeK(); });
                                    });
                                    return;
                                }
                                /* HKTBA295: minus removes the kind of child the agent chooses, not the last one added */
                                var rmKid = function (v) { var ix = st.kids.lastIndexOf(v); if (ix > -1) { st.kids.splice(ix, 1); } if (v === 'With') { st.childWith = Math.max(0, st.childWith - 1); } else { st.childWo = Math.max(0, st.childWo - 1); } reset(); };
                                if (st.childWith > 0 && st.childWo > 0) {
                                    X.modal('<h3>Remove which child?</h3><div class="hkp-ch" style="grid-template-columns:repeat(2,1fr)"><button data-v="With">CHILD WITH BED<small>' + st.childWith + ' now</small></button><button data-v="Without">CHILD WITHOUT BED<small>' + st.childWo + ' now</small></button></div><div class="hkp-act"><button class="hkp-g" data-c>Cancel</button></div>', function ($r, closeR) {
                                        $r.find('[data-v]').on('click', function () { rmKid(String($(this).data('v'))); closeR(); paint(); });
                                        $r.find('[data-c]').on('click', function () { closeR(); });
                                    });
                                    return;
                                }
                                rmKid(st.childWith > 0 ? 'With' : 'Without');
                            } else { st[k] = Math.max(0, st[k] + d); if (k === 'adult') { reset(); } }
                            paint();
                        });
                        $o.find('[data-c]').on('click', function () { close(); });
                        $o.find('[data-sh]').on('click', function () { st.share = String($(this).data('sh')); paint(); });
                        $o.find('[data-next]').on('click', function () { st.step = 2; paint(); });
                        $o.find('[data-back]').on('click', function () { st.step = 1; paint(); });
                        $o.find('[data-go]').on('click', function () {
                            var L = {rooms: {}}, parts = [];
                            if (st.adult) { parts.push(st.adult + (st.adult > 1 ? ' ADULTS' : ' ADULT')); } if (st.childWith) { parts.push(st.childWith + ' CHILD WITH BED'); } if (st.childWo) { parts.push(st.childWo + ' CHILD WITHOUT BED'); } if (st.infant) { parts.push(st.infant + (st.infant > 1 ? ' INFANTS' : ' INFANT')); }
                            var rp = []; rooms.forEach(function (r) { if (st.rooms[r] > 0) { L.rooms[r] = st.rooms[r]; rp.push(st.rooms[r] + ' ' + r.toUpperCase() + (r === 'Sharing' && st.shares.length ? ' (' + shT() + ')' : '')); } });
                            L.txt = parts.join(' + ') + (rp.length ? ' \u00b7 ' + rp.join(' + ') : '');
                            var AD = window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000 ? window.HKTBAADD : null; /* HKTBA292 */
                            if (AD && AD.mode === 'beds') {
                                if (String(AD.pkg) !== String(id)) { X.info('Same package needed', 'To add beds to UR# ' + AD.name + ', choose a room of the same package. For another hotel or package, use Add a different hotel or package to this UR.'); return; }
                                var bd = [], px = [], ii, si = 0, ch = Math.min(st.childWith, 0);
                                ['Sharing', 'Quad', 'Triple', 'Double'].forEach(function (r) { for (ii = 0; ii < (st.rooms[r] || 0) * size[r]; ii++) { bd.push(r); } });
                                ch = Math.min(st.childWith, bd.length);
                                bd.forEach(function (r, ix) { var kid = ix >= bd.length - ch; px.push({type: kid ? 'Child' : 'Adult', room: r, sex: '', sharing: r === 'Sharing' ? (st.shares[si++] || '') : '', childBed: kid ? 'With' : ''}); });
                                for (ii = 0; ii < st.childWo; ii++) { px.push({type: 'Child', room: 'Sharing', sex: '', sharing: '', childBed: 'Without'}); }
                                for (ii = 0; ii < st.infant; ii++) { px.push({type: 'Infant', room: 'Sharing', sex: '', sharing: '', childBed: ''}); }
                                Espo.Ui.notify('Adding to UR# ' + AD.name + '...');
                                Espo.Ajax.postRequest('CPackageBooking/action/tbaAddBeds', {id: AD.id, passengers: JSON.stringify(px)}).then(function (r) {
                                    Espo.Ui.notify(false); window.HKTBAADD = null; window.HKTBAON = false; $('#hk-tba-bar').remove(); window.HKPK = null;
                                    Espo.Ui.success(px.length + ' added to UR# ' + r.name); close(); closeM(); window.location.hash = '#CPackageBooking/confirm/id=' + r.id;
                                }, function (xhr) { Espo.Ui.notify(false); var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; X.info('Could not add', m || 'The beds could not be added.'); });
                                return;
                            }
                            window.HKTBALINES = {pkg: id, rooms: L.rooms, adult: st.adult, childWith: st.childWith, childWo: st.childWo, infant: st.infant, share: st.share, shares: st.shares.slice(), line: AD && AD.mode === 'line' ? AD.id : '', t: Date.now()};
                            window.HKROOM = {id: id, room: Object.keys(L.rooms)[0], t: Date.now()};
                            try { self.tbaSnap($m, $b, L); } catch (x) {}
                            var tg = '#CPackageBooking/book/id=' + id + '&tba=1'; /* HKTBA288 */
                            $('#hk-tbaload').remove(); $('body').append('<div id="hk-tbaload" style="position:fixed;left:0;top:0;right:0;bottom:0;z-index:20200;background:rgba(11,42,91,.45);display:flex;align-items:center;justify-content:center"><div style="background:#fff;border:2px solid #d9b25f;border-radius:12px;padding:18px 28px;font:700 15px Arial,sans-serif;color:#0b2a5b;text-align:center">OPENING THE HOLD SCREEN...<br><small style="font-weight:400;color:#6b6b6b">Please wait a moment</small></div></div>');
                            window.HKPAUSE = Date.now() + 20000; /* HKFH401 */ var tn = 0, tv = setInterval(function () { if (document.querySelector('[data-tbaname]')) { window.HKPAUSE = 0; clearInterval(tv); $('#hk-tbaload').remove(); return; } tn++; if (tn === 36) { window.location.hash = '#CPackage/live'; setTimeout(function () { window.location.hash = tg; }, 80); } if (tn > 120) { clearInterval(tv); $('#hk-tbaload div').first().html('The hold screen did not open.<br>Check the internet and press the price again.<br>').append($('<button type=button>OK</button>').css({marginTop: '10px', padding: '6px 18px', border: '1px solid #d9b25f', borderRadius: '8px', background: '#fff', fontWeight: 700, color: '#0b2a5b'}).on('click', function () { $('#hk-tbaload').remove(); })); } }, 250);
                            if (window.location.hash === tg) { window.location.hash = '#CPackage/live'; setTimeout(function () { window.location.hash = tg; }, 40); } else { window.location.hash = tg; }
                            close(); closeM();
                        });
                    };
                    paint();
                });
            });
        },

        details: function (key) {
            var g = this.cards.filter(function (x) { return x.key === key; })[0]; if (!g) { return; }
            var e = this.esc.bind(this), self = this, q = this.q;
            var opts = g.opts, fOn = this.rowOn(), hnm = this._hnote || '';
            var pc = function (x, room, o) { if (!x) { return '<td class="p">-</td>'; } return '<td class="p"><button class="bk pbk" data-b="' + o.id + '" data-room="' + room + '"><b>' + self.nf(x.pkr) + '</b>' + (x.sar > 0 ? '<small>+ SAR ' + self.nf(x.sar) + '</small>' : '') + '</button></td>'; }; /* HKRATE241 */
            var rows = opts.map(function (o) {
                var mk = e(o.mk) + (o.mk2 ? ' / ' + e(o.mk2) : ''), hc = self.hcell(o.mk, o.mk2, o.mkN + o.mk2N, 'mk', o.mkD);
                var hmk = hm(o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk), hmd = hm(o.md), dmv = (hmd && hmd.m) || (function () { var n = String(o.mdD || '').match(/^(\d[\d,.]*)/); return n ? (parseInt(n[1].replace(/,/g, ''), 10) || 0) : 0; })(); /* HKQPICK234 */ return '<tr data-dm="' + dmv + '" data-dsh="' + (hmd && hmd.shuttle ? 1 : 0) + '" data-dk="' + (/MARKAZIA/i.test(o.md || '') ? 1 : 0) + '" data-ok="' + (self.rowOk(o) ? 1 : 0) + '" data-sh="' + (hmk && hmk.shuttle ? 1 : 0) + '" data-m="' + ((hmk && hmk.m) || 0) + '"><td class="hn hb1">' + (o.code ? '<span class="gb" title="' + e(o.no || '') + '">' + e(o.code) + '</span>' : '') + (hc || '' + lg('mk') + mk + '<small>' + e(o.mkD) + ' &nbsp; ' + (o.mkN + o.mk2N) + ' Nights</small>') + '</td>' +
                    '<td class="hn">' + (self.hcell(o.md, '', o.mdN, 'md', o.mdD) || '' + lg('md') + e(o.md) + '<small>' + e(o.mdD) + ' &nbsp; ' + o.mdN + ' Nights</small>') + '</td>' +
                    pc(o.sp.S, 'Sharing', o) + pc(o.sp.Q, 'Quad', o) + pc(o.sp.T, 'Triple', o) + pc(o.sp.D, 'Double', o) + '</tr>';
            }).join('');
            var now = new Date(), mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], hh = now.getHours() % 12 || 12;
            var gen = 'Generated ' + now.getDate() + ' ' + mo[now.getMonth()] + ' ' + now.getFullYear() + ', ' + (hh < 10 ? '0' : '') + hh + ':' + (now.getMinutes() < 10 ? '0' : '') + now.getMinutes() + (now.getHours() >= 12 ? ' PM' : ' AM');
            $('#hk-pd').remove();
            var $m = $('<div id="hk-pd"><div class="bx"><div class="bar"><button class="pp"><i class="fas fa-print"></i> Print / Save PDF</button><button class="cl"><i class="fas fa-times"></i> Close</button></div>' +
                this.cardHtml(g) +
                '<div class="ps"><span class="t">Per Person Price (Includes Visa, Ticket, Accommodation &amp; Transport)</span><span class="ln"></span>' +
                (g.child ? '<span class="ch">Child Without Bed: ' + this.nf(g.child) + '</span>' : '') + (g.infant ? '<span class="ch">Infant: ' + this.nf(g.infant) + '</span>' : '') + '</div>' +
                (fOn ? '<div class="hfo"><span>Showing only <em>' + e(hnm) + '</em> &middot; <b class="ha"></b> of ' + opts.length + ' rows</span><button data-fo>Show all ' + opts.length + ' hotels</button></div>' : '') + '<table><colgroup><col style="width:32%"><col style="width:32%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:9%"></colgroup><thead><tr><th>MAKKAH HOTEL<div class="hkf2" data-side="mk"><button class="on" data-f="all">All hotels</button><button data-f="750">Up to 750 M</button><button data-f="1200">Up to 1,200 M</button><button data-f="sh">Shuttle</button></div></th><th>MADINAH HOTEL<div class="hkf2" data-side="md"><button class="on" data-f="all">All hotels</button><button data-f="mz">Markazia</button><button data-f="650">Up to 650 M</button><button data-f="sh">Shuttle</button></div></th><th>SHARING</th><th>QUAD</th><th>TRIPLE</th><th>DOUBLE</th></tr></thead><tbody>' + rows + '</tbody></table><div class="hkm" style="display:none"><button>Show <b></b> more</button></div>' +
                '<div class="gen">' + gen + '</div></div></div>');
            (function () { /* HKFLT123: filter buttons and a short list with Show more */
                var $tr = $m.find('tbody tr'), cap = 1e9, flM = 'all', flD = 'all', showAll = !fOn;
                if ($tr.length <= 5 || fOn) { $m.find('.hkf2').hide(); }
                function app() {
                    var tot = 0;
                    $tr.each(function () {
                        var $r = $(this), mm = +$r.data('m') || 0, sh = +$r.data('sh') || 0;
                        var dm = +$r.data('dm') || 0, dsh = +$r.data('dsh') || 0, dk = +$r.data('dk') || 0;
                        var okM = flM === 'all' || (flM === 'sh' && sh) || (flM === '750' && !sh && mm && mm <= 750) || (flM === '1200' && !sh && mm && mm <= 1200);
                        var okD = flD === 'all' || (flD === 'sh' && dsh) || (flD === 'mz' && dk) || (flD === '650' && !dsh && dm && dm <= 650);
                        var ok = (showAll || +$r.data('ok')) && okM && okD;
                        $r.toggleClass('hkn', !ok);
                        if (ok) { tot++; $r.toggleClass('hkx', tot > cap); } else { $r.removeClass('hkx'); }
                    });
                    var more = tot - cap;
                    $m.find('.hkm').toggle(more > 0).find('b').text(more > 0 ? more : '');
                    if (fOn) { $m.find('.ha').text(tot); }
                }
                $m.on('click', '.hkf2 button', function () { var sd = String($(this).closest('.hkf2').data('side')), v = String($(this).data('f')); if (sd === 'mk') { flM = v; } else { flD = v; } cap = 1e9; $(this).siblings().removeClass('on'); $(this).addClass('on'); app(); });
                $m.on('click', '.hkm button', function () { cap = 1e9; app(); });
                $m.on('click', '.hfo button', function () { showAll = !showAll; cap = 1e9; $(this).text(showAll ? 'Show only ' + hnm : 'Show all ' + opts.length + ' hotels'); $m.find('.hfo span').css('opacity', showAll ? .45 : 1); app(); });
                app();
            })();
            self.hmCss();
            $m.on('click', '.th', function () { self.gallery($(this).data('gal')); });
            var prevOv = document.body.style.overflow, closeM = function () { $(window).off('hashchange.hkpd'); $(document).off('keydown.hkpd'); $(window).off('resize.hkpd'); document.body.style.overflow = prevOv; $m.remove(); };
            $(document).off('keydown.hkpd').on('keydown.hkpd', function (ev) {
                if (ev.key !== 'Escape' && ev.keyCode !== 27) { return; }
                if (!$.contains(document.body, $m[0])) { $(document).off('keydown.hkpd'); return; }
                if ($('.hm-ov').length) { return; }
                closeM();
            });
            $m.on('click', '.cl', closeM); $(window).off('hashchange.hkpd').one('hashchange.hkpd', function () { try { closeM(); } catch (x) { $('#hk-pd').remove(); } });
            $m.on('click', function (ev) { if (ev.target === $m[0]) { closeM(); } });
            $m.on('click', '.bk', function () { $('.hkp-ov').remove(); if (window.HKTBAON) { self.tbaAsk($m, $(this), closeM); return; } self.grCheck($m, $(this), closeM); return; /* HKGS315 */ /* HKTBA279: the agent is asked how many seats of each room and passenger type first */ /* HKTBA275 */ var rm = $(this).attr('data-room'), id = $(this).data('b'); window.HKROOM = rm ? {id: String(id), room: rm, t: Date.now()} : null; window.location.hash = '#CPackageBooking/book/id=' + id + (window.HKTBAON ? '&tba=1' : ''); /* HKTBA274 */ closeM(); });
            $m.on('click', '.pp', function () { window.print(); });
            document.body.style.overflow = 'hidden';
            $('body').append($m);
            if (window.HKTBAON && !(window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000)) { setTimeout(function () { var $f = $m.find('.bk').first(); if ($f.length && $.contains(document.body, $m[0]) && !$('.hkp-ov').length) { self.tbaAsk($m, $f, closeM); } }, 120); } /* HKAO386: a new group hold asks for the seats as soon as the prices open (it uses the first price; the hotel is chosen later) */
            /* every hotel name on one line: one common font size, as large as fits the longest name (never below 12px; the very longest names take a second line) */
            var fit = function () {
                var $s = $m.find('td.hn .nm span'); if (!$s.length) { return; }
                var fs = 13.5, over = function () { var o = false; $s.each(function () { if (this.scrollWidth > this.clientWidth) { o = true; return false; } }); return o; };
                $s.removeClass('wr').css('font-size', fs + 'px');
                while (over() && fs > 12) { fs -= 0.25; $s.css('font-size', fs + 'px'); }
                if (over()) { $s.each(function () { if (this.scrollWidth > this.clientWidth) { $(this).addClass('wr'); } }); }
            };
            fit(); setTimeout(fit, 150);
            $(window).off('resize.hkpd').on('resize.hkpd', fit);
        },
    });
});

/* HKTBA276 */

/* HKTBA279 */

/* HKTBA280 */

/* HKTBA281 */

/* HKTBA282 */

/* HKTBA283 */

/* HKTBA284 */

/* HKTBA285 */

/* HKTBA286 */

/* HKTBA288 */

/* HKSVG291 */

/* HKTBA301 */

/* HKGS315 */

/* HKGS316 */

/* HKHO330 */

// HKNF362

/* HKAO386 */

/* HKNS388 */

/* HKGC393 */

/* HKGD396 */

/* HKGM397 */

/* HKNB398 */

/* HKSP399 */

/* HKYH400 */

/* HKFH401 */

/* HKHD409 */

/* HKFW432 */

/* HKRS433 */

/* HKRV434 */
