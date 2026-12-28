define('custom:views/c-package/umrah6', ['view'], function (Dep) {
    var HKLGK = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgcm9sZT0iaW1nIiBhcmlhLWxhYmVsPSJLYWFiYSI+CiAgPGRlZnM+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImtsIiB4MT0iMCIgeTE9IjAiIHgyPSIxIiB5Mj0iMCI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMmIyYjJlIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMTExMTEzIi8+PC9saW5lYXJHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ia3IiIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIwIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiMxYjFiMWUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwNTA1MDYiLz48L2xpbmVhckdyYWRpZW50PgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJrZyIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2YzZDk4YiIvPjxzdG9wIG9mZnNldD0iLjUiIHN0b3AtY29sb3I9IiNkOWIyNWYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNhOTdjMmEiLz48L2xpbmVhckdyYWRpZW50PgogIDwvZGVmcz4KICA8ZWxsaXBzZSBjeD0iNTEiIGN5PSI4NiIgcng9IjQyIiByeT0iNCIgZmlsbD0iIzAwMCIgb3BhY2l0eT0iLjE2Ii8+CiAgPHBvbHlnb24gcG9pbnRzPSIxMiwzMCA1MiwzOCA1Miw4OCAxMiw4MCIgZmlsbD0idXJsKCNrbCkiLz4KICA8cG9seWdvbiBwb2ludHM9IjUyLDM4IDkwLDI4IDkwLDc2IDUyLDg4IiBmaWxsPSJ1cmwoI2tyKSIvPgogIDxwb2x5Z29uIHBvaW50cz0iMTIsMzAgNTAsMjIgOTAsMjggNTIsMzgiIGZpbGw9IiMzYTNhM2YiLz4KICA8cG9seWdvbiBwb2ludHM9IjEyLDQwIDUyLDQ4IDUyLDU3IDEyLDQ5IiBmaWxsPSJ1cmwoI2tnKSIvPgogIDxwb2x5Z29uIHBvaW50cz0iNTIsNDggOTAsMzggOTAsNDcgNTIsNTciIGZpbGw9InVybCgja2cpIiBvcGFjaXR5PSIuOSIvPgogIDxnIHN0cm9rZT0iI2Q5YjI1ZiIgc3Ryb2tlLXdpZHRoPSIuNyIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iLjg1Ij4KICAgIDxwb2x5bGluZSBwb2ludHM9IjEyLDQ0LjUgNTIsNTIuNSA5MCw0Mi41Ii8+CiAgPC9nPgogIDxnIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4wNyIgc3Ryb2tlLXdpZHRoPSIuNiI+CiAgICA8bGluZSB4MT0iMjIiIHkxPSI1MCIgeDI9IjIyIiB5Mj0iODIiLz48bGluZSB4MT0iMzIiIHkxPSI1MiIgeDI9IjMyIiB5Mj0iODQiLz48bGluZSB4MT0iNDIiIHkxPSI1NCIgeDI9IjQyIiB5Mj0iODYiLz4KICAgIDxsaW5lIHgxPSI2MiIgeTE9IjU4IiB4Mj0iNjIiIHkyPSI4NSIvPjxsaW5lIHgxPSI3MiIgeTE9IjU1IiB4Mj0iNzIiIHkyPSI4MiIvPjxsaW5lIHgxPSI4MiIgeTE9IjUyIiB4Mj0iODIiIHkyPSI3OSIvPgogIDwvZz4KICA8cG9seWdvbiBwb2ludHM9IjY0LDY2LjUgNzYsNjMuNSA3Niw3OCA2NCw4MS41IiBmaWxsPSJ1cmwoI2tnKSIvPgogIDxwb2x5Z29uIHBvaW50cz0iNjYuNSw2OSA3My41LDY3LjIgNzMuNSw3NiA2Ni41LDc4IiBmaWxsPSIjOGE2NDIwIiBvcGFjaXR5PSIuNTUiLz4KPC9zdmc+Cg==', HKLGM = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgcm9sZT0iaW1nIiBhcmlhLWxhYmVsPSJHcmVlbiBkb21lIG9mIE1hc2ppZCBhbi1OYWJhd2kiPgogIDxkZWZzPgogICAgPHJhZGlhbEdyYWRpZW50IGlkPSJkZyIgY3g9Ii42MiIgY3k9Ii4zOCIgcj0iLjc1Ij48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNiN2UwNGEiLz48c3RvcCBvZmZzZXQ9Ii4yOCIgc3RvcC1jb2xvcj0iIzNmYWUzZiIvPjxzdG9wIG9mZnNldD0iLjciIHN0b3AtY29sb3I9IiMxYjdkMmUiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwZTVhMjIiLz48L3JhZGlhbEdyYWRpZW50PgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJkZCIgeDE9IjAiIHkxPSIwIiB4Mj0iMCIgeTI9IjEiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzJhOWEzYyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzBlNWEyMiIvPjwvbGluZWFyR3JhZGllbnQ+CiAgICA8bGluZWFyR3JhZGllbnQgaWQ9ImRnb2xkIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZjNkOThiIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjYjg4NjJkIi8+PC9saW5lYXJHcmFkaWVudD4KICA8L2RlZnM+CiAgPGVsbGlwc2UgY3g9IjUwIiBjeT0iOTMiIHJ4PSI0MCIgcnk9IjMuNSIgZmlsbD0iIzAwMCIgb3BhY2l0eT0iLjE2Ii8+CiAgPHJlY3QgeD0iNDkiIHk9IjUiIHdpZHRoPSIyIiBoZWlnaHQ9IjE0IiBmaWxsPSJ1cmwoI2Rnb2xkKSIvPgogIDxjaXJjbGUgY3g9IjUwIiBjeT0iNiIgcj0iMyIgZmlsbD0idXJsKCNkZ29sZCkiLz4KICA8cGF0aCBkPSJNMTkgNzAgQzE5IDQyIDM0IDI2IDUwIDE5IEM2NiAyNiA4MSA0MiA4MSA3MCBaIiBmaWxsPSJ1cmwoI2RnKSIvPgogIDxwYXRoIGQ9Ik0zMCA2NiBDMzEgNDggNDAgMzYgNTAgMjciIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLW9wYWNpdHk9Ii4xOCIgc3Ryb2tlLXdpZHRoPSIyIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz4KICA8ZyBzdHJva2U9IiMwZTVhMjIiIHN0cm9rZS1vcGFjaXR5PSIuMzUiIHN0cm9rZS13aWR0aD0iLjciIGZpbGw9Im5vbmUiPgogICAgPHBhdGggZD0iTTUwIDE5IEM0MiAzNCAzOCA1MiAzOCA3MCIvPjxwYXRoIGQ9Ik01MCAxOSBDNTggMzQgNjIgNTIgNjIgNzAiLz4KICAgIDxwYXRoIGQ9Ik01MCAxOSBDMzYgMzYgMjggNTQgMjggNzAiLz48cGF0aCBkPSJNNTAgMTkgQzY0IDM2IDcyIDU0IDcyIDcwIi8+CiAgPC9nPgogIDxyZWN0IHg9IjE1IiB5PSI3MCIgd2lkdGg9IjcwIiBoZWlnaHQ9IjQiIGZpbGw9InVybCgjZGdvbGQpIi8+CiAgPHJlY3QgeD0iMTciIHk9Ijc0IiB3aWR0aD0iNjYiIGhlaWdodD0iMTIiIGZpbGw9InVybCgjZGQpIi8+CiAgPGcgZmlsbD0iIzBlNWEyMiIgb3BhY2l0eT0iLjQ1Ij4KICAgIDxyZWN0IHg9IjI0IiB5PSI3NyIgd2lkdGg9IjYiIGhlaWdodD0iNyIgcng9IjMiLz48cmVjdCB4PSIzNiIgeT0iNzciIHdpZHRoPSI2IiBoZWlnaHQ9IjciIHJ4PSIzIi8+PHJlY3QgeD0iNDciIHk9Ijc3IiB3aWR0aD0iNiIgaGVpZ2h0PSI3IiByeD0iMyIvPjxyZWN0IHg9IjU4IiB5PSI3NyIgd2lkdGg9IjYiIGhlaWdodD0iNyIgcng9IjMiLz48cmVjdCB4PSI3MCIgeT0iNzciIHdpZHRoPSI2IiBoZWlnaHQ9IjciIHJ4PSIzIi8+CiAgPC9nPgogIDxyZWN0IHg9IjEzIiB5PSI4NiIgd2lkdGg9Ijc0IiBoZWlnaHQ9IjQiIHJ4PSIxIiBmaWxsPSJ1cmwoI2Rnb2xkKSIvPgo8L3N2Zz4K';


    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var TYPES = [['Sharing', 'SHARING'], ['Double', 'DOUBLE'], ['Triple', 'TRIPLE'], ['Quad', 'QUAD']];


    /* Photos, map and distance of each HOTEL (not of a whole line of the rates sheet): a sheet line such as
       "JADA KHALIL / DIYAR MATAR / WHITE LION OR SIMILAR" is split into its hotels and every hotel with photos or a map is shown with its own name. */
    var R = 'client/custom/res/hotels/';
    var COMP = {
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
        m.url = function (k) { return m.urls[k - 1]; };
        m.dir = m.maps[0][1];
        HCACHE[key] = m; return m;
    }

    return Dep.extend({

        templateContent: '<div class="hk-um"></div>',

        setup: function () {
            this.plan = null; this.showPast = false; this.airlines = []; this.tab = 'prices'; this.counts = {}; this.dirty = false;
        },

        uid: function () { return 'x' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); },
        esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); },
        nf: function (n) { return n ? Number(n).toLocaleString('en-US', {maximumFractionDigits: 2}) : '-'; },

        pretty: function (iso) {
            var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? parseInt(m[3], 10) + ' ' + MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1] : '';
        },
        toDmy: function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; },
        toIso: function (dmy) {
            var m = /^\s*(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})\s*$/.exec(dmy || ''); if (!m) { return ''; }
            var d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1])); if (d.getUTCDate() !== +m[1] || d.getUTCMonth() !== +m[2] - 1) { return ''; }
            return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
        },
        autoNights: function (g) {
            var a = Date.parse(g.outDate), b = Date.parse(g.inDate); if (!a || !b) { return; }
            var days = Math.round((b - a) / 86400000);
            g.mdNights = days <= 15 ? 6 : 8; g.mkNights = days <= 15 ? 9 : (days === 18 ? 11 : days - 8);
        },

        /* ---------- price rule: same as the workbook ---------- */
        room: function (h, t) {
            var r = +h.room || 0, ov = {Double: h.dbl, Triple: h.tpl, Quad: h.qd, Quint: h.qn}[t], v;
            if ((Array.isArray(h.types) ? h.types : ['Sharing', 'Double', 'Triple', 'Quad']).indexOf(t) < 0) { return 0; }
            if (ov !== undefined && +ov > 0) { v = +ov; }
            else { v = t === 'Sharing' ? (+h.sharing || 0) : t === 'Quad' ? r / 4 : t === 'Quint' ? r / 5 : t === 'Triple' ? r / 3 : r / 2; }
            return Math.floor(v + 0.5);
        },
        /** what the box shows when it is empty: the Room Rate divided by 2, 3, 4 or 5 */
        calcRoom: function (h, t) { var r = +h.room || 0; return r ? this.nf(Math.floor((t === 'Quad' ? r / 4 : t === 'Quint' ? r / 5 : t === 'Triple' ? r / 3 : r / 2) + 0.5)) : ''; },
        mround: function (x, m) { return m > 0 ? Math.floor(x / m + 0.5) * m : x; },
        /** nights of a hotel pair: a pair can carry its own split (Wedam 12 + 8) used by flights with the same total nights */
        nightsFor: function (g, c) {
            var mk = +g.mkNights || 0, md = +g.mdNights || 0, out = [mk, md];
            ((c && c.nights) || []).forEach(function (n) { if (n && +n[0] + +n[1] === mk + md && mk + md > 0) { out = [+n[0], +n[1]]; } });
            return out;
        },
        price: function (g, mk, md, t, fare, c) {
            var r = this.bookFor(g).rates, a = this.room(mk, t), b = this.room(md, t), nt = this.nightsFor(g, c);
            if (a <= 0 || b <= 0 || !(fare > 0)) { return 0; }
            var sar = a * nt[0] + b * nt[1] + (+r.visa || 0) + (+r.ziarat || 0), roe = +r.roe > 0 ? +r.roe : 1;
            return this.mround(sar * roe + fare, +r.rounding || 0) + (+r.transport || 0);
        },

        afterRender: function () {
            this.css(); this.bind(); this.load(); this.autoApi();
        },

        /* HKMON75 - live API summary: Pakistan time, countdown to the next automatic sync, month table */
        pkt: function (ts, at) {
            var d = ts ? new Date(ts * 1000) : (at ? new Date(String(at).replace(' ', 'T') + 'Z') : null);
            if (!d || isNaN(d.getTime())) { return 'NEVER'; }
            return d.toLocaleString('en-GB', {timeZone: 'Asia/Karachi', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false}).replace(',', '').toUpperCase();
        },
        apiBar: function () {
            var a = this.api, e = this.esc.bind(this), cn = a.counts || {};
            if (!a.enabled) { return '<div class="apiline">SHEET IS THE SOURCE. LAST SYNC: ' + e(this.pkt(a.ts, a.at)) + ' &middot; ' + e(a.message || '') + '</div>'; }
            return '<div class="apiline' + (a.ok === false ? ' bad' : '') + '" style="display:flex;flex-wrap:wrap;gap:8px 26px;align-items:center"><span style="color:' + (a.ok === false ? '#b42318' : '#1a7f37') + '">&#9679; AUTO SYNC IS ON</span><span>LAST SYNC: ' + e(this.pkt(a.ts, a.at)) + '</span><span>NEXT SYNC IN: <b class="apinext">-</b></span>' +
                '<span>RESULT: ' + (cn.rows != null ? (+cn.rows).toLocaleString('en-US') + ' PACKAGES READ &middot; ' + (cn.created || 0) + ' NEW &middot; ' + (cn.updated || 0) + ' CHANGED &middot; ' + (cn.closed || 0) + ' CLOSED' : e(a.message || '').toUpperCase()) + '</span></div>';
        },
        tick: function () {
            var self = this;
            if (this._tickT) { clearInterval(this._tickT); }
            var f = function () {
                var el = self.$el.find('.apinext'); if (!el.length) { return; }
                var ts = (self.api || {}).ts; if (!ts) { el.text('WITHIN A MINUTE'); return; }
                var r = ts + 60 - Math.floor(Date.now() / 1000);
                el.text(r > 0 ? Math.floor(r / 60) + ':' + ('0' + (r % 60)).slice(-2) : 'ANY MOMENT');
            };
            f(); this._tickT = setInterval(f, 1000);
        },
        loadMonths: function () { var self = this; Espo.Ajax.getRequest('UmrahPlan/action/apiMonths').then(function (r) { self.months = r.months || []; if (self.plan && (self.api || {}).enabled) { self.draw(); } }, function () {}); },
        monthTable: function () {
            var M = this.months, nf = function (n) { return (+n || 0).toLocaleString('en-US'); }, names = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
            if (!M) { this.loadMonths(); return '<div class="card"><p class="note">LOADING THE MONTHS...</p></div>'; }
            var t = {flights: 0, seats: 0, sold: 0, left: 0}, rows = M.map(function (m) {
                ['flights', 'seats', 'sold', 'left'].forEach(function (k) { t[k] += m[k]; });
                var y = m.month.split('-'), pc = m.seats ? Math.round(m.sold * 100 / m.seats) : 0, ch = m.changed ? m.changed.slice(8, 10) + ' ' + names[+m.changed.slice(5, 7) - 1].slice(0, 3) + ' ' + m.changed.slice(11) : '';
                return '<tr><td>' + names[+y[1] - 1] + ' ' + y[0] + '</td><td>' + nf(m.flights) + '</td><td>' + nf(m.seats) + '</td><td>' + nf(m.sold) + '</td><td>' + nf(m.left) + '</td><td>' + pc + '%</td><td>' + ch + '</td></tr>';
            }).join('');
            return '<div class="card" style="padding:0;overflow:hidden"><table class="hkmon" style="width:100%;border-collapse:collapse;font-size:13px"><tr><th>Departure month</th><th>Packages</th><th>Total seats</th><th>Sold</th><th>Seats left</th><th>Sold %</th><th>Last change (PKT)</th></tr>' + rows +
                '<tr class="tt"><td>TOTAL</td><td>' + nf(t.flights) + '</td><td>' + nf(t.seats) + '</td><td>' + nf(t.sold) + '</td><td>' + nf(t.left) + '</td><td>' + (t.seats ? Math.round(t.sold * 100 / t.seats) : 0) + '%</td><td></td></tr></table>' +
                '<div style="padding:10px 16px;font-size:12px;color:#5f7391;border-top:1px solid #edf1f7">1 PACKAGE = ONE CARD ON THE UMRAH PACKAGES (LIVE) SCREEN: ONE FLIGHT WITH ALL ITS HOTEL OPTIONS. ITS SEATS ARE COUNTED ONCE, THE SAME SEATS SHOWN ON THE CARD AND UNDER EVERY BOOK BUTTON. ALL TIMES IN PAKISTAN TIME. THE TABLE REFRESHES BY ITSELF.</div></div>';
        },

        /* HKAUTO73: the screen follows the automatic sync by itself - status line and counters update when the server has synced */
        autoApi: function () {
            var self = this; if (this._apiTimer) { return; }
            this._apiTimer = setInterval(function () {
                if (document.hidden || !self.plan) { return; }
                Espo.Ajax.getRequest('UmrahPlan/action/apiStatus').then(function (s) {
                    var changed = self.api && s && s.at !== self.api.at;
                    self.api = s;
                    if (!changed) { return; }
                    Espo.Ajax.getRequest('UmrahPlan/Data').then(function (r) { self.counts = r.packages; self.months = null; self.draw(); }, function () { self.draw(); });
                }, function () {});
            }, 20000);
        },

        onRemove: function () { if (this._apiTimer) { clearInterval(this._apiTimer); this._apiTimer = null; } if (this._tickT) { clearInterval(this._tickT); this._tickT = null; } },

        load: function () {
            Espo.Ajax.getRequest('UmrahPlan/Data').then(function (r) {
                this.loadApi(); this.plan = r.plan; this.plan.books = this.plan.books || {}; this.plan.effFrom = this.plan.effFrom || '0000-00'; this.airlines = r.airlines; this.counts = r.packages; if (!(+this.plan.rates.roe > 1)) { this.plan.rates.roe = 75; } this.initPeriods();
                /* a group on a code-only airline (PK, 9P ...) moves to the airline with the logo and details (PIA, FLY JINNAH ...) */
                var A = this.airlines, byId = {}; A.forEach(function (a) { byId[a.id] = a; });
                this.plan.groups.forEach(function (g) {
                    var a = byId[g.airlineId]; if (!a || a.logo) { return; }
                    var b = A.filter(function (x) { return x.code === a.code && x.logo; })[0];
                    if (b) { g.airlineId = b.id; this.dirty = true; }
                }.bind(this));
                Espo.Ajax.getRequest('UmrahPlan/action/groups').then(function (m) { this.mg = m.groups || []; this.draw(); }.bind(this), function () { this.mg = []; this.draw(); }.bind(this));
            }.bind(this), function () { this.$el.find('.hk-um').html('<div class="em">YOU DO NOT HAVE ACCESS TO UMRAH PACKAGES.</div>'); }.bind(this));
        },

        css: function () {
            if ($('#hk-um-css').length) { return; }
            $('head').append('<style id="hk-um-css">' +
                '.hk-um .hm{display:flex;gap:10px;align-items:center}.hk-um .hm .th{position:relative;flex:0 0 78px;height:58px;border-radius:8px;overflow:hidden;cursor:pointer;border:1px solid #d9b25f}.hk-um .hm .th img{width:100%;height:100%;object-fit:cover;display:block}.hk-um .hm .th i{position:absolute;left:0;right:0;bottom:0;background:rgba(7,29,66,.85);color:#f3d98b;font:700 9px/14px Segoe UI,sans-serif;text-align:center;font-style:normal}' +
                '.hk-um b.nm i{margin-right:7px;font-size:15px;color:#0b2a5b}.hk-um b.nm img.hkic{height:24px;width:24px;object-fit:contain;vertical-align:middle;margin-right:7px}.hk-um b.nm i.fa-kaaba{background:linear-gradient(#111 68%,#d9a02f 68%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}.hk-um b.nm i.fa-mosque{color:#1a7f45}' +
                '.hk-um .hmr{display:flex;gap:5px;flex-wrap:wrap;margin-top:4px}.hk-um .ch{font:700 10px/1 Segoe UI,sans-serif;padding:4px 7px;border-radius:10px;text-decoration:none;white-space:nowrap}.hk-um .ch.g{background:#dff5e5;color:#17703a}.hk-um .ch.a{background:#fdf1d3;color:#8a5b00}.hk-um .ch.r{background:#fde2e2;color:#a12626}.hk-um .ch.w{background:#e8eefb;color:#1d3f85}.hk-um .ch.k{background:#071d42;color:#f3d98b}.hk-um .ch.k{font-weight:400}.hk-um b.nm{font-weight:800;font-size:13px;color:#071d42}.hk-um .hms{font-size:10px;color:#6b7280;margin-top:3px}' +
                '.hm-gr{display:flex;gap:8px;padding:10px 14px;background:#f3f6fc}.hm-gr button{border:1px solid #c9d6ee;background:#fff;color:#0b2a5b;font:700 12px Segoe UI,sans-serif;padding:7px 14px;border-radius:16px;cursor:pointer}.hm-gr button.on{background:#071d42;color:#f3d98b;border-color:#071d42}.hm-ct b{color:#0b2a5b;font-size:14px}.hm-ct{font-size:13px!important}.hm-tb{align-items:center}.hm-gl{flex:0 0 auto;font:700 10px Segoe UI,sans-serif;color:#fff;background:#d9a02f;padding:4px 8px;border-radius:4px;margin:0 2px 0 8px;writing-mode:horizontal-tb;white-space:nowrap}.hm-gl:first-child{margin-left:0}' +
                '.hk-um .hm .hbx{flex:1;min-width:0}.hk-um .hr1{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.hk-um .hr1 .nm{flex:1;min-width:0}.hk-um .hic{display:inline-flex;gap:5px;align-items:center;flex:none}.hk-um .hmr .ch.pn,.hk-um .hic .ch.pn{width:24px;height:24px;border-radius:50%;padding:0;display:inline-flex;align-items:center;justify-content:center;background:#0b2a5b;color:#f3d98b;font-size:11px;line-height:1;text-decoration:none}.hk-um .hic .ch.pn i{margin:0;padding:0;line-height:1;display:block;width:auto;text-align:center}' +
                '.hk-um .gr{display:inline-flex;align-items:center;justify-content:center;width:46px;height:46px;border-radius:50%;box-sizing:border-box;background:#071d42;color:#f3d98b;border:2px solid #d9b25f;font:800 11px/1 Segoe UI,sans-serif;box-shadow:0 2px 6px rgba(0,0,0,.25)}' +
                '.hk-um .hm .th.nop{background:#eef2f9;cursor:default;border-style:dashed}.hk-um .hm .th.nop i{background:none;color:#64748b;top:20px;bottom:auto}' +
                '.hk-um .hm .th.pb{position:static;flex:none;width:auto;height:24px;border-radius:99px;background:#fff8e6;border:1px solid #d9b25f;color:#0b2a5b;font:800 10.5px/22px Segoe UI,sans-serif;padding:0 9px;display:inline-flex;align-items:center;gap:4px;overflow:visible}.hk-um .hm .th.pb .fas{font-size:11px}.hk-um .hmr{align-items:center}.hk-um .hmr .ch.pn{width:24px;height:24px;border-radius:50%;padding:0;display:inline-flex;align-items:center;justify-content:center;background:#0b2a5b;color:#f3d98b;font-size:11px;text-decoration:none}.hk-um .hmr .ch.pn i{margin:0}' +
                '.hm-ov{position:fixed;inset:0;background:rgba(7,29,66,.78);z-index:3000;display:flex;align-items:center;justify-content:center}.hm-bx{background:#fff;border-radius:14px;width:min(860px,94vw);max-height:94vh;overflow:auto;border-bottom:5px solid #d9b25f;font-family:Segoe UI,sans-serif}.hm-hd{background:#071d42;color:#f3d98b;padding:12px 18px;display:flex;gap:14px;align-items:center;border-radius:14px 14px 0 0}.hm-hd b{font-size:17px}.hm-hd span{color:#dbe6fb;font-size:12px;flex:1}.hm-x{background:none;border:0;color:#fff;font-size:26px;cursor:pointer}' +
                '.hm-st{position:relative;background:#000;display:flex;align-items:center;justify-content:center;height:min(44vh,380px)}.hm-st img{max-width:100%;max-height:100%}.hm-p,.hm-nx{position:absolute;top:50%;transform:translateY(-50%);background:rgba(7,29,66,.7);color:#fff;border:0;font-size:30px;width:42px;height:62px;cursor:pointer}.hm-p{left:0}.hm-nx{right:0}.hm-ct{text-align:center;font-size:12px;color:#6b7280;padding:6px}' +
                '.hm-tb{display:flex;gap:6px;overflow-x:auto;padding:4px 14px 12px}.hm-tb img{height:54px;border-radius:6px;opacity:.55;cursor:pointer;border:2px solid transparent}.hm-tb img.on{opacity:1;border-color:#d9b25f}.hm-mp{display:block;margin:0 14px 14px;text-align:center;background:#071d42;color:#f3d98b;padding:10px;border-radius:8px;font-weight:700;text-decoration:none}' +
                
                '.hk-um{padding:4px 2px 60px;color:#1f2937}' +
                '.hk-um .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:18px 26px;color:#fff;border-bottom:5px solid #d9b25f;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px}' +
                '.hk-um .hero h2{margin:0;font-size:25px;font-weight:800;color:#f3d98b}.hk-um .hero p{margin:3px 0 0;color:#dbe6fb;font-size:13px}' +
                '.hk-um .cnt{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.hk-um .cn{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:12px;padding:6px 16px;text-align:center}.hk-um .cn b{display:block;font-size:21px;color:#f3d98b}.hk-um .cn small{font-size:10.5px;letter-spacing:1px}' +
                '.hk-um .sv{height:46px;border:1px solid #d9b25f;border-radius:10px;padding:0 24px;font-weight:800;background:linear-gradient(135deg,#d9a02f,#f3d98b);color:#0b2a5b;cursor:pointer;font-size:14px}.hk-um .sv[disabled]{opacity:.55}' +
                '.hk-um .tabs{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}.hk-um .tabs button{border:1px solid #d9dfeb;background:#fff;border-radius:10px;padding:10px 20px;font-weight:700;color:#0b2a5b;cursor:pointer}.hk-um .tabs button.on{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border-color:#d9b25f}' +
                '.hk-um .card{background:#fff;border-left:6px solid #d9b25f;border-radius:14px;box-shadow:0 4px 18px rgba(11,42,91,.12);padding:16px 20px;margin-bottom:18px;overflow-x:auto}' +
                '.hk-um h4{margin:0 0 10px;font-size:15px;font-weight:800;color:#0b2a5b;letter-spacing:.5px}.hk-um .note{color:#64748b;font-size:12.5px;margin:0 0 12px}' +
                '.hk-um table{width:100%;border-collapse:separate;border-spacing:0 4px}.hk-um th{background:#0b2a5b;color:#f3d98b;font-size:11.5px;padding:9px 8px;text-align:center;white-space:nowrap;letter-spacing:.5px}' +
                '.hk-um td{background:#f4f8ff;padding:5px 6px;font-size:12.5px;font-weight:700;color:#0b2a5b;text-align:center}.hk-um td.l{text-align:left}' +
                '.hk-um td input,.hk-um td select{width:100%;min-width:70px;height:36px;border:1px solid #d9dfeb;border-radius:8px;padding:0 8px;background:#fff;font-size:12.5px;color:#0b2a5b;text-transform:uppercase}' +
                '.hk-um td select{min-width:125px}.hk-um td input.n{text-align:right}.hk-um td .dt{display:block;font-size:10.5px;color:#64748b;font-weight:500;margin-top:2px;text-transform:none}' +
                '.hk-um .hk-bad{border:2px solid #c0392b!important;background:#fff1f0!important}.hk-um .badmsg{display:block;color:#c0392b;font-size:11px;font-weight:700;margin-top:2px;text-transform:none}' +
                '.hk-um .add{border:1px dashed #d9b25f;background:#fffaf0;color:#0b2a5b;font-weight:800;border-radius:10px;padding:9px 20px;cursor:pointer;margin-top:8px}' +
                '.hk-um .del{border:0;background:#fde8e6;color:#c0392b;border-radius:8px;width:34px;height:34px;cursor:pointer;font-weight:800}' +
                '.hk-um .rates{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}.hk-um .rates label{display:block;font-size:11.5px;font-weight:800;color:#64748b;letter-spacing:.5px;margin-bottom:4px}.hk-um .rates input{width:100%;height:44px;border:1px solid #d9dfeb;border-radius:10px;padding:0 12px;font-size:16px;font-weight:800;color:#0b2a5b}' +
                '.hk-um .gh{display:flex;flex-wrap:wrap;gap:8px 22px;align-items:center;margin-bottom:8px;color:#0b2a5b}.hk-um .gh b{font-size:16px}.hk-um .gh span{background:#e8eefb;border-radius:14px;padding:2px 12px;font-size:12px;font-weight:700}.hk-um .gh .op{background:#dff5e6;color:#1a7f45}.hk-um .gh .cl{background:#fde8e6;color:#c0392b}' +
                '.hk-um td.p{background:#fff;border:1px solid #cbd5e1;font-size:13.5px}' +
                '.hk-um .pstbar{display:flex;align-items:center;gap:14px;flex-wrap:wrap;background:#fffaf0;border:1px solid #ecd9a8;border-radius:10px;padding:8px 14px;margin-bottom:12px;color:#0b2a5b;font-weight:800;font-size:12px}.hk-um .pstbar span{font-weight:500;color:#64748b}.hk-um .pstbar input{margin-right:6px}' +
                '.hk-um td.rt{white-space:nowrap}.hk-um td.rt .rk{display:inline-block;margin:0 6px 0 0;vertical-align:middle}.hk-um td.rt .rk input{width:18px;min-width:0;height:18px;margin:0;vertical-align:middle}.hk-um td.rt input.n{width:calc(100% - 26px);vertical-align:middle}.hk-um td.rt.off input.n{opacity:.4;background:#eef1f6}.hk-um td.dgh{cursor:grab;color:#9aa6bd;font-weight:900;letter-spacing:-2px;width:26px;min-width:26px;text-align:center;user-select:none}.hk-um td.dgh:hover{color:#0b2a5b}.hk-um tr.dgmv{opacity:.45}.hk-um tr.dgover td{box-shadow:inset 0 3px 0 #d9b25f}.hk-um .pchip{border:1px solid #d9b25f;background:#fff;color:#0b2a5b;font-weight:800;border-radius:16px;padding:5px 12px;cursor:pointer;font-size:12px}.hk-um .pchip.on{background:#071d42;color:#f3d98b}.hk-um .upl{background:#071d42;color:#f3d98b;border-style:solid}.hk-um .okc{color:#17703a;font-weight:800}.hk-um .em{text-align:center;color:#64748b;padding:50px}' +
                '#hk-umm{position:fixed;inset:0;z-index:20000;background:rgba(8,20,48,.62);display:flex;align-items:center;justify-content:center;padding:20px}' +
                '#hk-umm .bx{background:#fff;border-radius:16px;border-top:6px solid #d9b25f;max-width:460px;width:100%;padding:24px 26px;box-shadow:0 25px 70px rgba(0,0,0,.45);text-align:center}' +
                '#hk-umm h3{margin:0 0 8px;color:#0b2a5b;font-weight:800}#hk-umm p{color:#334155;font-size:14px;margin:0 0 18px;white-space:pre-line}' +
                '#hk-um .pkdel{margin-left:auto;background:#fff;color:#b42318;border:1px solid #b42318;border-radius:8px;padding:5px 14px;font-weight:800;font-size:12px;cursor:pointer}#hk-um .pkdel:hover{background:#b42318;color:#fff}' +
                '.hk-um .hkmon th{background:#f4f7fc;color:#5f7391;font-size:11px;text-transform:uppercase;letter-spacing:.06em;text-align:center!important;padding:11px 16px;border-bottom:2px solid #dbe4f0}.hk-um .hkmon td{text-align:center!important;padding:11px 16px;border-top:1px solid #edf1f7;color:#0b2a5b}.hk-um .hkmon tr.tt td{font-weight:800;background:#fbf4e4}' +
                '.hk-um .apisync,.hk-um .apimode{height:46px;border:1px solid #d9b25f;border-radius:10px;padding:0 20px;font-weight:800;font-size:13px;cursor:pointer;background:#fff;color:#0b2a5b;margin-right:8px;white-space:nowrap}.hk-um .apimode{background:#0b2a5b;color:#f3d98b}.hk-um .apisync:hover{background:#fbf4e4}.hk-um .apiline{margin:10px 0;padding:9px 16px;border-radius:10px;background:#fbf4e4;border:1px solid #d9b25f;color:#0b2a5b;font-weight:700;font-size:12px}.hk-um .apiline.bad{background:#fdecea;border-color:#b42318;color:#b42318}' +
                '#hk-umm button{border:1px solid #d9b25f;border-radius:10px;padding:10px 28px;font-weight:800;cursor:pointer;margin:0 6px;background:#fff;color:#0b2a5b}#hk-umm button.ok{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '</style>');
        },

        loadApi: function () { var self = this; Espo.Ajax.getRequest('UmrahPlan/action/apiStatus').then(function (s) { if (!self.api || s.at !== self.api.at) { self.months = null; } self.api = s; if (self.plan) { self.draw(); } }, function () {}); },

        modal: function (title, text, cb, wait) {
            $('#hk-umm').remove();
            var $m = $('<div id="hk-umm"><div class="bx"><h3></h3><p></p><div class="bt"></div></div></div>');
            $m.find('h3').text(title); $m.find('p').text(text);
            var close = function () { $m.remove(); };
            if (wait) { /* no buttons while saving */ } else if (cb) { $m.find('.bt').append($('<button>Cancel</button>').on('click', close)).append($('<button class="ok">Confirm</button>').on('click', function () { close(); cb(); })); }
            else { $m.find('.bt').append($('<button class="ok">OK</button>').on('click', close)); }
            $('body').append($m);
        },

        bind: function () {
            var self = this, $e = this.$el;
            $e.on('click', '.tabs button', function () { self.tab = $(this).data('t'); self.draw(); });
            $e.on('click', '.th', function () { self.gallery($(this).data('gal'), $(this).data('first')); });
            $e.on('click', '.pastk', function () { self.showPast = $(this).is(':checked'); self.draw(); });
            $e.on('dragstart', '.dgh', function (ev) { self.drag = {a: $(this).data('a'), i: +$(this).data('i')}; var o = ev.originalEvent; if (o && o.dataTransfer) { o.dataTransfer.effectAllowed = 'move'; try { o.dataTransfer.setData('text/plain', 'row'); } catch (x) {} var tr = $(this).closest('tr')[0]; if (tr && o.dataTransfer.setDragImage) { o.dataTransfer.setDragImage(tr, 10, 10); } } $(this).closest('tr').addClass('dgmv'); });
            $e.on('dragend', '.dgh', function () { self.drag = null; $e.find('tr').removeClass('dgmv dgover'); });
            $e.on('dragover', 'tr', function (ev) { var $h = $(this).find('.dgh').first(); if (self.drag && $h.length && $h.data('a') === self.drag.a) { ev.preventDefault(); $e.find('tr.dgover').removeClass('dgover'); $(this).addClass('dgover'); } });
            $e.on('drop', 'tr', function (ev) { var $h = $(this).find('.dgh').first(); if (self.drag && $h.length && $h.data('a') === self.drag.a) { ev.preventDefault(); var d = self.drag; self.drag = null; self.moveRow(d.a, d.i, +$h.data('i')); } });
            $e.on('click', '.pchip', function () { self.pid = $(this).data('p'); self.draw(); });
            $e.on('click', '.newper', function () { self.newPeriod(); });
            $e.on('click', '.upl', function () { self.$el.find('.uplf').val('').trigger('click'); });
            $e.on('change', '.uplf', function () { if (this.files && this.files[0]) { self.uploadRates(this.files[0]); } });
            $e.on('click', '.pasterows', function () { self.pasteRows(); });
            $e.on('click', '.pkdel', function () {
                var g = String($(this).data('g')), all = g === '*';
                self.modal(all ? 'Delete ALL packages?' : 'Delete this flight group\'s packages?', (all ? 'Every Umrah package will be permanently deleted and all flight groups removed from this sheet.' : 'All packages of this flight group will be permanently deleted and the group removed from this sheet.') + '\n\nPackages that already have a booking are kept. This cannot be undone.', function () {
                    self.modal('Deleting', 'Please wait...', null, true);
                    Espo.Ajax.postRequest('UmrahPlan/action/deletePackages', all ? {all: true} : {id: g}).then(function (r) {
                        self.plan = r.plan; self.plan.books = self.plan.books || {}; self.plan.effFrom = self.plan.effFrom || '0000-00'; self.counts = r.packages; self.dirty = false; self.initPeriods(); self.draw();
                        Espo.Ajax.getRequest('UmrahPlan/action/groups').then(function (m) { self.mg = m.groups || []; self.draw(); });
                        self.modal('Deleted', r.deleted + ' package(s) deleted permanently.' + (r.kept ? '\n' + r.kept + ' package(s) kept because they have a booking.' : ''));
                    }, function (xhr) {
                        var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; self.modal('Not deleted', m || 'The packages could not be deleted.'); if (xhr && xhr.errorIsHandled !== undefined) { xhr.errorIsHandled = true; }
                    });
                });
            });
            $e.on('click', '.apisync', function () {
                self.modal('Syncing', 'Reading the live API. Please wait, this can take up to a minute.', null, true);
                Espo.Ajax.postRequest('UmrahPlan/action/apiSync', {}).then(function (r) {
                    self.api = r.status; self.counts = r.packages; self.draw();
                    self.modal('Synced', r.status.message || 'Done.');
                }, function (xhr) { var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; self.modal('Not synced', m || 'The API could not be read.'); if (xhr && xhr.errorIsHandled !== undefined) { xhr.errorIsHandled = true; } self.loadApi(); });
            });
            $e.on('click', '.apimode', function () {
                var on = !(self.api || {}).enabled;
                self.modal(on ? 'Use the live API?' : 'Use the sheet?', on ? 'Packages, prices, seats, hotels, dates and flights will follow the live API. Sheet packages are closed. They come back if you switch to the sheet.' : 'API packages are closed and the sheet prices are used again.', function () {
                    self.modal('Switching', 'Please wait...', null, true);
                    Espo.Ajax.postRequest('UmrahPlan/action/apiMode', {on: on}).then(function (r) {
                        self.api = r.status; self.counts = r.packages; self.draw(); self.modal('Done', r.status.message || 'Done.');
                    }, function (xhr) { var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; self.modal('Not switched', m || 'The switch failed.'); if (xhr && xhr.errorIsHandled !== undefined) { xhr.errorIsHandled = true; } self.loadApi(); });
                });
            });
            $e.on('click', '.sv', function () { self.save(); });
            $e.on('click', '.add', function () { self.addRow($(this).data('a'), $(this).data('c')); });
            $e.on('click', '.del', function () {
                var a = $(this).data('a'), i = $(this).data('i'), self2 = self;
                self.modal('Remove this row?', 'Packages made from it are closed (not deleted) when you save.', function () { self2.plan[a].splice(i, 1); if (a === 'periods' && !self2.plan.periods.length) { self2.initPeriods(); } self2.dirty = true; self2.draw(); });
            });
            $e.on('click', '.auto', function () { var g = self.plan.groups[$(this).data('i')]; self.autoNights(g); self.dirty = true; self.draw(); });
            $e.on('click', '.mgres', function () { var id = $(this).data('g'); self.reserve(id, parseInt($e.find('.mgin[data-g="' + id + '"]').val(), 10) || 0); });
            $e.on('click', '.seed', function () { self.seed(); });
            $e.on('click', '.tripb', function () { self.tripForm(+$(this).data('i')); });
            $e.on('change', '[data-a]', function () { self.edit($(this)); });
        },

        edit: function ($i) {
            var a = $i.data('a'), f = $i.data('f'), i = $i.data('i'), v = $i.val(), t = $i.data('type'), self2 = this;
            if (a === 'hotels' && String(f).indexOf('type_') === 0) {
                var hh = this.plan.hotels[i], tt = String(f).slice(5), cur = Array.isArray(hh.types) ? hh.types.slice() : ['Sharing', 'Double', 'Triple', 'Quad'], ix = cur.indexOf(tt);
                if ($i.is(':checked')) { if (ix < 0) { cur.push(tt); } } else if (ix >= 0) { cur.splice(ix, 1); }
                hh.types = cur; this.dirty = true; this.draw(); return;
            }
            if (a === 'groups' && f === 'status') { this.setStatus(this.plan.groups[i], v); return; }
            if (a === 'groups' && String(f).indexOf('trip.') === 0) {
                var g0 = this.plan.groups[i]; g0.trip = g0.trip || {}; var k0 = String(f).slice(5);
                if (/^(outDep|outArr|inDep|inArr)$/.test(k0)) {
                    var hm0 = v === '' ? '' : this.hhmm(v); if (v !== '' && !hm0) { this.mark($i, 'Write the time in 24 hours, for example 17:30'); return; }
                    g0.trip[k0] = hm0; $i.val(hm0); this.dirty = true; this.$el.find('.sv').removeAttr('disabled'); return;
                }
                if (/^(outAl|outFn|inAl|inFn)$/.test(k0)) {
                    g0.trip[k0] = String(v).toUpperCase(); $i.val(g0.trip[k0]);
                    var sd = k0.slice(0, k0.length - 2), t9 = g0.trip, ap = String(t9[sd + 'Al'] || '').split('/'), fp = String(t9[sd + 'Fn'] || '').split('/');
                    t9[sd + 'No'] = fp.map(function (x, q) { return ((ap[q] !== undefined ? ap[q] : ap[0]) || '').trim() + ' ' + x.trim(); }).join(' / ').replace(/\s+/g, ' ').trim();
                    this.dirty = true; this.$el.find('.sv').removeAttr('disabled'); return;
                }
                g0.trip[k0] = (k0 === 'mkFirst') ? (v === '' ? '' : String(parseInt(v, 10) || '')) : String(v).toUpperCase();
                if (k0 !== 'outDep' && k0 !== 'outArr' && k0 !== 'inDep' && k0 !== 'inArr') { $i.val(g0.trip[k0]); }
                this.dirty = true; this.$el.find('.sv').removeAttr('disabled'); return;
            }
            $i.removeClass('hk-bad').next('.badmsg').remove();
            var obj, per0 = this.curP();
            if (a === 'combos' && f === 'nightsTxt') {
                var ns = []; String(v).split(/[,;]/).forEach(function (z) { var m = /^\s*(\d{1,2})\s*[+xX]\s*(\d{1,2})\s*$/.exec(z); if (m && +m[1] > 0 && +m[2] > 0) { ns.push([+m[1], +m[2]]); } });
                if (String(v).trim() && !ns.length) { this.mark($i, 'Write like 12+8, 8+6'); return; }
                this.plan.combos[i].nights = ns; $i.val(ns.map(function (n) { return n[0] + '+' + n[1]; }).join(', ')); this.dirty = true; this.$el.find('.sv').removeAttr('disabled'); return;
            }
            if (a === 'rates') { obj = per0 ? per0.rates : this.plan.rates; }
            else if (a === 'hotels' && this.RATEF[f] && per0) { obj = this.hrec(this.plan.hotels[i].id); }
            else { obj = this.plan[a][i]; }
            if (t === 'date') {
                var iso = this.toIso(v); if (!iso && v) { this.mark($i, 'Use DD-MM-YYYY, for example 28-10-2026'); return; }
                obj[f] = iso; $i.val(this.toDmy(iso)); $i.next('.dt').text(this.pretty(iso));
                if (a === 'groups' && obj.outDate && obj.inDate && !(+obj.mkNights)) { this.autoNights(obj); this.draw(); }
            } else if (t === 'num') { obj[f] = v === '' ? 0 : parseFloat(v) || 0; }
            else if (t === 'bool') { obj[f] = $i.is(':checked'); }
            else if ($i.is('select')) { obj[f] = v; }
            else { obj[f] = String(v).toUpperCase(); $i.val(obj[f]); }
            if (a === 'groups' && (f === 'seats' || f === 'openSeats')) {
                var g = obj; g.seats = Math.max(0, +g.seats || 0); g.openSeats = Math.max(0, +g.openSeats || 0);
                if (f === 'seats' && g.status === 'Opened' && !g.openSeats) { g.openSeats = g.seats; }
                if (g.openSeats > g.seats) { g.openSeats = g.seats; }
                g.status = g.openSeats > 0 ? 'Opened' : 'Unopened'; this.dirty = true; this.draw(); return;
            }
            if (a === 'hotels' && f === 'room') { var hh = obj, $r = $i.closest('tr'); [['dbl', 'Double'], ['tpl', 'Triple'], ['qd', 'Quad'], ['qn', 'Quint']].forEach(function (z) { $r.find('[data-f="' + z[0] + '"]').attr('placeholder', self2.calcRoom(hh, z[1]) || 'N/A'); }); }
            if (a === 'periods') { this.dirty = true; this.draw(); return; }
            this.dirty = true; this.$el.find('.sv').removeAttr('disabled');
        },

        setStatus: function (g, v) {
            var self = this;
            if (v !== 'Opened') { g.status = 'Unopened'; g.openSeats = 0; this.dirty = true; this.draw(); return; }
            if (!(+g.seats > 1)) { g.status = 'Opened'; g.openSeats = +g.seats || 0; this.dirty = true; this.draw(); return; }
            this.askOpen(g, function (n) { g.openSeats = n; g.status = n > 0 ? 'Opened' : 'Unopened'; self.dirty = true; self.draw(); });
        },

        askOpen: function (g, done) {
            var self = this, total = +g.seats || 0;
            $('#hk-umm').remove();
            var $m = $('<div id="hk-umm"><div class="bx"><h3>Open seats</h3><p></p><div style="margin:0 0 16px"><input type="number" min="0" style="width:120px;height:44px;border:1px solid #d9dfeb;border-radius:10px;text-align:center;font-size:18px;font-weight:800;color:#0b2a5b"></div><div class="bt"></div></div></div>');
            $m.find('p').text('This group has ' + total + ' seats. How many do you want to open? The rest stay unopened.');
            var $in = $m.find('input').val(total);
            var close = function () { $m.remove(); };
            $m.find('.bt').append($('<button>Cancel</button>').on('click', function () { close(); self.draw(); }))
                .append($('<button>Open all ' + total + '</button>').on('click', function () { close(); done(total); }))
                .append($('<button class="ok">Open these seats</button>').on('click', function () {
                    var n = parseInt($in.val(), 10);
                    if (isNaN(n) || n < 1 || n > total) { $in.css('border', '2px solid #c0392b'); $m.find('p').text('Enter a number from 1 to ' + total + '.').css('color', '#c0392b'); return; }
                    close(); done(n);
                }));
            $('body').append($m); $in.focus().select();
        },

        mark: function ($i, msg) {
            $i.addClass('hk-bad'); $i.next('.badmsg').remove(); $i.after('<span class="badmsg">' + this.esc(msg) + '</span>');
            var el = $i.get(0); if (el && el.scrollIntoView) { el.scrollIntoView({block: 'center'}); }
        },

        addRow: function (a, c) {
            var p = this.plan;
            if (a === 'hotels') { p.hotels.push({id: this.uid(), city: c, name: '', location: '', distance: '', room: 0, sharing: 0}); }
            else if (a === 'combos') { p.combos.push({id: this.uid(), mk: '', md: '', active: true, nights: []}); }
            else if (a === 'groups') { p.groups.push({id: this.uid(), airlineId: '', pnr: '', sector: '', outDate: '', inDate: '', seats: 0, openSeats: 0, fare: 0, childFare: 0, infantFare: 0, baggage: '', mkNights: 0, mdNights: 0, status: 'Opened'}); }
            this.dirty = true; this.draw();
        },

        seed: function () {
            $.getJSON('client/custom/res/umrah-seed.json?v=' + Date.now()).then(function (s) {
                var air = {}; this.airlines.forEach(function (a) { if (a.code && (a.logo || !air[a.code.toUpperCase()])) { air[a.code.toUpperCase()] = a.id; } });
                s.groups.forEach(function (g) { g.airlineId = air[(g.airlineCode || '').toUpperCase()] || ''; delete g.airlineCode; });
                this.plan = s; this.dirty = true; this.tab = 'groups'; this.draw();
                this.modal('Loaded from the sheet', 'Rates, hotels, hotel pairs and flight groups from UMRAH PACKAGES OCT are loaded.\nCheck the Airline column, then press Save & Update Live Packages.');
            }.bind(this));
        },

        validate: function () {
            var self = this, ok = true, first = null, p = this.plan;
            var bad = function (sel, msg) { var $i = self.$el.find(sel); if ($i.length) { self.mark($i, msg); } ok = ok && false; if (!first) { first = msg; } };
                        var hid = {}; p.hotels.forEach(function (h) { hid[h.id] = h; });
            var ps = (p.periods || []).slice().sort(function (a, b) { return a.from < b.from ? -1 : 1; });
            for (var q = 0; q < ps.length; q++) {
                var x = ps[q], pm = 'Price period ' + this.toDmy(x.from) + ' to ' + this.toDmy(x.to);
                if (!x.from || !x.to) { this.tab = 'rates'; this.draw(); Espo.Ui.error('Enter the effective date and close date of every price period.'); return false; }
                if (x.to < x.from) { this.tab = 'rates'; this.draw(); Espo.Ui.error(pm + ': the close date is before the effective date.'); return false; }
                if (!(+x.rates.roe > 1)) { this.tab = 'rates'; this.pid = x.id; this.draw(); Espo.Ui.error(pm + ': enter the R.O.E.'); return false; }
                if (q && x.from <= ps[q - 1].to) { this.tab = 'rates'; this.draw(); Espo.Ui.error('Two price periods overlap (' + this.toDmy(ps[q - 1].from) + ' to ' + this.toDmy(ps[q - 1].to) + ' and ' + this.toDmy(x.from) + ' to ' + this.toDmy(x.to) + '). Change a date.'); return false; }
            }
            for (var i = 0; i < p.hotels.length; i++) { if (!p.hotels[i].name) { this.tab = 'hotels'; this.draw(); bad('[data-a="hotels"][data-i="' + i + '"][data-f="name"]', 'Enter the hotel name'); return false; } }
            for (i = 0; i < p.combos.length; i++) { var c = p.combos[i]; if (!c.mk || !c.md) { this.tab = 'combos'; this.draw(); bad('[data-a="combos"][data-i="' + i + '"][data-f="' + (c.mk ? 'md' : 'mk') + '"]', 'Choose the hotel'); return false; } }
            for (i = 0; i < p.groups.length; i++) {
                var g = p.groups[i], chk = [['airlineId', !g.airlineId, 'Choose the airline'], ['pnr', !g.pnr, 'Enter the PNR'], ['sector', !/^[A-Z]{3}(-[A-Z]{3}){2,}$/.test(g.sector || '') || g.sector.indexOf('JED') < 0, 'Sector like ISB-JED-ISB'],
                    ['outDate', !g.outDate, 'Enter the out-bound date'], ['inDate', !g.inDate || g.inDate <= g.outDate, 'In-bound date must be after out-bound'], ['seats', !(+g.seats > 0), 'Enter the seats'], ['fare', !(+g.fare > 0), 'Enter the adult fare'],
                    ['mkNights', !(+g.mkNights > 0), 'Enter Makkah nights'], ['mdNights', !(+g.mdNights > 0), 'Enter Madinah nights']];
                for (var k = 0; k < chk.length; k++) { if (chk[k][1]) { this.tab = 'groups'; this.draw(); bad('[data-a="groups"][data-i="' + i + '"][data-f="' + chk[k][0] + '"]', chk[k][2]); return false; } }
            }
            return ok;
        },

        save: function () {
            if (!this.plan || !this.validate()) { return; }
            var $b = this.$el.find('.sv').attr('disabled', 'disabled').text('SAVING...'); this.modal('Saving', 'Updating all Umrah packages. Please wait, this can take up to a minute.', null, true);
            Espo.Ajax.postRequest('UmrahPlan/Save', {plan: this.plan}).then(function (r) {
                if (r.pendingApproval) {
                    $b.removeAttr('disabled').text('SAVE & UPDATE LIVE PACKAGES');
                    this.modal('Sent to the Super Admin', 'Rate, hotel price and fare changes need the Super Admin\'s approval. They are NOT live yet. The Super Admin was notified.\n\n' + (r.summary || []).slice(0, 12).join('\n'));
                    return;
                }
                this.plan = r.plan; this.counts = r.packages; this.dirty = false; this.initPeriods();
                var n = r.result; this.draw();
                this.modal('Live packages updated', n.created + ' package(s) created, ' + n.updated + ' updated, ' + n.closed + ' closed.\nUmrah Packages (Live) now shows the new prices.');
            }.bind(this), function (xhr) {
                var m = (xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'The plan could not be saved.';
                $b.removeAttr('disabled').text('SAVE & UPDATE LIVE PACKAGES'); this.modal('Not saved', m);
                if (xhr && xhr.errorIsHandled !== undefined) { xhr.errorIsHandled = true; }
            }.bind(this));
        },

        dragTd: function (a, i) { return '<td class="dgh" draggable="true" data-a="' + a + '" data-i="' + i + '" title="Drag to move this row up or down">&#8942;&#8942;</td>'; },
        moveRow: function (a, from, to) {
            var arr = this.plan[a]; if (!arr || from === to || from < 0 || to < 0 || from >= arr.length || to >= arr.length) { return; }
            arr.splice(to, 0, arr.splice(from, 1)[0]); this.dirty = true; this.draw();
        },
        splitNo: function (no) {
            var al = [], fn = [];
            String(no || '').toUpperCase().split('/').forEach(function (x) { x = x.trim(); var m = /^([A-Z0-9]{2})\s*(\d.*)$/.exec(x); if (m) { al.push(m[1]); fn.push(m[2]); } else if (x) { fn.push(x); } });
            return [al.join(' / '), fn.join(' / ')];
        },
        tripCells: function (g, i) {
            var self = this, t = g.trip || {}, o = (!t.outAl && !t.outFn) ? this.splitNo(t.outNo) : [t.outAl || '', t.outFn || ''], n = (!t.inAl && !t.inFn) ? this.splitNo(t.inNo) : [t.inAl || '', t.inFn || ''];
            var tm = ' placeholder="HH:MM" maxlength="5" style="min-width:70px"';
            return '<td>' + this.inp('groups', i, 'trip.outAl', o[0], 'text', ' placeholder="SV" style="min-width:60px"') + '</td><td>' + this.inp('groups', i, 'trip.outFn', o[1], 'text', ' placeholder="727"') + '</td><td>' + this.inp('groups', i, 'trip.outDep', t.outDep || '', 'time', tm) + '</td><td>' + this.inp('groups', i, 'trip.outArr', t.outArr || '', 'time', tm) + '</td>' +
                '<td>' + this.inp('groups', i, 'trip.inAl', n[0], 'text', ' placeholder="SV" style="min-width:60px"') + '</td><td>' + this.inp('groups', i, 'trip.inFn', n[1], 'text', ' placeholder="728"') + '</td><td>' + this.inp('groups', i, 'trip.inDep', t.inDep || '', 'time', tm) + '</td><td>' + this.inp('groups', i, 'trip.inArr', t.inArr || '', 'time', tm) + '</td>';
        },
        hhmm: function (v) {
            var m = /^\s*(\d{1,2})\s*[:.]?\s*(\d{2})\s*$/.exec(String(v == null ? '' : v)); if (!m || +m[1] > 23 || +m[2] > 59) { return ''; }
            return ('0' + m[1]).slice(-2) + ':' + m[2];
        },
        inp: function (a, i, f, v, type, extra) {
            return '<input data-a="' + a + '" data-i="' + i + '" data-f="' + f + '" data-type="' + (type || 'text') + '" value="' + this.esc(v) + '"' + (type === 'num' ? ' class="n" inputmode="decimal"' : '') + (extra || '') + '>';
        },
        sel: function (a, i, f, v, opts) {
            return '<select data-a="' + a + '" data-i="' + i + '" data-f="' + f + '"><option value="">-</option>' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
        },
        delBtn: function (a, i) { return '<td><button class="del" data-a="' + a + '" data-i="' + i + '" title="Remove">&times;</button></td>'; },

        draw: function () {
            var p = this.plan, c = this.counts || {}, self = this, h = '';
            var tabs = [['prices', 'Prices'], ['groups', 'Flight Groups'], ['hotels', 'Hotels'], ['combos', 'Hotel Pairs'], ['rates', 'Rates & Periods']];
            h += '<div class="hero"><div><h2>Umrah Packages</h2><p>Set the rates and add flight groups. Every Umrah package and Umrah Packages (Live) recalculate when you save.</p></div>' +
                '<div class="cnt"><div class="cn"><b>' + (c.Opened || 0) + '</b><small>LIVE</small></div><div class="cn"><b>' + (c.Unopened || 0) + '</b><small>UNOPENED</small></div><div class="cn"><b>' + (c.Sold || 0) + '</b><small>SOLD</small></div>' +
                '<button class="apisync" title="The live API is read automatically every minute. Press to read it right now.">SYNC NOW</button><button class="apimode" title="Switch between the live API and the sheet">' + ((this.api || {}).enabled ? 'SOURCE: LIVE API' : 'SOURCE: SHEET') + '</button>' +
                '<button class="sv"' + (this.dirty ? '' : ' disabled') + '>SAVE &amp; UPDATE LIVE PACKAGES</button></div></div>' +
                (this.api && this.api.configured ? this.apiBar() : '');
            if ((this.api || {}).enabled) { this.$el.find('.hk-um').html(h + this.monthTable()); this.tick(); return; }
            h += '<div class="tabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (self.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
            var empty = !p.hotels.length && !p.groups.length;
            if (empty) { h += '<div class="card"><h4>START FROM YOUR SHEET</h4><p class="note">Nothing is set up yet. Load the rates, hotels, hotel pairs and flight groups from UMRAH PACKAGES OCT, or add them one by one.</p><button class="add seed">Load from UMRAH PACKAGES OCT sheet</button></div>'; }
            if (this.plan.periods) { this.plan.periods.sort(function (a, b) { return a.from < b.from ? -1 : 1; }); }
            h += (this.tab === 'hotels' ? this.periodBar() : '') + this['t_' + this.tab]();
            this.$el.find('.hk-um').html(h);
        },


        todayIso: function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
        isPast: function (g) { return !!g.outDate && g.outDate < this.todayIso(); },
        pastCount: function () { var self = this; return this.plan.groups.filter(function (g) { return self.isPast(g); }).length; },
        pastBar: function () {
            var n = this.pastCount(); if (!n) { return ''; }
            return '<div class="pstbar"><label><input type="checkbox" class="pastk"' + (this.showPast ? ' checked' : '') + '> SHOW PAST FLIGHTS (' + n + ' ALREADY DEPARTED)</label><span>Departed flights are hidden from this list and from Live Packages. Their records stay saved.</span></div>';
        },
        /** a price period starts on a full date (2026-12-16) or, in older saved sheets, on a month (2026-12) */
        kd: function (k) { k = String(k || ''); return k === '0000-00' || !k ? '0000-00-00' : (/^\d{4}-\d{2}$/.test(k) ? k + '-01' : k); },
        monthName: function (k) {
            var f = /^(\d{4})-(\d{2})-(\d{2})$/.exec(k || ''); if (f && k !== '0000-00-00') { return (+f[3]) + ' ' + MONTHS[parseInt(f[2], 10) - 1] + ' ' + f[1]; }
            var m = k === '0000-00' ? null : /^(\d{4})-(\d{2})$/.exec(k || ''); return m ? MONTHS[parseInt(m[2], 10) - 1] + ' ' + m[1] : 'ALL MONTHS'; },
        /* ---------- price periods: effective (From) and close (To) date, by out-bound date ---------- */
        RATEF: {room: 1, sharing: 1, dbl: 1, tpl: 1, qd: 1, qn: 1},
        initPeriods: function () {
            var p = this.plan; p.periods = p.periods || [];
            if (!p.periods.length) {
                p.periods.push({id: this.uid(), from: '2020-01-01', to: '2099-12-31', label: 'ALL DATES', rates: JSON.parse(JSON.stringify(p.rates)),
                    hotels: p.hotels.map(function (h) { var o = {id: h.id, room: h.room || 0, sharing: h.sharing || 0}; ['dbl', 'tpl', 'qd', 'qn'].forEach(function (k) { if (+h[k] > 0) { o[k] = +h[k]; } }); return o; })});
            }
            p.periods.sort(function (a, b) { return a.from < b.from ? -1 : 1; });
            var t = this.todayIso(), pick = null;
            p.periods.forEach(function (x) { if (!pick && t >= x.from && t <= x.to) { pick = x; } });
            if (!this.pid || !this.periodById(this.pid)) { this.pid = (pick || p.periods[p.periods.length - 1]).id; }
        },
        periodById: function (id) { return (this.plan.periods || []).filter(function (x) { return x.id === id; })[0] || null; },
        curP: function () { return this.periodById(this.pid) || (this.plan.periods || [])[0] || null; },
        periodFor: function (g) {
            var d = String(g.outDate || '').slice(0, 10), ps = (this.plan.periods || []).slice().sort(function (a, b) { return a.from < b.from ? -1 : 1; }), pick = null, hit = null;
            ps.forEach(function (x) { if (!hit && d >= x.from && d <= x.to) { hit = x; } if (d >= x.from) { pick = x; } });
            return hit || pick || ps[0] || null;
        },
        /** a hotel with the rates of one period laid over it */
        withRates: function (h, per) {
            var r = per && (per.hotels || []).filter(function (x) { return x.id === h.id; })[0], o = {};
            Object.keys(h).forEach(function (k) { o[k] = h[k]; });
            ['dbl', 'tpl', 'qd', 'qn'].forEach(function (k) { delete o[k]; });
            if (r) { Object.keys(r).forEach(function (k) { if (k !== 'id') { o[k] = r[k]; } }); }
            return o;
        },
        eff: function (h) { return this.withRates(h, this.curP()); },
        hrec: function (id) {
            var per = this.curP(), r = per.hotels.filter(function (x) { return x.id === id; })[0];
            if (!r) { r = {id: id, room: 0, sharing: 0}; per.hotels.push(r); }
            return r;
        },
        pname: function (x) { return x.label ? x.label : this.pretty(x.from) + ' - ' + this.pretty(x.to); },
        periodBar: function () {
            var self = this, ps = this.plan.periods || [];
            return '<div class="pstbar"><b>PRICE PERIOD YOU ARE EDITING:</b>' + ps.map(function (x) { return '<button type="button" class="pchip' + (x.id === self.pid ? ' on' : '') + '" data-p="' + x.id + '">' + self.esc(self.toDmy(x.from)) + ' to ' + self.esc(self.toDmy(x.to)) + '</button>'; }).join('') + '<span>Hotel rates and the rates on this tab belong to this period only. Flights are priced by their out-bound date.</span></div>';
        },
        bookFor: function (g) {
            if ((this.plan.periods || []).length) {
                var per = this.periodFor(g), self = this, p = this.plan;
                return {rates: $.extend({}, p.rates, per.rates || {}), hotels: p.hotels.map(function (h) { return self.withRates(h, per); }), combos: p.combos, period: per};
            }
            var self = this, p = this.plan, m = String(g.outDate || '').slice(0, 10), cur = this.kd(p.effFrom), books = p.books || {}, keys = Object.keys(books).sort(function (x, y) { return self.kd(x) < self.kd(y) ? -1 : 1; }), pick = null;
            if (!keys.length || !m || m >= cur) { return p; }
            keys.forEach(function (k) { if (self.kd(k) <= m) { pick = k; } });
            return books[pick || keys[0]];
        },

        /* Flight numbers, timings and Makkah / Madinah transport of one flight group. Not shown in the package view: copied to the voucher when someone books. */
        tripForm: function (i) {
            var self = this, g = this.plan.groups[i], e = this.esc.bind(this);
            var T = JSON.parse(JSON.stringify(g.trip || {})); T.legs = T.legs || [];
            if (!T.outAl && !T.outFn && T.outNo) { var s1 = this.splitNo(T.outNo); T.outAl = s1[0]; T.outFn = s1[1]; } if (!T.inAl && !T.inFn && T.inNo) { var s2 = this.splitNo(T.inNo); T.inAl = s2[0]; T.inFn = s2[1]; }
            var ROUTES = ['JEDDAH AIRPORT - MAKKAH', 'JEDDAH AIRPORT - MADINAH', 'MAKKAH - MADINAH', 'MADINAH - MAKKAH', 'MADINAH AIRPORT - MADINAH', 'MADINAH - MADINAH AIRPORT', 'MAKKAH - JEDDAH AIRPORT', 'MADINAH - JEDDAH AIRPORT', 'ZIYARAT MAKKAH', 'ZIYARAT MADINAH'];
            var VEH = ['BUS', 'COASTER', 'GMC', 'HIACE', 'SEDAN'];
            var city = function (r) { return /MADINAH/.test(r.split(' - ')[0]) || r === 'ZIYARAT MADINAH' ? 'MADINAH' : (/MAKKAH/.test(r) && r !== 'MAKKAH - MADINAH' || r === 'MAKKAH - MADINAH' ? 'MAKKAH' : 'MAKKAH'); };
            var field = function (k, lbl, type, w) { return '<label class="tf"><span>' + lbl + '</span><input data-k="' + k + '" type="' + (type || 'text') + '" value="' + e(T[k] || '') + '"' + (w ? ' style="width:' + w + '"' : '') + '></label>'; };
            var legRows = function () {
                return T.legs.map(function (l, n) {
                    return '<tr><td><select data-l="' + n + '" data-f="route">' + ROUTES.map(function (r) { return '<option' + (r === l.route ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></td>' +
                        '<td><select data-l="' + n + '" data-f="vehicle"><option value="">-</option>' + VEH.map(function (v) { return '<option' + (v === l.vehicle ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></td>' +
                        '<td><input data-l="' + n + '" data-f="day" type="number" min="0" max="60" value="' + (l.day || 0) + '" style="width:64px"></td>' +
                        '<td><input data-l="' + n + '" data-f="time" type="text" placeholder="HH:MM" maxlength="5" style="width:80px" value="' + e(l.time || '') + '"></td>' +
                        '<td><button class="tdel" data-n="' + n + '" title="Remove">&times;</button></td></tr>';
                }).join('') || '<tr><td colspan="5" style="color:#64748b;font-weight:700;padding:10px">No transport yet. Press FILL STANDARD UMRAH TRANSFERS or add your own.</td></tr>';
            };
            var body = '<style>.tf{display:inline-flex;flex-direction:column;gap:3px;margin:0 10px 8px 0;font-size:11px;font-weight:800;color:#64748b}.tf input,.tl select,.tl input{height:36px;border:1px solid #d9dfeb;border-radius:8px;padding:0 8px;font-weight:700;color:#0b2a5b;text-transform:uppercase}.tl{width:100%;border-collapse:separate;border-spacing:0 4px}.tl th{font-size:11px;color:#64748b;text-align:left}.tdel{border:0;background:#fde2e2;color:#a12626;border-radius:8px;width:30px;height:30px;font-size:18px;cursor:pointer}.tsec{font-size:12px;font-weight:800;color:#0b2a5b;margin:10px 0 6px;border-bottom:2px solid #d9b25f;padding-bottom:3px}.tbtn{border:1px solid #d9b25f;background:#fff8e6;color:#0b2a5b;font-weight:800;border-radius:16px;padding:6px 12px;cursor:pointer;margin:4px 6px 0 0}</style>' +
                '<div class="tsec">OUT-BOUND FLIGHT (' + e(g.sector || '') + ')</div>' + field('outAl', 'AIRLINE', 'text', '90px') + field('outFn', 'FLIGHT NO', 'text', '110px') + field('outDep', 'DEPARTS', 'time') + field('outArr', 'ARRIVES JEDDAH', 'time') +
                '<div class="tsec">IN-BOUND FLIGHT</div>' + field('inAl', 'AIRLINE', 'text', '90px') + field('inFn', 'FLIGHT NO', 'text', '110px') + field('inDep', 'DEPARTS JEDDAH / MADINAH', 'time') + field('inArr', 'ARRIVES', 'time') +
                '<div class="tsec">HOTEL SECTORS ON THE VOUCHER</div><label class="tf"><span>STAY ORDER ON THE VOUCHER</span><select data-k="mmm" style="height:36px;border:1px solid #d9dfeb;border-radius:8px;padding:0 8px;font-weight:700;color:#0b2a5b"><option value="1"' + (String(T.mmm) !== '0' ? ' selected' : '') + '>MAKKAH - MADINAH - MAKKAH (DEFAULT)</option><option value="0"' + (String(T.mmm) === '0' ? ' selected' : '') + '>MAKKAH THEN MADINAH ONLY</option></select></label><label class="tf"><span>MAKKAH NIGHTS BEFORE MADINAH (EMPTY = HALF)</span><input data-k="mkFirst" type="number" min="0" max="60" value="' + e(T.mkFirst || '') + '" style="width:110px"></label><span class="seq" style="font-size:12px;font-weight:800;color:#0b2a5b"></span><p style="margin:0 0 4px;font-size:12px;color:#475569">This group has ' + (+g.mkNights || 0) + ' Makkah + ' + (+g.mdNights || 0) + ' Madinah nights. Example: 4 here = 4 nights Makkah, then ' + (+g.mdNights || 0) + ' Madinah, then ' + Math.max(0, (+g.mkNights || 0) - 4) + ' Makkah. Leave empty for all Makkah nights first.</p>' +
                '<div class="tsec">MAKKAH + MADINAH SECTORS AND TRANSPORT</div><p style="margin:0 0 6px;font-size:12px;color:#475569">DAY = days after arrival (0 = the arrival day). These rows go onto the voucher when the package is booked.</p>' +
                '<table class="tl"><tr><th>SECTOR</th><th>VEHICLE</th><th>DAY</th><th>PICK-UP TIME</th><th></th></tr><tbody class="lg">' + legRows() + '</tbody></table>' +
                '<button class="tbtn tadd">+ ADD SECTOR</button><button class="tbtn tfill">FILL STANDARD UMRAH TRANSFERS (ONE CLICK)</button><button class="tbtn tall">APPLY THIS PATTERN TO ALL FLIGHT GROUPS</button>';
            this.popForm('Trip details - ' + (g.pnr || g.sector || 'flight group'), body, 'Save details', function ($m) {
                $m.find('[data-k]').each(function () { var k = $(this).data('k'); T[k] = String($(this).val() || '').toUpperCase(); if (/^(outDep|outArr|inDep|inArr)$/.test(k)) { T[k] = self.hhmm(T[k]); } });
                ['out', 'in'].forEach(function (sd) { var ap = String(T[sd + 'Al'] || '').split('/'), fp = String(T[sd + 'Fn'] || '').split('/'); T[sd + 'No'] = fp.map(function (x, q) { return ((ap[q] !== undefined ? ap[q] : ap[0]) || '').trim() + ' ' + x.trim(); }).join(' / ').replace(/\s+/g, ' ').trim(); });
                T.legs = T.legs.filter(function (l) { return l.route; });
                g.trip = T; self.dirty = true; self.draw();
            });
            var $m = $('#hk-umm'); $m.find('.bx').css('max-width', '760px');
            var redraw = function () { $m.find('.lg').html(legRows()); };
            $m.on('change input', '[data-l]', function () { var l = T.legs[+$(this).data('l')], f = $(this).data('f'); l[f] = f === 'day' ? (parseInt($(this).val(), 10) || 0) : f === 'time' ? (self.hhmm($(this).val()) || '') : $(this).val(); });
            $m.on('click', '.tdel', function () { T.legs.splice(+$(this).data('n'), 1); redraw(); });
            $m.on('click', '.tadd', function () { T.legs.push({route: ROUTES[0], vehicle: 'BUS', day: 0, time: ''}); redraw(); });
            var legsFor = function (gg, f, mmm) {
                var mk = +gg.mkNights || 0, md = +gg.mdNights || 0;
                if (!f && mmm) { f = Math.ceil(mk / 2); }
                var L = [], split = f > 0 && f < mk, d1 = split ? f : mk;
                L.push({route: 'JEDDAH AIRPORT - MAKKAH', vehicle: 'BUS', day: 0, time: ''});
                if (d1 >= 2) { L.push({route: 'ZIYARAT MAKKAH', vehicle: 'BUS', day: 1, time: ''}); }
                L.push({route: 'MAKKAH - MADINAH', vehicle: 'BUS', day: d1, time: ''});
                if (md >= 2) { L.push({route: 'ZIYARAT MADINAH', vehicle: 'BUS', day: d1 + 1, time: ''}); }
                if (split) { L.push({route: 'MADINAH - MAKKAH', vehicle: 'BUS', day: d1 + md, time: ''}); L.push({route: 'MAKKAH - JEDDAH AIRPORT', vehicle: 'BUS', day: mk + md, time: ''}); }
                else { L.push({route: 'MADINAH - JEDDAH AIRPORT', vehicle: 'BUS', day: mk + md, time: ''}); }
                return L;
            };
            var seq = function () {
                var mk = +g.mkNights || 0, md = +g.mdNights || 0, f = parseInt($m.find('[data-k=mkFirst]').val(), 10) || 0;
                if (!f && ($m.find('[data-k=mmm]').val() !== '0')) { f = Math.ceil(mk / 2); }
                $m.find('.seq').text(f > 0 && f < mk ? ' = ' + f + ' MAKKAH, ' + md + ' MADINAH, ' + (mk - f) + ' MAKKAH (' + (mk + md) + ' NIGHTS)' : ' = ' + mk + ' MAKKAH, ' + md + ' MADINAH (' + (mk + md) + ' NIGHTS)');
            };
            seq(); $m.on('input change', '[data-k=mkFirst],[data-k=mmm]', seq);
            $m.on('click', '.tfill', function () {
                T.legs = legsFor(g, parseInt($m.find('[data-k=mkFirst]').val(), 10) || 0, ($m.find('[data-k=mmm]').val() !== '0')); redraw();
            });
            $m.on('click', '.tall', function () {
                var f = parseInt($m.find('[data-k=mkFirst]').val(), 10) || 0, mmm = ($m.find('[data-k=mmm]').val() !== '0') ? 1 : 0;
                self.plan.groups.forEach(function (gg) { gg.trip = gg.trip || {}; gg.trip.mmm = mmm; gg.trip.mkFirst = ''; gg.trip.legs = legsFor(gg, 0, mmm); });
                g.trip = g.trip || {}; g.trip.mkFirst = f ? String(f) : '';
                self.dirty = true; $m.find('.tall').text('DONE - APPLIED TO ' + self.plan.groups.length + ' FLIGHT GROUPS (PRESS SAVE DETAILS, THEN SAVE THE SHEET)');
            });
        },

        popForm: function (title, body, okLabel, onOk) {
            $('#hk-umm').remove();
            var $m = $('<div id="hk-umm"><div class="bx" style="max-width:620px;text-align:left"><h3></h3><div class="pf"></div><div class="bt" style="text-align:center;margin-top:14px"></div></div></div>');
            $m.find('h3').text(title); $m.find('.pf').html(body);
            var close = function () { $m.remove(); };
            $m.find('.bt').append($('<button>Cancel</button>').on('click', close)).append($('<button class="ok"></button>').text(okLabel).on('click', function () { if (onOk($m) !== false) { close(); } }));
            $('body').append($m);
        },

        newMonth: function () {
            var self = this, p = this.plan, cur = this.kd(p.effFrom), now = new Date(), sug = '';
            for (var i = 0; i < 8; i++) { var d = new Date(now.getFullYear(), now.getMonth() + i, 1); [1, 16].forEach(function (day) { var k = d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + day).slice(-2); if (k > cur) { sug += '<button type="button" class="np" data-d="' + self.toDmy(k) + '" style="margin:3px 6px 3px 0;border:1px solid #d9dfeb;background:#fff;border-radius:8px;padding:5px 10px;font-weight:800;font-size:12px;color:#0b2a5b;cursor:pointer">' + self.toDmy(k) + '</button>'; } }); }
            this.popForm('New prices from a date',
                '<p style="color:#334155;font-size:13.5px;margin:0 0 12px">The hotels, hotel pairs and rates you have now are copied. Flights that leave BEFORE the date you choose keep today\'s prices (hotel rates, R.O.E, visa ...). Then change the numbers that moved and press Save. Use it as many times as you need, for example 16-12-2026 for the second half of December.</p>' +
                '<label style="font-weight:800;font-size:12px;color:#64748b">NEW PRICES START FROM (DD-MM-YYYY)</label><input class="nm" placeholder="16-12-2026" style="width:100%;height:42px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px;font-weight:800;color:#0b2a5b;margin-top:4px"><div style="margin-top:8px">' + sug + '</div>',
                'Start new prices', function ($m) {
                    var k = self.toIso(String($m.find('.nm').val() || '').trim());
                    if (!k) { Espo.Ui.error('Write the date as DD-MM-YYYY, for example 16-12-2026'); return false; }
                    if (k <= cur) { Espo.Ui.error('The date must be after ' + (cur === '0000-00-00' ? 'today' : self.monthName(p.effFrom)) + ' (the date the current prices start)'); return false; }
                    p.books = p.books || {}; p.books[p.effFrom || '0000-00'] = JSON.parse(JSON.stringify({rates: p.rates, hotels: p.hotels, combos: p.combos}));
                    p.effFrom = k; self.dirty = true; self.tab = 'rates'; self.draw();
                    self.modal('New prices started', 'Prices from ' + self.monthName(k) + ' are ready to edit. Change the hotel rates and the rates on the Rates tab, then press Save & Update Live Packages. Earlier flights keep their old prices.');
                });
            setTimeout(function () { $('.np').on('click', function () { $('.nm').val($(this).data('d')); }); }, 50);
        },

        dateFrom: function (v) {
            v = String(v == null ? '' : v).trim(); if (!v) { return ''; }
            var m, MN = {jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12};
            if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(v))) { return m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2); }
            if ((m = /^(\d{1,2})[-\/. ]([A-Za-z]{3})[a-z]*[-\/. ,]*(\d{2,4})/.exec(v)) && MN[m[2].toLowerCase()]) { var y = +m[3]; if (y < 100) { y += 2000; } return y + '-' + ('0' + MN[m[2].toLowerCase()]).slice(-2) + '-' + ('0' + m[1]).slice(-2); }
            if ((m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})/.exec(v))) { var y2 = +m[3]; if (y2 < 100) { y2 += 2000; } return this.toIso(m[1] + '-' + m[2] + '-' + y2); }
            if (/^\d{5}$/.test(v)) { var dt = new Date(Date.UTC(1899, 11, 30) + (+v) * 86400000); return dt.getUTCFullYear() + '-' + ('0' + (dt.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + dt.getUTCDate()).slice(-2); }
            return '';
        },
        numFrom: function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? 0 : n; },

        importRows: function (txt) {
            var self = this, p = this.plan, lines = String(txt || '').replace(/\r/g, '').split('\n').filter(function (l) { return l.trim(); });
            if (!lines.length) { return {err: 'Paste the rows first.'}; }
            var rows = lines.map(function (l) { return l.indexOf('\t') >= 0 ? l.split('\t') : l.split(/\s{2,}|,|;/); }).map(function (r) { return r.map(function (c) { return String(c).trim(); }); });
            var col = {al: 0, pnr: 1, sector: 2, out: 3, inn: 4, seats: 5, adult: 7, child: 8, inf: 9, bag: 10};
            if (/^(a\/?l|airline)$/i.test(rows[0][0]) || /pnr/i.test(rows[0][1] || '')) {
                var H = rows.shift(); col = {};
                H.forEach(function (h, i) {
                    var k = h.toLowerCase().replace(/[^a-z\/]/g, '');
                    if (k === 'a/l' || k === 'airline') { col.al = i; } else if (k === 'pnr') { col.pnr = i; } else if (k === 'sector') { col.sector = i; }
                    else if (k === 'o/bdate' || k === 'outdate' || k === 'out') { col.out = i; } else if (k === 'i/bdate' || k === 'indate' || k === 'in') { col.inn = i; }
                    else if (k === 'totalseats' || k === 'seats') { col.seats = i; } else if (k === 'adultfare' || k === 'fare') { col.adult = i; }
                    else if (k === 'childfare') { col.child = i; } else if (k === 'inffare' || k === 'infantfare') { col.inf = i; } else if (k === 'bagage' || k === 'baggage') { col.bag = i; }
                });
                if (col.adult == null) { return {err: 'The heading row needs an "Adult Fare" column.'}; }
            }
            var air = {}; this.airlines.forEach(function (a) { var c = (a.code || '').toUpperCase(); if (c && (a.logo || !air[c])) { air[c] = a.id; } });
            var added = 0, updated = 0, bad = [];
            rows.forEach(function (r, n) {
                var g = {pnr: (r[col.pnr] || '').toUpperCase(), sector: (r[col.sector] || '').toUpperCase().replace(/\s+/g, ''), outDate: self.dateFrom(r[col.out]), inDate: self.dateFrom(r[col.inn]), seats: Math.round(self.numFrom(r[col.seats])), fare: self.numFrom(r[col.adult])};
                var why = !g.pnr ? 'no PNR' : !/^[A-Z]{3}(-[A-Z]{3}){2,}$/.test(g.sector) ? 'sector must look like ISB-JED-ISB' : !g.outDate ? 'out-bound date not understood' : !g.inDate ? 'in-bound date not understood' : g.inDate <= g.outDate ? 'in-bound date is not after out-bound' : !(g.seats > 0) ? 'no seats' : !(g.fare > 0) ? 'no adult fare' : '';
                if (why) { bad.push('Row ' + (n + 1) + ' (' + (g.pnr || '?') + '): ' + why); return; }
                var ex = p.groups.filter(function (x) { return x.pnr === g.pnr && x.outDate === g.outDate; })[0];
                var t = ex || {id: self.uid(), openSeats: 0, status: 'Unopened', mkNights: 0, mdNights: 0};
                t.airlineId = air[(r[col.al] || '').toUpperCase()] || t.airlineId || ''; t.pnr = g.pnr; t.sector = g.sector; t.outDate = g.outDate; t.inDate = g.inDate; t.seats = g.seats; t.fare = g.fare;
                t.childFare = col.child != null ? self.numFrom(r[col.child]) : (t.childFare || 0); t.infantFare = col.inf != null ? self.numFrom(r[col.inf]) : (t.infantFare || 0); t.baggage = ((col.bag != null ? r[col.bag] : '') || t.baggage || '').toUpperCase();
                if (t.openSeats > t.seats) { t.openSeats = t.seats; }
                self.autoNights(t);
                if (ex) { updated++; } else { p.groups.push(t); added++; }
            });
            return {added: added, updated: updated, bad: bad};
        },

        pasteRows: function () {
            var self = this;
            this.popForm('Paste flight groups from Excel',
                '<p style="color:#334155;font-size:13.5px;margin:0 0 10px">In your sheet select the rows (with or without the heading row), press Ctrl+C, click the box and press Ctrl+V. Columns are read in the sheet order: A/L, PNR, Sector, O/B Date, I/B Date, Total Seats, Market Fare, Adult Fare, Child Fare, INF Fare, Baggage. The Adult Fare column is used as the fare.</p>' +
                '<textarea class="pr" style="width:100%;height:190px;border:1px solid #d9dfeb;border-radius:10px;padding:10px;font:12px Consolas,monospace;color:#0b2a5b" placeholder="Paste here"></textarea><div class="pe" style="color:#c0392b;font-size:12px;font-weight:700;margin-top:6px;white-space:pre-line"></div>',
                'Add flight groups', function ($m) {
                    var r = self.importRows($m.find('.pr').val());
                    if (r.err) { $m.find('.pe').text(r.err); return false; }
                    if (r.bad.length && !r.added && !r.updated) { $m.find('.pe').text(r.bad.slice(0, 8).join('\n')); return false; }
                    self.dirty = true; self.showPast = true; self.tab = 'groups'; self.draw();
                    self.modal('Flight groups added', r.added + ' new, ' + r.updated + ' updated.' + (r.bad.length ? '\n\nSkipped:\n' + r.bad.slice(0, 8).join('\n') : '') + '\n\nCheck the Airline column, then press Save & Update Live Packages. New groups start Unopened (0 seats open): set the open seats to put them live.');
                });
        },

        newPeriod: function () {
            var self = this, per = this.curP(), nx = function (iso, n) { var d = new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); };
            var from = per && per.to < '2090-01-01' ? nx(per.to, 1) : this.todayIso(), c = JSON.parse(JSON.stringify(per || {rates: this.plan.rates, hotels: []}));
            c.id = this.uid(); c.from = from; c.to = nx(from, 14); c.label = '';
            this.plan.periods.push(c); this.pid = c.id; this.dirty = true; this.draw();
            this.modal('New price period', 'A copy of the selected period was added from ' + this.toDmy(c.from) + ' to ' + this.toDmy(c.to) + '. Change the dates, the rates and the hotel rates, then press Save.');
        },

        uploadRates: function (file) {
            var self = this, p = this.plan;
            if (!/\.xlsx$/i.test(file.name)) { Espo.Ui.error('Please choose an Excel (.xlsx) file.'); return; }
            Espo.Ui.notify('Reading ' + file.name + ' ...');
            var fr = new FileReader();
            fr.onload = function () {
                var bytes = new Uint8Array(fr.result), bin = '';
                for (var i = 0; i < bytes.length; i += 8192) { bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192)); }
                Espo.Ajax.postRequest('UmrahPlan/action/parseRates', {fileName: file.name, data: btoa(bin), plan: {hotels: p.hotels, combos: p.combos, rates: p.rates}}).then(function (r) {
                    Espo.Ui.notify(false); self.confirmUpload(r, file.name);
                }, function (xhr) {
                    Espo.Ui.notify(false);
                    var m = (xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'The file could not be read. Check it is the UMRAH PACKAGES workbook (.xlsx).';
                    self.modal('Not read', m); if (xhr && xhr.errorIsHandled !== undefined) { xhr.errorIsHandled = true; }
                });
            };
            fr.readAsArrayBuffer(file);
        },

        confirmUpload: function (r, name) {
            var self = this, p = this.plan, e = this.esc.bind(this);
            var clash = (p.periods || []).filter(function (o) { return r.periods.some(function (n) { return !(n.to < o.from || n.from > o.to); }); });
            var body = '<p style="color:#334155;font-size:13.5px;margin:0 0 10px">From <b>' + e(name) + '</b>:</p><table style="width:100%;border-spacing:0 3px"><tr><th>TAB</th><th>EFFECTIVE FROM</th><th>CLOSE</th><th>R.O.E</th><th>VISA</th><th>ZIARAT</th><th>ADD-ON</th><th>HOTEL RATES</th></tr>' +
                r.periods.map(function (x) { return '<tr><td class="l">' + e(x.label) + '</td><td>' + self.toDmy(x.from) + '</td><td>' + self.toDmy(x.to) + '</td><td>' + x.rates.roe + '</td><td>' + x.rates.visa + '</td><td>' + x.rates.ziarat + '</td><td>' + x.rates.transport + '</td><td>' + x.hotels.length + '</td></tr>'; }).join('') + '</table>' +
                '<p style="font-size:12.5px;color:#334155;margin:10px 0 0;white-space:pre-line">' + r.notes.map(function (n) { return '&bull; ' + e(n); }).join('\n') + (clash.length ? '\n&bull; These existing price periods overlap and will be REPLACED: ' + clash.map(function (o) { return e(self.pname(o)); }).join(', ') : '') + '</p>' +
                '<p style="font-size:12px;color:#64748b;margin:8px 0 0">Nothing is live yet. After you confirm, check the Rates &amp; Periods, Hotels and Hotel Pairs tabs, then press Save &amp; Update Live Packages.</p>';
            this.popForm('Upload rates workbook', body, 'Load these rates', function () {
                p.hotels = r.hotels; p.combos = r.combos;
                p.periods = (p.periods || []).filter(function (o) { return clash.indexOf(o) < 0; }).concat(r.periods);
                p.periods.sort(function (a, b) { return a.from < b.from ? -1 : 1; });
                self.pid = r.periods[0].id; self.dirty = true; self.tab = 'rates'; self.draw();
            });
        },

        t_rates: function () {
            var p = this.plan, per = this.curP(), self = this, r = per ? per.rates : p.rates, f = [['roe', 'R.O.E (1 SAR = PKR)'], ['visa', 'VISA RATE (SAR)'], ['ziarat', 'ZIARAT MAK + MED (SAR)'], ['transport', 'DISCOUNT ADD-ON (PKR)'], ['rounding', 'ROUND PRICE TO (PKR)'], ['infant', 'INFANT FARE (PKR)']];
            var h = '<div class="card"><h4>PRICE PERIODS (EFFECTIVE DATE AND CLOSE DATE)</h4><p class="note">Each flight is priced by its OUT-BOUND date: it uses the period whose effective date and close date contain that date. Every period has its own R.O.E, visa, ziarat, add-on and hotel rates. To update rates next time: press UPLOAD RATES WORKBOOK and choose the file (every tab named Rates ... with From / To dates becomes a period), or press NEW PERIOD and type the numbers.</p>' +
                '<table><tr><th></th><th>EDITING</th><th>NAME (OPTIONAL)</th><th>EFFECTIVE FROM</th><th>CLOSE DATE</th><th>R.O.E</th><th>HOTELS RATED</th><th>FLIGHTS</th><th></th></tr>';
            (p.periods || []).forEach(function (x, i) {
                var n = p.groups.filter(function (g) { var q = self.periodFor(g); return q && q.id === x.id; }).length;
                h += '<tr>' + self.dragTd('periods', i) + '<td><button type="button" class="pchip' + (x.id === self.pid ? ' on' : '') + '" data-p="' + x.id + '">' + (x.id === self.pid ? 'EDITING' : 'EDIT') + '</button></td><td>' + self.inp('periods', i, 'label', x.label || '') + '</td>' +
                    '<td>' + self.inp('periods', i, 'from', self.toDmy(x.from), 'date', ' placeholder="DD-MM-YYYY"') + '</td><td>' + self.inp('periods', i, 'to', self.toDmy(x.to), 'date', ' placeholder="DD-MM-YYYY"') + '</td><td>' + x.rates.roe + '</td><td>' + x.hotels.length + '</td><td>' + n + '</td>' + self.delBtn('periods', i) + '</tr>';
            });
            h += '</table><button class="add newper">+ NEW PERIOD (COPY OF THE SELECTED ONE)</button> <button class="add upl">UPLOAD RATES WORKBOOK (.xlsx)</button><input type="file" class="uplf" accept=".xlsx" style="display:none"></div>';
            var late = p.groups.filter(function (g) { return g.outDate && !self.isPast(g) && !(p.periods || []).some(function (x) { return g.outDate >= x.from && g.outDate <= x.to; }); });
            if (late.length) { h += '<div class="card" style="border-left-color:#c0392b"><h4>' + late.length + ' FLIGHT(S) FALL OUTSIDE EVERY PERIOD</h4><p class="note">They use the nearest earlier period (or the first one). Add a period that covers their out-bound dates if the prices should differ.</p></div>'; }
            return h + '<div class="card"><h4>RATES FOR ' + (per ? self.esc(self.pname(per)).toUpperCase() : 'ALL FLIGHTS') + '</h4><p class="note">Hotel, visa and ziarat rates are entered in SAR. Price (PKR) = (Makkah room x nights + Madinah room x nights + Visa + Ziarat) x R.O.E + air fare, rounded, + discount add-on. Air fare, discount add-on, rounding and infant fare are in PKR, and every price shown is in PKR.</p><div class="rates">' +
                f.map(function (x) { return '<div><label>' + x[1] + '</label>' + self.inp('rates', 0, x[0], r[x[0]], 'num') + '</div>'; }).join('') + '</div></div>';
        },

        t_hotels: function () {
            var self = this, h = '';
            [['MAK', 'MAKKAH HOTELS'], ['MED', 'MADINAH HOTELS']].forEach(function (cc) {
                h += '<div class="card"><h4>' + cc[1] + '</h4><p class="note">These rates are for the price period selected above. Tick the room types this hotel sells (an unticked type is not offered). Double, Triple and Quad: type your own rate, or leave the box empty and it is worked out from the Room Rate (the grey number).</p><table><tr><th></th><th>HOTEL</th><th>LOCATION</th><th>DISTANCE</th><th>ROOM RATE (SAR)</th><th>SHARING (SAR)</th><th>DOUBLE (SAR)</th><th>TRIPLE (SAR)</th><th>QUAD (SAR)</th><th></th></tr>';
                self.plan.hotels.forEach(function (x, i) {
                    if (x.city !== cc[0]) { return; }
                    var ex = self.eff(x);
                    var ty = Array.isArray(x.types) ? x.types : ['Sharing', 'Double', 'Triple', 'Quad'];
                    var cell = function (t, f, val, ph) { var on = ty.indexOf(t) >= 0; return '<td class="rt' + (on ? '' : ' off') + '"><label class="rk" title="Tick = this room type is sold at this hotel"><input type="checkbox" data-a="hotels" data-i="' + i + '" data-f="type_' + t + '" data-type="bool"' + (on ? ' checked' : '') + '></label>' + self.inp('hotels', i, f, val, 'num', ' placeholder="' + ph + '"' + (on ? '' : ' disabled')) + '</td>'; };
                    h += '<tr>' + self.dragTd('hotels', i) + '<td class="l">' + self.inp('hotels', i, 'name', x.name) + '</td><td>' + self.inp('hotels', i, 'location', x.location) + '</td><td>' + self.inp('hotels', i, 'distance', x.distance) + '</td><td>' + self.inp('hotels', i, 'room', ex.room, 'num') + '</td>' +
                        cell('Sharing', 'sharing', ex.sharing || '', 'N/A') + cell('Double', 'dbl', ex.dbl || '', self.calcRoom(ex, 'Double') || 'N/A') + cell('Triple', 'tpl', ex.tpl || '', self.calcRoom(ex, 'Triple') || 'N/A') + cell('Quad', 'qd', ex.qd || '', self.calcRoom(ex, 'Quad') || 'N/A') + self.delBtn('hotels', i) + '</tr>';
                });
                h += '</table><button class="add" data-a="hotels" data-c="' + cc[0] + '">+ ADD HOTEL</button></div>';
            });
            return h;
        },

        t_combos: function () {
            var self = this, p = this.plan, mk = [], md = [];
            p.hotels.forEach(function (x) { (x.city === 'MAK' ? mk : md).push([x.id, self.esc(x.name)]); });
            var h = '<div class="card"><h4>HOTEL PAIRS</h4><p class="note">Each flight group gets one package for every active pair. OWN NIGHTS: a pair can use its own Makkah+Madinah split for flights with the same total nights, for example Wedam 12+8, 8+6 while the other pairs use 10+10 (20 nights) or 8+6 (14 nights). Empty = the flight group own nights.</p><table><tr><th></th><th>MAKKAH HOTEL</th><th>MADINAH HOTEL</th><th>ACTIVE</th><th>OWN NIGHTS (OPTIONAL)</th><th></th></tr>';
            p.combos.forEach(function (c, i) {
                h += '<tr>' + self.dragTd('combos', i) + '<td>' + self.sel('combos', i, 'mk', c.mk, mk) + '</td><td>' + self.sel('combos', i, 'md', c.md, md) + '</td><td><input type="checkbox" data-a="combos" data-i="' + i + '" data-f="active" data-type="bool"' + (c.active ? ' checked' : '') + ' style="width:20px;min-width:0;height:20px"></td><td>' + self.inp('combos', i, 'nightsTxt', (c.nights || []).map(function (n) { return n[0] + '+' + n[1]; }).join(', '), 'text', ' placeholder="12+8, 8+6" title="Makkah+Madinah nights, used by flights with the same total nights"') + '</td>' + self.delBtn('combos', i) + '</tr>';
            });
            return h + '</table><button class="add" data-a="combos">+ ADD PAIR</button></div>';
        },


        mgPanel: function () {
            var self = this, e = this.esc.bind(this), rows = (this.mg || []).filter(function (g) { return self.showPast || !g.outDate || g.outDate >= self.todayIso(); });
            var h = '<div class="card"><h4>MANAGE GROUPS FLIGHTS</h4><p class="note">Every flight from Manage Groups is listed here. Type how many seats to RESERVE FOR UMRAH and press RESERVE: those seats are held back from Manage Groups and appear in the Flight Groups list below. The seats not reserved and not open stay PENDING for Manage Groups.</p>';
            if (!rows.length) { return h + '<p class="note">No Manage Groups flights to show.</p></div>'; }
            h += '<table><tr><th>GROUP</th><th>AIRLINE</th><th>PNR</th><th>SECTOR</th><th>OUT-BOUND</th><th>IN-BOUND</th><th>TOTAL SEATS</th><th>OPEN FOR MANAGE GROUPS</th><th>RESERVED FOR UMRAH</th><th>PENDING</th><th></th></tr>';
            rows.forEach(function (g) {
                h += '<tr><td>' + e(g.groupNo) + '</td><td>' + e(g.airline) + '</td><td>' + e(g.pnr) + '</td><td>' + e(g.sector) + '</td><td>' + self.pretty(g.outDate) + '</td><td>' + self.pretty(g.inDate) + '</td><td>' + g.total + '</td><td>' + g.open + '</td>' +
                    '<td><input class="n mgin" data-g="' + g.id + '" value="' + (g.umrah || 0) + '" inputmode="numeric"></td><td><b>' + g.pending + '</b></td><td><button class="mgres" data-g="' + g.id + '" style="margin:0;border:1px dashed #d9b25f;background:#fffaf0;color:#0b2a5b;font-weight:800;border-radius:10px;padding:9px 20px;cursor:pointer">RESERVE</button></td></tr>';
            });
            return h + '</table></div>';
        },
        todayIso: function () { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); },
        reserve: function (id, n) {
            var self = this;
            Espo.Ajax.postRequest('UmrahPlan/action/reserve', {id: id, seats: n}).then(function () {
                var P = self.plan.groups, k, keep = {};
                for (k = 0; k < P.length; k++) { if (P[k].airGroupId === id) { keep = P[k]; } }
                Espo.Ajax.getRequest('UmrahPlan/Data').then(function (d) {
                    var row = (d.plan.groups || []).filter(function (x) { return x.airGroupId === id; })[0];
                    for (k = P.length - 1; k >= 0; k--) { if (P[k].airGroupId === id) { P.splice(k, 1); } }
                    if (row) { P.push(row); }
                    self.counts = d.packages || self.counts;
                    Espo.Ajax.getRequest('UmrahPlan/action/groups').then(function (m) { self.mg = m.groups || []; self.draw(); });
                });
                self.modal('Done', n > 0 ? n + ' seat(s) reserved for Umrah and added to the Flight Groups list below. The rest stay pending for Manage Groups.\n\nSet the fares and the Open Seats there. No package is made until Open Seats is set.' : 'The seats are back with Manage Groups.');
            }, function (xhr) {
                var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; self.modal('Cannot reserve', m || 'The seats could not be reserved.'); if (xhr && xhr.errorIsHandled !== undefined) { xhr.errorIsHandled = true; }
            });
        },

        t_groups: function () {
            var self = this, p = this.plan, air = this.airlines.map(function (a) { return [a.id, self.esc(a.name) + (a.code ? ' (' + self.esc(a.code) + ')' : '')]; });
            var h = this.mgPanel() + '<div class="card"><h4>FLIGHT GROUPS</h4><p class="note">Add a new group with its fares and the prices appear in Live. Dates are DD-MM-YYYY. Nights fill automatically from the dates (20 days = 12 + 8).</p><table><tr><th></th><th>AIRLINE</th><th>PNR</th><th>SECTOR</th><th>OUT-BOUND</th><th>IN-BOUND</th><th>TOTAL SEATS</th><th>OPEN SEATS</th><th>ADULT FARE</th><th>CHILD FARE</th><th>INFANT FARE</th><th>BAGGAGE</th><th>MAKKAH NIGHTS</th><th>MADINAH NIGHTS</th><th>MAKKAH NIGHTS BEFORE MADINAH</th><th>OUT AIRLINE</th><th>OUT FLIGHT NO</th><th>OUT DEPARTS</th><th>OUT ARRIVES</th><th>IN AIRLINE</th><th>IN FLIGHT NO</th><th>IN DEPARTS</th><th>IN ARRIVES</th><th>STATUS</th><th>SECTORS &amp; TRANSPORT</th><th></th></tr>';
            p.groups.forEach(function (g, i) {
                if (!self.showPast && self.isPast(g)) { return; }
                h += '<tr>' + self.dragTd('groups', i) + '<td>' + self.sel('groups', i, 'airlineId', g.airlineId, air) + '</td><td>' + self.inp('groups', i, 'pnr', g.pnr) + '</td><td>' + self.inp('groups', i, 'sector', g.sector, 'text', ' placeholder="ISB-JED-ISB"') + '</td>' +
                    '<td>' + self.inp('groups', i, 'outDate', self.toDmy(g.outDate), 'date', ' placeholder="DD-MM-YYYY"') + '<span class="dt">' + self.pretty(g.outDate) + '</span></td>' +
                    '<td>' + self.inp('groups', i, 'inDate', self.toDmy(g.inDate), 'date', ' placeholder="DD-MM-YYYY"') + '<span class="dt">' + self.pretty(g.inDate) + '</span></td>' +
                    '<td>' + (g.airGroupId ? '<b title="Reserved from Manage Groups">' + g.seats + '</b>' : self.inp('groups', i, 'seats', g.seats || '', 'num')) + '</td><td>' + self.inp('groups', i, 'openSeats', g.openSeats || 0, 'num') + '</td><td>' + self.inp('groups', i, 'fare', g.fare || '', 'num') + '</td><td>' + self.inp('groups', i, 'childFare', g.childFare || '', 'num') + '</td><td>' + self.inp('groups', i, 'infantFare', g.infantFare || '', 'num') + '</td>' +
                    '<td>' + self.inp('groups', i, 'baggage', g.baggage) + '</td><td>' + self.inp('groups', i, 'mkNights', g.mkNights || '', 'num') + '</td><td>' + self.inp('groups', i, 'mdNights', g.mdNights || '', 'num') + '</td>' +
                    '<td>' + self.inp('groups', i, 'trip.mkFirst', (g.trip || {}).mkFirst || '', 'num', ' placeholder="HALF"') + '</td>' +
                    self.tripCells(g, i) +
                    '<td>' + self.sel('groups', i, 'status', g.status, [['Opened', 'OPEN'], ['Unopened', 'UNOPENED']]) + '</td><td style="text-align:center"><button class="tripb' + (g.trip && (g.trip.outNo || g.trip.inNo || (g.trip.legs || []).length) ? ' on' : '') + '" data-i="' + i + '" title="Flight numbers, timings and transport that go on the voucher">' + (g.trip && (g.trip.outNo || g.trip.inNo || (g.trip.legs || []).length) ? '&#10003; ' : '') + 'DETAILS</button></td><td>' + (g.airGroupId ? '' : '<button class="del" data-a="groups" data-i="' + i + '" title="Remove">&times;</button>') + '</td></tr>';
            });
            return this.pastBar() + h + '</table><button class="add" data-a="groups">+ ADD FLIGHT GROUP</button> <button class="add pasterows">PASTE FROM EXCEL</button></div>';
        },


        hcell: function (x, city) {
            var m = hm(x.name), ic = '<img alt="" class="hkic" src="' + (city === 'md' ? HKLGM : HKLGK) + '">', n = ic + this.esc(x.name); if (!m) { return '<span class="nm0"><b class="nm">' + n + '</b></span>'; }
            var c = m.shuttle ? 'w' : (m.m <= 700 ? 'g' : (m.m <= 1500 ? 'a' : 'r')), mp = (m.maps || [['', m.dir]]).map(function (x) { return '<a class="ch k pn" target="_blank" rel="noopener" href="' + x[1] + '" title="Map' + (x[0] ? ' ' + x[0] : '') + '"><svg viewBox="0 0 24 24" width="13" height="13" fill="#f3d98b" style="display:inline-block;vertical-align:middle"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg></a>'; }).join('');
            var self = this, many = m.many;
            var photo = m.n ? '<span class="th pb" data-gal="' + this.esc(x.name) + '" title="View ' + m.n + ' photos' + (m.many ? ' (' + (m.groups || []).map(function (g) { return self.esc(g[0]); }).join(', ') + ')' : '') + '"><span class="fas fa-camera"></span>' + m.n + '</span>' : '';
            return '<div class="hm"><div class="hbx"><div class="hr1"><b class="nm">' + n + '</b><span class="hic">' + photo + mp + '</span></div><div class="hmr"><span class="ch ' + c + '">' + (m.shuttle ? 'SHUTTLE' : m.m.toLocaleString('en-US') + ' M FROM HARAM') + '</span>' + (m.shuttle ? '' : '<span class="ch w">~' + m.walk + ' MIN WALK</span>') + '</div><div class="hms">' + m.area + (m.note ? (m.area ? ' &middot; ' : '') + m.note : '') + '</div></div></div>';
        },

        gallery: function (name, first) {
            var m = hm(name); if (!m || !m.n) { return; } var self = this, i = 1;
            $('.hm-ov').remove();
            function gof(k) { var r = null; (m.groups || []).forEach(function (g) { if (k >= g[1] && k <= g[2]) { r = g; } }); return r; }
            var $o = $('<div class="hm-ov"><div class="hm-bx"><div class="hm-hd"><b>' + this.esc(name) + '</b><span>' + (m.shuttle ? 'SHUTTLE' : m.m + ' M FROM HARAM') + ' &middot; ' + m.area + '</span><button class="hm-x">&times;</button></div><div class="hm-st"><button class="hm-p">&lsaquo;</button><img><button class="hm-nx">&rsaquo;</button></div><div class="hm-ct"></div><div class="hm-tb"></div>' + (m.maps || [['', m.dir]]).map(function (x) { return '<a class="hm-mp" target="_blank" rel="noopener" href="' + x[1] + '">OPEN IN GOOGLE MAPS' + (x[0] ? ' - ' + x[0] : '') + '</a>'; }).join('') + '</div></div>').appendTo('body');
            var tb = ''; for (var k = 1; k <= m.n; k++) { var g0 = gof(k); if (g0 && g0[1] === k) { tb += '<span class="hm-gl">' + g0[0] + '</span>'; } tb += '<img data-k="' + k + '" src="' + m.dirName + k + '.jpg">'; } $o.find('.hm-tb').html(tb);
            if (m.groups) { $o.find('.hm-st').before('<div class="hm-gr">' + m.groups.map(function (g) { return '<button data-f="' + g[1] + '">' + g[0] + ' (' + (g[2] - g[1] + 1) + ')</button>'; }).join('') + '</div>'); $o.on('click', '.hm-gr button', function () { show(+$(this).data('f')); }); }
            function show(k) { i = (k - 1 + m.n) % m.n + 1; $o.find('.hm-st img').attr('src', m.url(i)); var g1 = gof(i); $o.find('.hm-ct').html(g1 ? '<b>' + g1[0] + '</b> &middot; ' + (i - g1[1] + 1) + ' / ' + (g1[2] - g1[1] + 1) : i + ' / ' + m.n); $o.find('.hm-gr button').removeClass('on').filter(function () { return g1 && +$(this).data('f') === g1[1]; }).addClass('on'); $o.find('.hm-tb img').removeClass('on').filter('[data-k="' + i + '"]').addClass('on'); }
            show(+first || 1);
            $(document).off('keydown.hmg').on('keydown.hmg', function (ev) {
                if (!$.contains(document.body, $o[0])) { $(document).off('keydown.hmg'); return; }
                if (ev.key === 'ArrowRight') { show(i + 1); ev.preventDefault(); } else if (ev.key === 'ArrowLeft') { show(i - 1); ev.preventDefault(); } else if (ev.key === 'Escape') { $o.remove(); }
            });
            $o.on('click', '.hm-p', function () { show(i - 1); }).on('click', '.hm-nx', function () { show(i + 1); }).on('click', '.hm-tb img', function () { show(+$(this).data('k')); }).on('click', '.hm-x', function () { $o.remove(); }).on('click', function (ev) { if (ev.target === $o[0]) { $o.remove(); } });
        },

        t_prices: function () {
            var self = this, p = this.plan, h = '';
            if (!p.groups.length) { return '<div class="card"><p class="note">No flight groups yet. Add one under Flight Groups.</p></div>'; }
            p.groups.forEach(function (g, gi) {
                if (!self.showPast && self.isPast(g)) { return; }
                var b = self.bookFor(g), hot = {}; b.hotels.forEach(function (x) { hot[x.id] = x; });
                var a = (self.airlines.filter(function (x) { return x.id === g.airlineId; })[0] || {}).name || '-';
                h += '<div class="card"><div class="gh"><b>' + self.esc(a) + ' ' + self.esc(g.pnr) + '</b><span>' + self.esc(g.sector) + '</span><span>' + self.pretty(g.outDate) + ' - ' + self.pretty(g.inDate) + '</span><span>' + (g.openSeats || 0) + ' OPEN / ' + g.seats + ' SEATS</span><span>FARE ' + self.nf(g.fare) + '</span><span>' + g.mkNights + ' + ' + g.mdNights + ' NIGHTS</span>' + (b.period ? '<span title="Price period">PRICES ' + self.toDmy(b.period.from).slice(0, 5) + ' TO ' + self.toDmy(b.period.to).slice(0, 5) + '</span>' : '') + '<span<span class="' + (g.status === 'Opened' ? 'op' : 'cl') + '">' + g.status.toUpperCase() + '</span><button class="pkdel" data-g="' + self.esc(g.id) + '" title="Delete the packages of this flight group">DELETE</button></div>' +
                    '<table><tr><th>MAKKAH HOTEL</th><th>MADINAH HOTEL</th><th>NIGHTS</th>' + TYPES.map(function (t) { return '<th>' + t[1] + '</th>'; }).join('') + '</tr>';
                var rn = 0;
                (b.combos || []).forEach(function (c) {
                    var mk = hot[c.mk], md = hot[c.md]; if (!c.active || !mk || !md) { return; }
                    rn++;
                    h += '<tr><td class="l">' + self.hcell(mk, 'mk') + '</td><td class="l">' + self.hcell(md, 'md') + '</td><td>' + self.nightsFor(g, c).join(' + ') + '</td>' + TYPES.map(function (t) { return '<td class="p">' + self.nf(self.price(g, mk, md, t[0], +g.fare, c)) + '</td>'; }).join('') + '</tr>';
                });
                h += '</table></div>';
            });
            return (p.groups.length ? '<div style="text-align:right;margin:0 0 10px"><button class="pkdel" data-g="*">DELETE ALL PACKAGES</button></div>' : '') + this.pastBar() + (h || '<div class="card"><p class="note">All flight groups have departed. Tick SHOW PAST FLIGHTS or add new flight groups.</p></div>');
        }
    });
});

/* HKSVG291 */
