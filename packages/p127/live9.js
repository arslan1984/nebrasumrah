define('custom:views/c-package/live9', ['view'], function (Dep) {

    var R = 'client/custom/res/hotels/';
    function hkDates() { /* HKDT118: today's date, normal and Hijri (Umm al-Qura) */
        var n = new Date(), g = '', w = '', h = '';
        try { g = new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}).format(n); w = new Intl.DateTimeFormat('en-GB', {weekday: 'long'}).format(n); } catch (e) {}
        try { var p = {}; new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {day: 'numeric', month: 'long', year: 'numeric'}).formatToParts(n).forEach(function (x) { p[x.type] = x.value; }); h = p.day + ' ' + p.month + ' ' + p.year; } catch (e) {}
        return (g ? '<div class="cnt dd"><b>' + g + '</b><small>' + w.toUpperCase() + '</small></div>' : '') + (h ? '<div class="cnt dd"><b>' + h + '</b><small>HIJRI</small></div>' : '');
    }
    /* P127: background data requests never raise the red "Timeout" pop-up (a sleeping or idle tab used to trigger it); a slow answer is simply waited for */
    (function () { if (window.__hkAjaxQuiet || !window.Espo || !Espo.Ajax) { return; } window.__hkAjaxQuiet = 1; var o = Espo.Ajax.request; Espo.Ajax.request = function (u, m, d, op) { op = op || {}; if (!('timeout' in op) && /^(Notification\/action\/notReadCount|HkAlert|UmrahPlan\/Data|CPackage|CPackageLot|CFlight)/.test(String(u))) { op = Object.assign({}, op, {timeout: 0}); } return o.call(this, u, m, d, op); }; })();
    function hkRetry(fn, n) { return fn().catch(function (e) { if (n <= 0) { throw e; } return new Promise(function (r) { setTimeout(r, 900); }).then(function () { return hkRetry(fn, n - 1); }); }); }
    function hkPool(fns, n) { var res = new Array(fns.length), i = 0; function next() { if (i >= fns.length) { return Promise.resolve(); } var k = i++; return fns[k]().then(function (x) { res[k] = x; return next(); }); } var w = []; for (var j = 0; j < n; j++) { w.push(next()); } return Promise.all(w).then(function () { return res; }); }
    function hkFetchAll() { return Promise.all([
                (function allPk() { /* HKALL74: every open package, not only the first 200 */ var q = function (off) { return hkRetry(function () { return Espo.Ajax.getRequest('CPackage', {maxSize: 200, offset: off, orderBy: 'departureDate', order: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Opened'}]}); }, 2); }; return q(0).then(function (x) { var all = x.list || [], tot = x.total || 0, ps = []; for (var o = 200; o < tot; o += 200) { ps.push((function (o) { return function () { return q(o); }; })(o)); } return hkPool(ps, 3).then(function (rs) { rs.forEach(function (y) { all = all.concat(y.list || []); }); return {list: all, total: tot}; }); }); })(),
                (function allLots() { /* HKFAST105: first page tells the total, then every other page is asked at the same time instead of one after the other */ var q = function (off) { return hkRetry(function () { return Espo.Ajax.getRequest('CPackageLot', {maxSize: 200, offset: off, orderBy: 'createdAt', order: 'asc'}); }, 2); }; return q(0).then(function (x) { var all = x.list || [], tot = x.total || 0, ps = []; for (var o = 200; o < tot; o += 200) { ps.push((function (o) { return function () { return q(o); }; })(o)); } return hkPool(ps, 3).then(function (rs) { rs.forEach(function (y) { all = all.concat(y.list || []); }); return {list: all}; }); }); })(),
                hkRetry(function () { return Espo.Ajax.getRequest('CFlight', {maxSize: 200, select: 'id,logoId,name,code'}); }, 2),
                Espo.Ajax.getRequest('UmrahPlan/Data').catch(function () { return {}; })
            ]); }
    window.hkPkPrefetch = function () { var G = window.HKPK = window.HKPK || {}; if (!G.p || (Date.now() - (G.t || 0)) > 60000) { var p = G.p = hkFetchAll(); G.t = Date.now(); p.then(function (r) { G.r = r; }, function () { if (G.p === p) { G.p = null; } }); } return G.p; };
    var LGK = 'data:image/png;base64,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', LGM = 'data:image/png;base64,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';
    function lg(t) { return '<img class="lg" alt="" src="' + (t === 'md' ? LGM : LGK) + '" style="width:28px;height:30px;object-fit:contain;flex:none;margin-right:8px;vertical-align:middle">'; }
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

        q0: function () { return {text: '', m: '', d: '', s: '', p: 0, h: '', md: '', a: '', n: 0, dist: 0, t: '', ns: 0, inf: 0, bag: 0, so: 'd', qk: {}, more: false}; },

        afterRender: function () {
            var self = this; this.css(); this.load();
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
                '.hk-up .dts{display:flex;gap:8px;align-items:stretch;flex-wrap:wrap}.hk-up .cnt.dd b{font-size:15px}.hk-up .cnt.dd{min-width:118px;display:flex;flex-direction:column;justify-content:center}' +
                '.hk-up .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-up .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-up .cnt{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:12px;padding:6px 18px;text-align:center}.hk-up .cnt b{display:block;font-size:22px;color:#f3d98b}.hk-up .cnt small{font-size:11px;letter-spacing:1px}' +
                '.hk-up .fb{display:flex;flex-wrap:nowrap;align-items:center;gap:10px;margin:16px 0}' +
                '.hk-up .fb input,.hk-up .fb select{height:44px;flex:1 1 120px;min-width:90px;border:1px solid #d9dfeb;border-radius:10px;padding:0 12px;background:#fff;font-size:14px;color:#0b2a5b}' +
                '.hk-up .fb .clr{height:44px;flex:0 0 auto;white-space:nowrap;border:0;border-radius:10px;padding:0 16px;font-weight:700;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f;cursor:pointer}' +
                '.pk-leg .pt .dw{display:inline-block;vertical-align:middle;text-align:left}.pk-leg .pt.r .dw{text-align:right}' +
                '.pk-leg .pt .wd{display:block;font-size:10px;font-weight:800;color:#d9a02f;letter-spacing:1px;line-height:1;margin-bottom:2px;text-transform:uppercase}' +
                '.hk-up .mfb{display:flex;gap:8px;align-items:center;margin:14px 0 6px;flex-wrap:wrap;text-transform:uppercase}' +
                '.hk-up .mfb .fld{flex:1 1 130px;min-width:120px;position:relative}' +
                '.hk-up .mfb .fld label{position:absolute;top:-7px;left:10px;background:#f3ead9;padding:0 5px;font-size:9px;font-weight:800;color:#6b7690;letter-spacing:.5px;z-index:1;margin:0}' +
                '.hk-up .mfb select,.hk-up .mfb .dd{width:100%;height:44px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px;background:#fff;font:600 13px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase;cursor:pointer}' +
                '.hk-up .mfb .has{border-color:#0b2a5b;box-shadow:0 0 0 1px #0b2a5b}' +
                '.hk-up .mfb .dd{padding-right:28px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative}.hk-up .mfb .dd:after{content:"";position:absolute;right:11px;top:17px;width:7px;height:7px;border-right:2px solid #0b2a5b;border-bottom:2px solid #0b2a5b;transform:rotate(45deg)}' +
                '.hk-up .mfb .pp{display:none;position:absolute;z-index:30;top:48px;left:0;min-width:min(400px,92vw);background:#fff;border:1px solid #d9b25f;border-radius:12px;box-shadow:0 14px 30px rgba(11,42,91,.2);padding:6px;max-height:360px;overflow:auto}.hk-up .mfb .pp.open{display:block}.hk-up .mfb .pp.rt{left:auto;right:0}' +
                '.hk-up .ri{display:flex;width:100%;align-items:center;gap:8px;border:0;background:#fff;border-radius:8px;padding:8px 10px;cursor:pointer;font:700 12px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase;text-align:left}.hk-up .ri:hover{background:#f6e7c1}.hk-up .ri.on{background:#0b2a5b;color:#fff}.hk-up .ri[disabled]{opacity:.4;cursor:default}.hk-up .ri .nm{flex:1;min-width:0}' +
                '.hk-up .ri .ch{font-size:10px;font-weight:800;background:#f6e7c1;border-radius:6px;padding:2px 7px;white-space:nowrap}.hk-up .ri .ch.sh{background:#0b2a5b;color:#d9b25f}.hk-up .ri .ch.pr{background:#fff;border:1px solid #d9b25f;color:#9a6f12}.hk-up .ri.on .ch{background:#d9b25f;color:#0b2a5b}.hk-up .ri.on .ch.pr{background:#0b2a5b;color:#d9b25f}.hk-up .ri small{color:#6b7690;font-weight:700;min-width:16px;text-align:right}.hk-up .ri.on small{color:#d9b25f}' +
                '.hk-up .mfb .clr{height:44px;flex:0 0 auto;white-space:nowrap;border-radius:10px;padding:0 16px;font-weight:700;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f;cursor:pointer;text-transform:uppercase}' +
                '.hk-up .qk{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:2px 0 6px;text-transform:uppercase}.hk-up .qk .lab{font-size:10px;font-weight:800;color:#6b7690;margin-right:2px}' +
                '.hk-up .qk .pill{border:1px solid #d9dfeb;background:#fff;color:#0b2a5b;border-radius:999px;padding:5px 12px;font:700 12px Segoe UI,sans-serif;text-transform:uppercase;cursor:pointer}.hk-up .qk .pill:hover{border-color:#d9b25f}.hk-up .qk .pill.on{background:#0b2a5b;color:#fff;border-color:#0b2a5b}' +
                '.hk-up .qk .mbtn{background:none;border:0;color:#0b2a5b;font:800 11px Segoe UI,sans-serif;text-transform:uppercase;cursor:pointer;text-decoration:underline;padding:4px}' +
                '.hk-up .mfm{display:none;grid-template-columns:repeat(4,1fr);gap:14px 10px;background:#fff;border:1px solid #d9dfeb;border-radius:12px;padding:12px;margin:4px 0 8px;text-transform:uppercase}.hk-up .mfm.show{display:grid}.hk-up .mfm .fld{flex:none;min-width:0;position:relative}.hk-up .mfm .fld label{position:absolute;top:-7px;left:10px;padding:0 5px;font-size:9px;font-weight:800;color:#6b7690;letter-spacing:.5px;z-index:1;margin:0;background:#fff;text-transform:uppercase}' +
                '.hk-up .mfm select,.hk-up .mfm input[data-q]{width:100%;height:44px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px;background:#fff;font:600 13px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase}.hk-up .mfm .has{border-color:#0b2a5b;box-shadow:0 0 0 1px #0b2a5b}' +
                '.hk-up .mfm .chk{display:flex;align-items:center;gap:7px;font-size:12px;font-weight:700;cursor:pointer;height:44px;margin:0;color:#0b2a5b}.hk-up .mfm .chk input{width:17px;height:17px;min-width:17px;accent-color:#0b2a5b;margin:0}' +
                '.hk-up .msb{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 2px 10px;flex-wrap:wrap;text-transform:uppercase}.hk-up .msb .say{font-size:12px;font-weight:700;color:#6b7690}.hk-up .msb .say b{color:#0b2a5b}.hk-up .msb .fld{flex:0 0 190px;position:relative}.hk-up .msb .fld label{position:absolute;top:-7px;left:10px;background:#f3ead9;padding:0 5px;font-size:9px;font-weight:800;color:#6b7690;z-index:1;margin:0}.hk-up .msb select{width:100%;height:34px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px;background:#fff;font:600 12px Segoe UI,sans-serif;color:#0b2a5b;text-transform:uppercase}' +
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
                '.pk-card .st{margin:4px 0 10px;font-size:13px;font-weight:700;color:#0b2a5b}.pk-card .st i{color:#d9a02f;margin-right:5px}.pk-card .st .stv{fill:#d9a02f;vertical-align:-4px;margin-right:6px}' +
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
                    var out = self.legs(p.outbound), inn = p.groupType === 'Return/Two way' ? self.legs(p.inbound) : [];
                    var key = [p.airlineId, out.map(function (l) { return l.flightCode + l.flightNo + l.depDate; }).join(','), inn.map(function (l) { return l.flightCode + l.flightNo + l.depDate; }).join(',')].join('|');
                    var roe = parseFloat(p.roe) || 0, f = function (k) { return parseFloat(p[k]) || 0; };
                    var splitOf = function (price, room, pre) { if (!price) { return null; } var sar = (roe > 0 && !p.umrahKey) ? f(pre + 'Visa') + f(pre + 'Mk' + room) + f(pre + 'Md' + room) + f(pre + 'MkZiarat') + f(pre + 'MdZiarat') : 0, pkr = Math.round((price - sar * roe) * 100) / 100; if (pkr < 0) { pkr = 0; sar = Math.round(price / roe * 100) / 100; } return {pkr: pkr, sar: sar, price: price}; };
                    var opt = {id: p.id, no: p.name || '', code: self.codeOf(p.umrahKey, r[3]), mk: p.makkahHotel || '', md: p.madinahHotel || '', mk2: p.makkahHotel2 || '', mkD: p.makkahDistance || '', mdD: p.madinahDistance || '',
                        mkN: parseInt(p.makkahNights, 10) || 0, mdN: parseInt(p.madinahNights, 10) || 0, mk2N: parseInt(p.makkahNights2, 10) || 0,
                        S: min('adultSharing'), Q: min('adultQuad'), Qn: min('adultQuint'), T: min('adultTriple'), D: min('adultDouble'), cS: min('childSharing'), inf: min('infantPrice'), seats: seats, roe: roe, um: !!p.umrahKey};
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
                this.draw();
            };
            if (G.r) { G.shown = G.r; build.call(self, G.r); }
            window.hkPkPrefetch().then(function (r) { if (G.shown !== r) { G.shown = r; build.call(self, r); } });
        },

        wday: function (d) { if (!d) { return ''; } var p = d.split('-'); if (p.length < 3) { return ''; } return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay()]; },

        dtag: function (d) { var w = this.wday(d); return '<span class="dw">' + (w ? '<span class="wd">' + w + '</span>' : '') + this.esc(this.fd(d)) + '</span>'; },

        legBlock: function (legs) {
            var e = this.esc.bind(this); if (!legs.length) { return ''; }
            var a = legs[0], z = legs[legs.length - 1], fl = legs.map(function (l) { return (l.flightCode || '') + ' ' + (l.flightNo || ''); }).join(' + ');
            return '<div class="pk-leg"><div class="pt"><span class="c">' + e(a.depCode) + '</span>' + this.dtag(a.depDate) + '<small>' + e(a.depTime) + '</small></div>' +
                '<div class="ln">' + e(fl) + '<i></i>' + (legs.length > 1 ? (legs.length - 1) + ' Stop' + (legs.length > 2 ? 's' : '') : 'Non Stop') + '</div>' +
                '<div class="pt r"><span class="c">' + e(z.destCode) + '</span>' + this.dtag(z.arrDate || z.depDate) + '<small>' + e(z.arrTime) + '</small></div></div>';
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
                '<div class="md">' + this.legBlock(g.out) + this.legBlock(g.inn) + (bag ? '<div class="pk-bag"><i class="fas fa-suitcase"></i>' + bag + '</div>' : '') + (/jinnah/i.test(g.airline || '') ? '<div class="pk-meal"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M7 2v8a2 2 0 0 0 1.5 1.9V22h2V11.9A2 2 0 0 0 12 10V2h-1.5v6H9.7V2H8.3v6H7.5V2zM17 2c-1.7 0-3 2.2-3 5s1 4.4 2.3 4.9V22h2V2z"/></svg>In-flight Meal Included</div>' : '') + '</div>' +
                '<div class="rt"><span class="dy">' + g.days + ' Days</span><small>' + (g.hnote ? 'From (Your Hotel Choice)' : 'Starting Price') + '</small><div class="pr">Rs. ' + this.nf(g.split ? g.split.pkr : g.price) + '</div>' + (g.split && g.split.sar > 0 ? '<div class="sr">+ SAR ' + this.nf(g.split.sar) + '</div>' : '') + '<small>Per Person</small><div class="st"><svg class="stv" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M6.6 3.6C6.4 2.3 7.4 1.4 8.7 1.6c1.2.2 2 1 2.2 2.2l2.6 11H9.3z"/><rect x="8" y="14.8" width="12" height="4" rx="1.8"/><rect x="8.6" y="18.8" width="2.2" height="3.4" rx=".7"/><rect x="16.4" y="18.8" width="2.2" height="3.4" rx=".7"/><rect x="4.4" y="12.4" width="6" height="2.4" rx="1.2"/></svg>' + g.seats + ' seat' + (g.seats === 1 ? '' : 's') + '</div>' +
                '<button class="sd" data-k="' + e(g.key) + '">View Options & Prices' + (g.hnote ? '<span class="hn2">' + e(g.hnote) + '</span>' : '') + '</button></div></div>';
        },

        todayIso: function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },

        addDays: function (iso, n) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)).toISOString().slice(0, 10); },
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
            if (q.qk.soon && g.dep > this.addDays(today, 14)) { return false; }
            if (q.qk.few && g.seats > 10) { return false; }
            if (q.qk.meal && !/jinnah/i.test(g.airline || '')) { return false; }
            if (q.a && g.airline !== q.a) { return false; }
            if (q.n && g.days !== q.n) { return false; }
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

        CITY: {ISB: 'Islamabad', KHI: 'Karachi', LHE: 'Lahore', PEW: 'Peshawar', MUX: 'Multan', SKT: 'Sialkot', UET: 'Quetta', FSD: 'Faisalabad'},

        filterHtml: function (list) {
            var self = this, e = this.esc.bind(this), q = this.q, MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            var pass = function (skip) { return self.cards.filter(function (g) { return self.passes(g, skip); }); };
            var dl = function (d) { return self.wday(d).slice(0, 3) + ' ' + d.slice(8) + ' ' + MN[+d.slice(5, 7) - 1]; };
            var kk = function (v) { return 'Rs. ' + Math.round(v / 1000) + 'K'; };
            var op = function (v, t, cur, dis) { return '<option value="' + e(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + (dis ? ' disabled' : '') + '>' + e(t) + '</option>'; };
            var sel = function (key, label, inner, on) { return '<div class="fld"><label>' + label + '</label><select data-sel="' + key + '"' + (on ? ' class="has"' : '') + '>' + inner + '</select></div>'; };
            var dd = function (key, label, items, cur, right) {
                var s0 = items.filter(function (i) { return i.v === cur; })[0] || items[0];
                return '<div class="fld"><label>' + label + '</label><button type="button" class="dd' + (cur ? ' has' : '') + '" data-dd="' + key + '">' + e(s0.name) + '</button><div class="pp' + (right ? ' rt' : '') + '">' +
                    items.map(function (i) { return '<button type="button" class="ri' + (i.v === cur ? ' on' : '') + '" data-pick="' + key + '" data-val="' + e(i.v) + '"' + (i.dis ? ' disabled' : '') + '><span class="nm">' + e(i.name) + '</span>' + (i.ch || []).map(function (c) { return '<span class="ch ' + c[1] + '">' + e(c[0]) + '</span>'; }).join('') + (i.cnt != null ? '<small>' + i.cnt + '</small>' : '') + '</button>'; }).join('') + '</div></div>';
            };
            /* month */
            var pm = pass('m'), mo = {}, nxt = ''; pm.forEach(function (g) { var k = (g.dep || '').slice(0, 7); if (k) { mo[k] = (mo[k] || 0) + 1; if (!nxt || g.dep < nxt) { nxt = g.dep; } } });
            var nm = nxt.slice(0, 7), ml = function (k) { return MF[+k.slice(5) - 1] + ' ' + k.slice(0, 4); };
            var mh = op('', q.m ? 'All months' : (nm ? ml(nm) + ' (' + mo[nm] + ')' : 'All months'), q.m) + Object.keys(mo).sort().filter(function (k) { return q.m || k !== nm; }).map(function (k) { return op(k, ml(k) + ' (' + mo[k] + ')', q.m); }).join('');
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
            var ph = op(0, 'Any price', q.p) + th.map(function (v) { return op(v, 'Up to Rs. ' + v.toLocaleString('en-US') + ' (' + pp.filter(function (g) { return self.gprice(g) <= v; }).length + ')', q.p); }).join('');
            /* hotel with walking distance and lowest price */
            var ph2 = pass('h'), hot = {}; ph2.forEach(function (g) { var seen = {}; g.opts.forEach(function (o) { var k = self.hkey(o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk); if (!k) { return; } var h = hot[k] || (hot[k] = {name: o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk, mt: self.omet(o), best: 0, cnt: 0}); if (self.rowOk(o, 1)) { var p = self.oprice(o); if (p && (!h.best || p < h.best)) { h.best = p; } } if (!seen[k]) { seen[k] = 1; h.cnt++; } }); });
            var hk = Object.keys(hot).sort(function (a, b) { var x = hot[a].mt, y = hot[b].mt; return (x.sh ? 9e9 : (x.m || 8e9)) - (y.sh ? 9e9 : (y.m || 8e9)) || (a < b ? -1 : 1); });
            var hItems = [{v: '', name: 'All hotels'}].concat(hk.map(function (k) { var h = hot[k], ch = []; if (h.mt.sh) { ch.push(['Shuttle', 'sh']); } else if (h.mt.m) { ch.push([h.mt.m + ' M walk', '']); } if (h.best) { ch.push(['From ' + kk(h.best), 'pr']); } return {v: k, name: h.name, ch: ch, cnt: h.cnt, dis: !h.best}; }));
            var main = '<div class="mfb">' + sel('m', 'MONTH', mh, q.m) + sel('d', 'DAY', dh, q.d) + dd('s', 'SECTOR', sItems, q.s) + sel('p', 'PRICE', ph, q.p) + dd('h', 'HOTEL', hItems, q.h, true) + '<button class="clr" data-act="clear"><i class="fas fa-times-circle"></i> Clear</button></div>';
            var Q = [['soon', 'Leaving soon'], ['few', 'Few seats left'], ['meal', 'Meal included'], ['shuttle', 'Free shuttle'], ['near', 'Walking distance']];
            var qk = '<div class="qk"><span class="lab">Quick picks</span>' + Q.map(function (x) { return '<button class="pill' + (q.qk[x[0]] ? ' on' : '') + '" data-qk="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<span style="flex:1"></span><button class="mbtn" data-more>' + (q.more ? 'Fewer filters &#9652;' : 'More filters &#9662;') + '</button></div>';
            var as = {}, ms = {}, ds = {}; self.cards.forEach(function (g) { as[g.airline] = 1; ds[g.days] = 1; g.opts.forEach(function (o) { if (o.md) { ms[self.hkey(o.md)] = o.md; } }); });
            var more = '<div class="mfm' + (q.more ? ' show' : '') + '">' +
                sel('a', 'AIRLINE', op('', 'Any airline', q.a) + Object.keys(as).sort().map(function (k) { return op(k, k, q.a); }).join(''), q.a) +
                sel('n', 'NIGHTS', op(0, 'Any length', q.n) + Object.keys(ds).map(Number).sort(function (a, b) { return a - b; }).map(function (v) { return op(v, v + ' days', q.n); }).join(''), q.n) +
                sel('dist', 'MAKKAH DISTANCE', op(0, 'Any distance', q.dist) + [300, 500, 700, 1500].map(function (v) { return op(v, 'Up to ' + v.toLocaleString('en-US') + ' M', q.dist); }).join(''), q.dist) +
                sel('md', 'MADINAH HOTEL', op('', 'Any Madinah hotel', q.md) + Object.keys(ms).sort().map(function (k) { return op(k, ms[k], q.md); }).join(''), q.md) +
                sel('t', 'DEPARTURE TIME', op('', 'Any time', q.t) + [['m', 'Morning · 05:00 – 12:00'], ['e', 'Afternoon · 12:00 – 18:00'], ['n', 'Night · 18:00 – 05:00']].map(function (x) { return op(x[0], x[1], q.t); }).join(''), q.t) +
                '<label class="chk"><input type="checkbox" data-chk="ns"' + (q.ns ? ' checked' : '') + '> Non-stop only</label><label class="chk"><input type="checkbox" data-chk="inf"' + (q.inf ? ' checked' : '') + '> Infant price available</label><label class="chk"><input type="checkbox" data-chk="bag"' + (q.bag ? ' checked' : '') + '> Baggage 30 KG or more</label>' +
                '<div class="fld"><label>SEARCH</label><input data-q="text" placeholder="Keyword or days" value="' + e(q.text) + '"></div>' +
                '<label class="chk"><input type="checkbox" data-act="past"' + (this.showPast ? ' checked' : '') + '> Show past</label></div>';
            var bits = []; if (q.m) { bits.push(ml(q.m)); } if (q.d) { bits.push(this.wday(q.d) + ' ' + q.d.slice(8) + ' ' + MN[+q.d.slice(5, 7) - 1]); } if (q.s && lab[q.s]) { bits.push(lab[q.s]); } if (q.p) { bits.push('up to ' + kk(q.p)); }
            if (this.rowOn()) { var hb = []; if (q.h && hot[q.h]) { hb.push(hot[q.h].name); } if (q.qk.shuttle) { hb.push('free shuttle'); } if (q.qk.near) { hb.push('walking distance'); } if (q.dist) { hb.push('up to ' + q.dist + ' M'); } if (q.md) { hb.push(ms[q.md] || q.md); } bits.push(hb.join(' · ')); }
            if (q.qk.soon) { bits.push('leaving soon'); } if (q.qk.few) { bits.push('few seats'); } if (q.qk.meal) { bits.push('meal included'); } if (q.a) { bits.push(q.a); } if (q.n) { bits.push(q.n + ' days'); } if (q.t) { bits.push({m: 'morning', e: 'afternoon', n: 'night'}[q.t] + ' flight'); } if (q.ns) { bits.push('non-stop'); } if (q.inf) { bits.push('infant price'); } if (q.bag) { bits.push('30 KG+'); }
            this._hnote = this.rowOn() ? bits.filter(function (b, i) { return i >= (q.m ? 1 : 0) + (q.d ? 1 : 0) + (q.s && lab[q.s] ? 1 : 0) + (q.p ? 1 : 0); })[0] || '' : '';
            var sortSel = '<div class="msb"><div class="say"><b>' + list.length + ' package' + (list.length === 1 ? '' : 's') + '</b>' + (bits.length ? ' · ' + e(bits.join(' · ')) : '') + '</div><div class="fld"><label>SORT BY</label><select data-sel="so">' +
                [['d', 'Soonest first'], ['p', 'Cheapest first'], ['n', 'Nearest to Haram'], ['s', 'Most seats']].map(function (x) { return op(x[0], x[1], q.so); }).join('') + '</select></div></div>';
            return main + qk + more + sortSel;
        },

        draw: function () {
            var self = this, e = this.esc.bind(this), q = this.q;
            var list = this.cards.filter(function (g) { return self.passes(g); });
            var near = function (g) { var v = g.opts.filter(function (o) { return self.rowOk(o); }).map(function (o) { var m = self.omet(o); return m.sh ? 5000 : (m.m || 9999); }); return v.length ? Math.min.apply(null, v) : 9999; };
            list.sort(function (a, b) { if (q.so === 'p') { return self.gprice(a) - self.gprice(b); } if (q.so === 's') { return b.seats - a.seats; } if (q.so === 'n') { return near(a) - near(b); } return a.dep < b.dep ? -1 : (a.dep > b.dep ? 1 : 0); });
            /* HKFAST108: draw the first 30 packages at once and the rest as the page is scrolled */
            var sig = JSON.stringify(q) + (this.showPast ? 1 : 0); if (sig !== this._sig) { this._sig = sig; this.lim = 30; } var lim = this.lim || 30, shown = list.slice(0, lim);
            var fh = this.filterHtml(list), hn = this._hnote || '';
            var h = '<div class="hero"><div><h2>Umrah Packages</h2><p>Live Umrah packages with flights, hotels and seats open right now.</p></div><div class="dts">' + hkDates() + '<div class="cnt"><b>' + this.cards.filter(function (g) { return self.showPast || !(g.dep && g.dep < self.todayIso()); }).length + '</b><small>LIVE PACKAGES</small></div></div></div>' + fh +
                (list.length ? shown.map(function (g, i) {
                    var g2 = g;
                    if (self.rowOn()) { var best = null, n = 0; g.opts.forEach(function (o) { if (!self.rowOk(o)) { return; } n++; ['S', 'Q', 'T', 'D'].forEach(function (k) { var sp = o.sp[k]; if (sp && (!best || sp.price < best.price)) { best = sp; } }); }); if (best) { g2 = $.extend({}, g, {price: best.price, split: best, hnote: n + ' for ' + hn}); } }
                    if (i === 0 && q.so === 'd' && !q.d) { g2 = $.extend({}, g2, {nx: 1}); }
                    return self.cardHtml(g2, true).replace('<div class="pk-card">', '<div class="pk-card">' + (g2.nx ? '<span class="nx">NEXT DEPARTURE</span>' : ''));
                }).join('') + (list.length > lim ? '<div class="em" data-act="more" style="padding:22px;cursor:pointer;font-weight:700">Showing ' + lim + ' of ' + list.length + ' - scroll or click for more</div>' : '') : '<div class="em">No packages found. Try another month or press Clear.</div>');
            var $r = this.$el.find('.hk-up').html(h);
            var set = function (k, v) {
                if (['p', 'n', 'dist'].indexOf(k) > -1) { v = +v || 0; } q[k] = v;
                if (k === 'm' && q.d && q.m && q.d.slice(0, 7) !== q.m) { q.d = ''; }
                if (k === 'd' && q.d) { q.m = q.d.slice(0, 7); }
                self.draw();
            };
            $r.find('select[data-sel]').on('change', function () { set($(this).data('sel'), $(this).val()); });
            $r.find('.dd').on('click', function (ev) { ev.stopPropagation(); var $p = $(this).next('.pp'), was = $p.hasClass('open'); $r.find('.pp.open').removeClass('open'); if (!was) { $p.addClass('open'); } });
            $r.find('.ri').on('click', function () { if ($(this).prop('disabled')) { return; } set($(this).attr('data-pick'), $(this).attr('data-val')); });
            $(document).off('click.hkdd').on('click.hkdd', function (ev) { if (!$(ev.target).closest('.pp,.dd').length) { $('.hk-up .pp.open').removeClass('open'); } });
            $r.find('[data-qk]').on('click', function () { var k = $(this).attr('data-qk'); if (q.qk[k]) { delete q.qk[k]; } else { q.qk[k] = 1; if (k === 'shuttle') { delete q.qk.near; } if (k === 'near') { delete q.qk.shuttle; } } self.draw(); });
            $r.find('[data-more]').on('click', function () { q.more = !q.more; self.draw(); });
            $r.find('[data-chk]').on('change', function () { q[$(this).attr('data-chk')] = $(this).is(':checked') ? 1 : 0; self.draw(); });
            $r.find('input[data-q="text"]').off('change').on('keyup', function (ev) { if (ev.key === 'Enter') { q.text = $(this).val(); self.draw(); } }).on('change', function () { q.text = $(this).val(); self.draw(); });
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
                '#hk-pd table td.hn .hr1 .nm{font-weight:600;font-size:12px;line-height:1.25;align-items:center}#hk-pd table td.hn .hr1 .nm span,#hk-pd table td.hn .hr1 .nm span.wr{white-space:normal;overflow:visible;text-overflow:clip;font-size:12px;line-height:1.25;font-weight:600;overflow-wrap:anywhere}#hk-pd table td.hn .hd{width:112px;font-weight:700}#hk-pd table td.hn .hn{font-weight:700;width:50px}#hk-pd table td.hn .hdet.hpic{right:6px}' +
                '#hk-pd table th{position:sticky;top:-22px;z-index:40;box-shadow:0 4px 8px -4px rgba(7,29,66,.55)}#hk-pd table td{padding:3px 8px}#hk-pd table td.hn{padding:4px 10px}#hk-pd table td.p{padding:3px 4px}#hk-pd .bk{padding:3px 4px}#hk-pd table tr.hkn,#hk-pd table tr.hkx{display:none}@media print{#hk-pd table tr.hkx{display:table-row}#hk-pd .hkf,#hk-pd .hkm{display:none!important}}#hk-pd .hkf{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0 4px}#hk-pd .hkf button{border:1px solid #d9b25f;border-radius:99px;padding:3px 14px;font:700 11px Segoe UI,sans-serif;background:#fff;color:#0b2a5b;cursor:pointer}#hk-pd .hkf button.on{background:#0b2a5b;color:#f3d98b}#hk-pd .hkm{text-align:center;padding:8px}#hk-pd .hkm button{border:1px solid #d9b25f;border-radius:99px;padding:5px 20px;font:800 12px Segoe UI,sans-serif;background:#0b2a5b;color:#f3d98b;cursor:pointer}' +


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
            return '<div class="hm"><div class="hb">' + nm + '<div class="hs"><span class="hd ' + c + '">' + (m.shuttle ? 'Shuttle' : m.m.toLocaleString('en-US') + ' M from Haram') + '</span><span class="hn">' + nights + ' Nights</span></div>' + pic + '</div></div>';
        },

        gallery: function (name) {
            var m = hm(name), e = this.esc.bind(this); if (!m || !m.n) { return; } var i = 1;
            $('.hm-ov').remove();
            function gof(k) { var r = null; (m.groups || []).forEach(function (g) { if (k >= g[1] && k <= g[2]) { r = g; } }); return r; }
            var tb = ''; for (var k = 1; k <= m.n; k++) { var g0 = gof(k); if (g0 && g0[1] === k) { tb += '<span class="hm-gl">' + g0[0] + '</span>'; } tb += '<img data-k="' + k + '" src="' + m.url(k) + '">'; }
            var $o = $('<div class="hm-ov"><div class="hm-bx"><div class="hm-hd"><b>' + e(name) + '</b><span>' + (m.shuttle ? 'Shuttle' : m.m + ' M from Haram') + '</span><button class="hm-x">&times;</button></div><div class="hm-st"><button class="hm-p">&lsaquo;</button><img><button class="hm-nx">&rsaquo;</button></div><div class="hm-ct"></div><div class="hm-tb">' + tb + '</div>' + '</div></div>').appendTo('body');
            if (m.groups) { $o.find('.hm-st').before('<div class="hm-gr">' + m.groups.map(function (g) { return '<button data-f="' + g[1] + '">' + g[0] + ' (' + (g[2] - g[1] + 1) + ')</button>'; }).join('') + '</div>'); $o.on('click', '.hm-gr button', function () { show(+$(this).data('f')); }); }
            function show(k) { i = (k - 1 + m.n) % m.n + 1; $o.find('.hm-st img').attr('src', m.url(i)); var g1 = gof(i); $o.find('.hm-ct').html(g1 ? '<b>' + g1[0] + '</b> &middot; ' + (i - g1[1] + 1) + ' / ' + (g1[2] - g1[1] + 1) : i + ' / ' + m.n); $o.find('.hm-gr button').removeClass('on').filter(function () { return g1 && +$(this).data('f') === g1[1]; }).addClass('on'); $o.find('.hm-tb img').removeClass('on').filter('[data-k="' + i + '"]').addClass('on'); }
            show(1);
            $(document).off('keydown.hmg').on('keydown.hmg', function (ev) {
                if (!$.contains(document.body, $o[0])) { $(document).off('keydown.hmg'); return; }
                if (ev.key === 'ArrowRight') { show(i + 1); ev.preventDefault(); } else if (ev.key === 'ArrowLeft') { show(i - 1); ev.preventDefault(); } else if (ev.key === 'Escape') { $o.remove(); }
            });
            $o.on('click', '.hm-p', function () { show(i - 1); }).on('click', '.hm-nx', function () { show(i + 1); }).on('click', '.hm-tb img', function () { show(+$(this).data('k')); }).on('click', '.hm-x', function () { $o.remove(); }).on('click', function (ev) { if (ev.target === $o[0]) { $o.remove(); } });
        },

        details: function (key) {
            var g = this.cards.filter(function (x) { return x.key === key; })[0]; if (!g) { return; }
            var e = this.esc.bind(this), self = this, q = this.q;
            var opts = g.opts, fOn = this.rowOn(), hnm = this._hnote || '';
            var rows = opts.map(function (o) {
                var mk = e(o.mk) + (o.mk2 ? ' / ' + e(o.mk2) : ''), hc = self.hcell(o.mk, o.mk2, o.mkN + o.mk2N, 'mk', o.mkD);
                var hmk = hm(o.mk2 ? o.mk + ' / ' + o.mk2 : o.mk); return '<tr data-ok="' + (self.rowOk(o) ? 1 : 0) + '" data-sh="' + (hmk && hmk.shuttle ? 1 : 0) + '" data-m="' + ((hmk && hmk.m) || 0) + '"><td class="hn hb1">' + (o.code ? '<span class="gb" title="' + e(o.no || '') + '">' + e(o.code) + '</span>' : '') + (hc || '' + lg('mk') + mk + '<small>' + e(o.mkD) + ' &nbsp; ' + (o.mkN + o.mk2N) + ' Nights</small>') + '</td>' +
                    '<td class="hn">' + (self.hcell(o.md, '', o.mdN, 'md', o.mdD) || '' + lg('md') + e(o.md) + '<small>' + e(o.mdD) + ' &nbsp; ' + o.mdN + ' Nights</small>') + '</td>' +
                    '<td class="p">' + self.cell(o.sp.S) + '</td><td class="p">' + self.cell(o.sp.Q) + '</td><td class="p">' + self.cell(o.sp.T) + '</td><td class="p">' + self.cell(o.sp.D) + '</td><td class="p"><button class="bk" data-b="' + o.id + '"><b>' + o.seats + '</b><small>Seats Available</small></button></td></tr>';
            }).join('');
            var now = new Date(), mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], hh = now.getHours() % 12 || 12;
            var gen = 'Generated ' + now.getDate() + ' ' + mo[now.getMonth()] + ' ' + now.getFullYear() + ', ' + (hh < 10 ? '0' : '') + hh + ':' + (now.getMinutes() < 10 ? '0' : '') + now.getMinutes() + (now.getHours() >= 12 ? ' PM' : ' AM');
            $('#hk-pd').remove();
            var $m = $('<div id="hk-pd"><div class="bx"><div class="bar"><button class="pp"><i class="fas fa-print"></i> Print / Save PDF</button><button class="cl"><i class="fas fa-times"></i> Close</button></div>' +
                this.cardHtml(g) +
                '<div class="ps"><span class="t">Per Person Price (Includes Visa, Ticket, Accommodation &amp; Transport)</span><span class="ln"></span>' +
                (g.child ? '<span class="ch">Child Without Bed: ' + this.nf(g.child) + '</span>' : '') + (g.infant ? '<span class="ch">Infant: ' + this.nf(g.infant) + '</span>' : '') + '</div>' +
                (fOn ? '<div class="hfo"><span>Showing only <em>' + e(hnm) + '</em> &middot; <b class="ha"></b> of ' + opts.length + ' rows</span><button data-fo>Show all ' + opts.length + ' hotels</button></div>' : '') + '<div class="hkf"><button class="on" data-f="all">All hotels</button><button data-f="sh">Shuttle</button><button data-f="700">Up to 700 M</button><button data-f="1500">Up to 1,500 M</button></div>' + '<table><colgroup><col style="width:34%"><col style="width:34%"><col style="width:6%"><col style="width:6%"><col style="width:6%"><col style="width:6%"><col style="width:8%"></colgroup><thead><tr><th>MAKKAH HOTEL</th><th>MADINAH HOTEL</th><th>SHARING</th><th>QUAD</th><th>TRIPLE</th><th>DOUBLE</th><th>BOOK</th></tr></thead><tbody>' + rows + '</tbody></table><div class="hkm" style="display:none"><button>Show <b></b> more</button></div>' +
                '<div class="gen">' + gen + '</div></div></div>');
            (function () { /* HKFLT123: filter buttons and a short list with Show more */
                var $tr = $m.find('tbody tr'), cap = 8, fl = 'all', showAll = !fOn;
                if ($tr.length <= 5 || fOn) { $m.find('.hkf').hide(); }
                function app() {
                    var tot = 0;
                    $tr.each(function () {
                        var $r = $(this), mm = +$r.data('m') || 0, sh = +$r.data('sh') || 0;
                        var ok = (showAll || +$r.data('ok')) && (fl === 'all' || (fl === 'sh' && sh) || (fl === '700' && !sh && mm && mm <= 700) || (fl === '1500' && !sh && mm && mm <= 1500));
                        $r.toggleClass('hkn', !ok);
                        if (ok) { tot++; $r.toggleClass('hkx', tot > cap); } else { $r.removeClass('hkx'); }
                    });
                    var more = tot - cap;
                    $m.find('.hkm').toggle(more > 0).find('b').text(more > 0 ? more : '');
                    if (fOn) { $m.find('.ha').text(tot); }
                }
                $m.on('click', '.hkf button', function () { fl = String($(this).data('f')); cap = 8; $m.find('.hkf button').removeClass('on'); $(this).addClass('on'); app(); });
                $m.on('click', '.hkm button', function () { cap = 1e9; app(); });
                $m.on('click', '.hfo button', function () { showAll = !showAll; cap = 8; $(this).text(showAll ? 'Show only ' + hnm : 'Show all ' + opts.length + ' hotels'); $m.find('.hfo span').css('opacity', showAll ? .45 : 1); app(); });
                app();
            })();
            self.hmCss();
            $m.on('click', '.th', function () { self.gallery($(this).data('gal')); });
            var prevOv = document.body.style.overflow, closeM = function () { $(document).off('keydown.hkpd'); $(window).off('resize.hkpd'); document.body.style.overflow = prevOv; $m.remove(); };
            $(document).off('keydown.hkpd').on('keydown.hkpd', function (ev) {
                if (ev.key !== 'Escape' && ev.keyCode !== 27) { return; }
                if (!$.contains(document.body, $m[0])) { $(document).off('keydown.hkpd'); return; }
                if ($('.hm-ov').length) { return; }
                closeM();
            });
            $m.on('click', '.cl', closeM);
            $m.on('click', function (ev) { if (ev.target === $m[0]) { closeM(); } });
            $m.on('click', '.bk', function () { window.location.hash = '#CPackageBooking/book/id=' + $(this).data('b'); closeM(); });
            $m.on('click', '.pp', function () { window.print(); });
            document.body.style.overflow = 'hidden';
            $('body').append($m);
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
