define('custom:views/c-package/umrah3', ['view'], function (Dep) {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var TYPES = [['Sharing', 'SHARING'], ['Double', 'DOUBLE'], ['Triple', 'TRIPLE'], ['Quad', 'QUAD'], ['Quint', 'QUINT']];


    var HMEDIA = {
        'WHITE LION': {area: 'HIJRA ROAD', note: 'AFTER LAND PREMIUM HOTEL', m: 1200, walk: 15, n: 9,
            dir: 'https://maps.app.goo.gl/QzjufufVXvM48xzj6', dirName: 'client/custom/res/hotels/white-lion/'},
        'MASARAT GOLDEN': {area: 'IBRAHIM KHALIL ROAD', note: 'INSIDE KUBRI (BRIDGE)', m: 600, walk: 8, n: 8,
            dir: 'https://maps.app.goo.gl/k7fwMuCfxFuv3LLk7', dirName: 'client/custom/res/hotels/masarat-golden/'},
        'MASARAT KHALIL / NADA HIJRA': {area: 'IBRAHIM KHALIL ROAD', note: 'INSIDE KUBRI (BRIDGE)', m: 750, walk: 10, n: 13,
            groups: [['MASARAT KHALIL', 1, 8], ['NADA AL HIJRA', 9, 13]], maps: [['KHALIL', 'https://maps.app.goo.gl/Xp5Ydw48yzoNsoSF9'], ['NADA', 'https://maps.app.goo.gl/xp3FgELbJTNcLGGN6']], dir: 'https://maps.app.goo.gl/Xp5Ydw48yzoNsoSF9', dirName: 'client/custom/res/hotels/masarat-khalil/'}
        ,'HAMOUDA AL MASI': {area: 'MASJID BILAL SIDE', note: '', m: 650, walk: 8, n: 9, dir: 'https://maps.app.goo.gl/gTV4vaLfPzwzZnWD9', dirName: 'client/custom/res/hotels/hamouda-al-masi/'},
        'HAMOUDA NEBRAS 1&2 (OLD BURJ HAKEEM)': {area: 'MASJID BILAL SIDE', note: '', m: 450, walk: 6, n: 9, dir: 'https://maps.app.goo.gl/Y6vf9WqiVPbu1kG57', dirName: 'client/custom/res/hotels/hamouda-nebras-12/'},
        'HAMOUDA NEBRAS SILVER': {area: 'AL MUGHAISILAH AREA', note: '', m: 550, walk: 7, n: 0, dir: 'https://maps.app.goo.gl/jdFqEedPhZHHaNkGA', dirName: ''},
        'AFFAQ AL MASI / QADAT AL DYAFAH / HAMOUDA NEBRAS GOLDEN': {area: 'QADAT AL DIYAFAH', note: '', shuttle: true, n: 7, groups: [['QADAT AL DIYAFAH', 1, 7]], maps: [['QADAT', 'https://maps.app.goo.gl/1nBuzCQPoDooHpMc7']], dir: 'https://maps.app.goo.gl/1nBuzCQPoDooHpMc7', dirName: 'client/custom/res/hotels/qadat-al-diyafah/'},
        'WEDAM SIX': {area: 'IBRAHIM KHALIL ROAD', note: '', shuttle: true, n: 9,
            dir: 'https://maps.app.goo.gl/QYPhh7stvPWbAFXB7', dirName: 'client/custom/res/hotels/wedam-six/'}
    };
    function hm(name) { return HMEDIA[String(name || '').trim().toUpperCase()] || null; }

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
            var r = +h.room || 0, ov = {Double: h.dbl, Triple: h.tpl, Quad: h.qd, Quint: h.qn}[t];
            if (ov !== undefined && +ov > 0) { return +ov; }
            return t === 'Sharing' ? (+h.sharing || 0) : t === 'Quad' ? r / 4 : t === 'Quint' ? r / 5 : t === 'Triple' ? r / 3 : r / 2;
        },
        /** what the box shows when it is empty: the Room Rate divided by 2, 3, 4 or 5 */
        calcRoom: function (h, t) { var r = +h.room || 0; return r ? this.nf(t === 'Quad' ? r / 4 : t === 'Quint' ? r / 5 : t === 'Triple' ? r / 3 : r / 2) : ''; },
        mround: function (x, m) { return m > 0 ? Math.floor(x / m + 0.5) * m : x; },
        price: function (g, mk, md, t, fare) {
            var r = this.bookFor(g).rates, a = this.room(mk, t), b = this.room(md, t);
            if (a <= 0 || b <= 0 || !(fare > 0)) { return 0; }
            var sar = a * (+g.mkNights || 0) + b * (+g.mdNights || 0) + (+r.visa || 0) + (+r.ziarat || 0), roe = +r.roe > 0 ? +r.roe : 1;
            return this.mround(sar * roe + fare, +r.rounding || 0) + (+r.transport || 0);
        },

        afterRender: function () {
            this.css(); this.bind(); this.load();
        },

        load: function () {
            Espo.Ajax.getRequest('UmrahPlan/Data').then(function (r) {
                this.plan = r.plan; this.plan.books = this.plan.books || {}; this.plan.effFrom = this.plan.effFrom || '0000-00'; this.airlines = r.airlines; this.counts = r.packages; if (!(+this.plan.rates.roe > 1)) { this.plan.rates.roe = 75; }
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
                '.hk-um b.nm i{margin-right:7px;font-size:15px;color:#0b2a5b}.hk-um b.nm i.fa-kaaba{background:linear-gradient(#111 68%,#d9a02f 68%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}.hk-um b.nm i.fa-mosque{color:#1a7f45}' +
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
                '.hk-um .em{text-align:center;color:#64748b;padding:50px}' +
                '#hk-umm{position:fixed;inset:0;z-index:20000;background:rgba(8,20,48,.62);display:flex;align-items:center;justify-content:center;padding:20px}' +
                '#hk-umm .bx{background:#fff;border-radius:16px;border-top:6px solid #d9b25f;max-width:460px;width:100%;padding:24px 26px;box-shadow:0 25px 70px rgba(0,0,0,.45);text-align:center}' +
                '#hk-umm h3{margin:0 0 8px;color:#0b2a5b;font-weight:800}#hk-umm p{color:#334155;font-size:14px;margin:0 0 18px;white-space:pre-line}' +
                '#hk-umm button{border:1px solid #d9b25f;border-radius:10px;padding:10px 28px;font-weight:800;cursor:pointer;margin:0 6px;background:#fff;color:#0b2a5b}#hk-umm button.ok{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '</style>');
        },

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
            $e.on('click', '.th', function () { self.gallery($(this).data('gal')); });
            $e.on('click', '.pastk', function () { self.showPast = $(this).is(':checked'); self.draw(); });
            $e.on('click', '.newmonth', function () { self.newMonth(); });
            $e.on('click', '.pasterows', function () { self.pasteRows(); });
            $e.on('click', '.sv', function () { self.save(); });
            $e.on('click', '.add', function () { self.addRow($(this).data('a'), $(this).data('c')); });
            $e.on('click', '.del', function () {
                var a = $(this).data('a'), i = $(this).data('i'), self2 = self;
                self.modal('Remove this row?', 'Packages made from it are closed (not deleted) when you save.', function () { self2.plan[a].splice(i, 1); self2.dirty = true; self2.draw(); });
            });
            $e.on('click', '.auto', function () { var g = self.plan.groups[$(this).data('i')]; self.autoNights(g); self.dirty = true; self.draw(); });
            $e.on('click', '.mgres', function () { var id = $(this).data('g'); self.reserve(id, parseInt($e.find('.mgin[data-g="' + id + '"]').val(), 10) || 0); });
            $e.on('click', '.seed', function () { self.seed(); });
            $e.on('click', '.tripb', function () { self.tripForm(+$(this).data('i')); });
            $e.on('change', '[data-a]', function () { self.edit($(this)); });
        },

        edit: function ($i) {
            var a = $i.data('a'), f = $i.data('f'), i = $i.data('i'), v = $i.val(), t = $i.data('type'), self2 = this;
            if (a === 'groups' && f === 'status') { this.setStatus(this.plan.groups[i], v); return; }
            if (a === 'groups' && String(f).indexOf('trip.') === 0) {
                var g0 = this.plan.groups[i]; g0.trip = g0.trip || {}; var k0 = String(f).slice(5);
                g0.trip[k0] = (k0 === 'mkFirst') ? (v === '' ? '' : String(parseInt(v, 10) || '')) : String(v).toUpperCase();
                if (k0 !== 'outDep' && k0 !== 'outArr' && k0 !== 'inDep' && k0 !== 'inArr') { $i.val(g0.trip[k0]); }
                this.dirty = true; this.$el.find('.sv').removeAttr('disabled'); return;
            }
            $i.removeClass('hk-bad').next('.badmsg').remove();
            var obj = a === 'rates' ? this.plan.rates : this.plan[a][i];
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
            else if (a === 'combos') { p.combos.push({id: this.uid(), mk: '', md: '', active: true}); }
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
                this.plan = r.plan; this.counts = r.packages; this.dirty = false;
                var n = r.result; this.draw();
                this.modal('Live packages updated', n.created + ' package(s) created, ' + n.updated + ' updated, ' + n.closed + ' closed.\nUmrah Packages (Live) now shows the new prices.');
            }.bind(this), function (xhr) {
                var m = (xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'The plan could not be saved.';
                $b.removeAttr('disabled').text('SAVE & UPDATE LIVE PACKAGES'); this.modal('Not saved', m);
                if (xhr && xhr.errorIsHandled !== undefined) { xhr.errorIsHandled = true; }
            }.bind(this));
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
            var tabs = [['prices', 'Prices'], ['groups', 'Flight Groups'], ['hotels', 'Hotels'], ['combos', 'Hotel Pairs'], ['rates', 'Rates']];
            h += '<div class="hero"><div><h2>Umrah Packages</h2><p>Set the rates and add flight groups. Every Umrah package and Umrah Packages (Live) recalculate when you save.</p></div>' +
                '<div class="cnt"><div class="cn"><b>' + (c.Opened || 0) + '</b><small>LIVE</small></div><div class="cn"><b>' + (c.Unopened || 0) + '</b><small>UNOPENED</small></div><div class="cn"><b>' + (c.Sold || 0) + '</b><small>SOLD</small></div>' +
                '<button class="sv"' + (this.dirty ? '' : ' disabled') + '>SAVE &amp; UPDATE LIVE PACKAGES</button></div></div>';
            h += '<div class="tabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (self.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>';
            var empty = !p.hotels.length && !p.groups.length;
            if (empty) { h += '<div class="card"><h4>START FROM YOUR SHEET</h4><p class="note">Nothing is set up yet. Load the rates, hotels, hotel pairs and flight groups from UMRAH PACKAGES OCT, or add them one by one.</p><button class="add seed">Load from UMRAH PACKAGES OCT sheet</button></div>'; }
            h += this['t_' + this.tab]();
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
        bookFor: function (g) {
            var self = this, p = this.plan, m = String(g.outDate || '').slice(0, 10), cur = this.kd(p.effFrom), books = p.books || {}, keys = Object.keys(books).sort(function (x, y) { return self.kd(x) < self.kd(y) ? -1 : 1; }), pick = null;
            if (!keys.length || !m || m >= cur) { return p; }
            keys.forEach(function (k) { if (self.kd(k) <= m) { pick = k; } });
            return books[pick || keys[0]];
        },

        /* Flight numbers, timings and Makkah / Madinah transport of one flight group. Not shown in the package view: copied to the voucher when someone books. */
        tripForm: function (i) {
            var self = this, g = this.plan.groups[i], e = this.esc.bind(this);
            var T = JSON.parse(JSON.stringify(g.trip || {})); T.legs = T.legs || [];
            var ROUTES = ['JEDDAH AIRPORT - MAKKAH', 'JEDDAH AIRPORT - MADINAH', 'MAKKAH - MADINAH', 'MADINAH - MAKKAH', 'MADINAH AIRPORT - MADINAH', 'MADINAH - MADINAH AIRPORT', 'MAKKAH - JEDDAH AIRPORT', 'MADINAH - JEDDAH AIRPORT', 'ZIYARAT MAKKAH', 'ZIYARAT MADINAH'];
            var VEH = ['BUS', 'COASTER', 'GMC', 'HIACE', 'SEDAN'];
            var city = function (r) { return /MADINAH/.test(r.split(' - ')[0]) || r === 'ZIYARAT MADINAH' ? 'MADINAH' : (/MAKKAH/.test(r) && r !== 'MAKKAH - MADINAH' || r === 'MAKKAH - MADINAH' ? 'MAKKAH' : 'MAKKAH'); };
            var field = function (k, lbl, type, w) { return '<label class="tf"><span>' + lbl + '</span><input data-k="' + k + '" type="' + (type || 'text') + '" value="' + e(T[k] || '') + '"' + (w ? ' style="width:' + w + '"' : '') + '></label>'; };
            var legRows = function () {
                return T.legs.map(function (l, n) {
                    return '<tr><td><select data-l="' + n + '" data-f="route">' + ROUTES.map(function (r) { return '<option' + (r === l.route ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></td>' +
                        '<td><select data-l="' + n + '" data-f="vehicle"><option value="">-</option>' + VEH.map(function (v) { return '<option' + (v === l.vehicle ? ' selected' : '') + '>' + v + '</option>'; }).join('') + '</select></td>' +
                        '<td><input data-l="' + n + '" data-f="day" type="number" min="0" max="60" value="' + (l.day || 0) + '" style="width:64px"></td>' +
                        '<td><input data-l="' + n + '" data-f="time" type="time" value="' + e(l.time || '') + '"></td>' +
                        '<td><button class="tdel" data-n="' + n + '" title="Remove">&times;</button></td></tr>';
                }).join('') || '<tr><td colspan="5" style="color:#64748b;font-weight:700;padding:10px">No transport yet. Press FILL STANDARD UMRAH TRANSFERS or add your own.</td></tr>';
            };
            var body = '<style>.tf{display:inline-flex;flex-direction:column;gap:3px;margin:0 10px 8px 0;font-size:11px;font-weight:800;color:#64748b}.tf input,.tl select,.tl input{height:36px;border:1px solid #d9dfeb;border-radius:8px;padding:0 8px;font-weight:700;color:#0b2a5b;text-transform:uppercase}.tl{width:100%;border-collapse:separate;border-spacing:0 4px}.tl th{font-size:11px;color:#64748b;text-align:left}.tdel{border:0;background:#fde2e2;color:#a12626;border-radius:8px;width:30px;height:30px;font-size:18px;cursor:pointer}.tsec{font-size:12px;font-weight:800;color:#0b2a5b;margin:10px 0 6px;border-bottom:2px solid #d9b25f;padding-bottom:3px}.tbtn{border:1px solid #d9b25f;background:#fff8e6;color:#0b2a5b;font-weight:800;border-radius:16px;padding:6px 12px;cursor:pointer;margin:4px 6px 0 0}</style>' +
                '<div class="tsec">OUT-BOUND FLIGHT (' + e(g.sector || '') + ')</div>' + field('outNo', 'FLIGHT NO', 'text', '110px') + field('outDep', 'DEPARTS', 'time') + field('outArr', 'ARRIVES JEDDAH', 'time') +
                '<div class="tsec">IN-BOUND FLIGHT</div>' + field('inNo', 'FLIGHT NO', 'text', '110px') + field('inDep', 'DEPARTS JEDDAH / MADINAH', 'time') + field('inArr', 'ARRIVES', 'time') +
                '<div class="tsec">HOTEL SECTORS ON THE VOUCHER</div><label class="tf"><span>STAY ORDER ON THE VOUCHER</span><select data-k="mmm" style="height:36px;border:1px solid #d9dfeb;border-radius:8px;padding:0 8px;font-weight:700;color:#0b2a5b"><option value="1"' + (String(T.mmm) !== '0' ? ' selected' : '') + '>MAKKAH - MADINAH - MAKKAH (DEFAULT)</option><option value="0"' + (String(T.mmm) === '0' ? ' selected' : '') + '>MAKKAH THEN MADINAH ONLY</option></select></label><label class="tf"><span>MAKKAH NIGHTS BEFORE MADINAH (EMPTY = HALF)</span><input data-k="mkFirst" type="number" min="0" max="60" value="' + e(T.mkFirst || '') + '" style="width:110px"></label><span class="seq" style="font-size:12px;font-weight:800;color:#0b2a5b"></span><p style="margin:0 0 4px;font-size:12px;color:#475569">This group has ' + (+g.mkNights || 0) + ' Makkah + ' + (+g.mdNights || 0) + ' Madinah nights. Example: 4 here = 4 nights Makkah, then ' + (+g.mdNights || 0) + ' Madinah, then ' + Math.max(0, (+g.mkNights || 0) - 4) + ' Makkah. Leave empty for all Makkah nights first.</p>' +
                '<div class="tsec">MAKKAH + MADINAH SECTORS AND TRANSPORT</div><p style="margin:0 0 6px;font-size:12px;color:#475569">DAY = days after arrival (0 = the arrival day). These rows go onto the voucher when the package is booked.</p>' +
                '<table class="tl"><tr><th>SECTOR</th><th>VEHICLE</th><th>DAY</th><th>PICK-UP TIME</th><th></th></tr><tbody class="lg">' + legRows() + '</tbody></table>' +
                '<button class="tbtn tadd">+ ADD SECTOR</button><button class="tbtn tfill">FILL STANDARD UMRAH TRANSFERS (ONE CLICK)</button><button class="tbtn tall">APPLY THIS PATTERN TO ALL FLIGHT GROUPS</button>';
            this.popForm('Trip details - ' + (g.pnr || g.sector || 'flight group'), body, 'Save details', function ($m) {
                $m.find('[data-k]').each(function () { var k = $(this).data('k'); T[k] = String($(this).val() || '').toUpperCase(); });
                T.legs = T.legs.filter(function (l) { return l.route; });
                g.trip = T; self.dirty = true; self.draw();
            });
            var $m = $('#hk-umm'); $m.find('.bx').css('max-width', '760px');
            var redraw = function () { $m.find('.lg').html(legRows()); };
            $m.on('change input', '[data-l]', function () { var l = T.legs[+$(this).data('l')], f = $(this).data('f'); l[f] = f === 'day' ? (parseInt($(this).val(), 10) || 0) : $(this).val(); });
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

        t_rates: function () {
            var r = this.plan.rates, self = this, f = [['roe', 'R.O.E (1 SAR = PKR)'], ['visa', 'VISA RATE (SAR)'], ['ziarat', 'ZIARAT MAK + MED (SAR)'], ['transport', 'DISCOUNT ADD-ON (PKR)'], ['rounding', 'ROUND PRICE TO (PKR)'], ['infant', 'INFANT FARE (PKR)']];
            var bk = Object.keys(this.plan.books || {}).sort().map(function (k) { return self.monthName(k).replace('ALL MONTHS', 'THE EARLIEST FLIGHTS'); });
            return '<div class="card"><h4>' + (this.plan.effFrom && this.plan.effFrom !== '0000-00' ? 'THESE PRICES ARE FOR FLIGHTS DEPARTING FROM ' + this.monthName(this.plan.effFrom).toUpperCase() : 'THESE PRICES ARE FOR ALL FLIGHT GROUPS') + '</h4><p class="note">' + (bk.length ? 'Earlier flights keep their own saved prices. ' : 'These prices apply to every flight group. ') + 'When a new month needs new prices press NEW PRICES FROM A DATE: everything is copied, you only change the numbers.</p><button class="add newmonth">NEW PRICES FROM A DATE</button></div>' +
                '<div class="card"><h4>RATES</h4><p class="note">Hotel, visa and ziarat rates are entered in SAR. Price (PKR) = (Makkah room x nights + Madinah room x nights + Visa + Ziarat) x R.O.E + air fare, rounded, + discount add-on. Air fare, discount add-on, rounding and infant fare are in PKR, and every price shown is in PKR.</p><div class="rates">' +
                f.map(function (x) { return '<div><label>' + x[1] + '</label>' + self.inp('rates', 0, x[0], r[x[0]], 'num') + '</div>'; }).join('') + '</div></div>';
        },

        t_hotels: function () {
            var self = this, h = '';
            [['MAK', 'MAKKAH HOTELS'], ['MED', 'MADINAH HOTELS']].forEach(function (cc) {
                h += '<div class="card"><h4>' + cc[1] + '</h4><p class="note">Double, Triple, Quad and Quint: type your own rate, or leave the box empty and it is worked out from the Room Rate (the grey number).</p><table><tr><th>HOTEL</th><th>LOCATION</th><th>DISTANCE</th><th>ROOM RATE (SAR)</th><th>SHARING (SAR)</th><th>DOUBLE (SAR)</th><th>TRIPLE (SAR)</th><th>QUAD (SAR)</th><th>QUINT (SAR)</th><th></th></tr>';
                self.plan.hotels.forEach(function (x, i) {
                    if (x.city !== cc[0]) { return; }
                    h += '<tr><td class="l">' + self.inp('hotels', i, 'name', x.name) + '</td><td>' + self.inp('hotels', i, 'location', x.location) + '</td><td>' + self.inp('hotels', i, 'distance', x.distance) + '</td><td>' + self.inp('hotels', i, 'room', x.room, 'num') + '</td><td>' +
                        self.inp('hotels', i, 'sharing', x.sharing || '', 'num', ' placeholder="N/A"') + '</td>' + [['dbl', 'Double'], ['tpl', 'Triple'], ['qd', 'Quad'], ['qn', 'Quint']].map(function (z) { return '<td>' + self.inp('hotels', i, z[0], x[z[0]] || '', 'num', ' placeholder="' + (self.calcRoom(x, z[1]) || 'N/A') + '"') + '</td>'; }).join('') + self.delBtn('hotels', i) + '</tr>';
                });
                h += '</table><button class="add" data-a="hotels" data-c="' + cc[0] + '">+ ADD HOTEL</button></div>';
            });
            return h;
        },

        t_combos: function () {
            var self = this, p = this.plan, mk = [], md = [];
            p.hotels.forEach(function (x) { (x.city === 'MAK' ? mk : md).push([x.id, self.esc(x.name)]); });
            var h = '<div class="card"><h4>HOTEL PAIRS</h4><p class="note">Each flight group gets one package for every active pair.</p><table><tr><th>MAKKAH HOTEL</th><th>MADINAH HOTEL</th><th>ACTIVE</th><th></th></tr>';
            p.combos.forEach(function (c, i) {
                h += '<tr><td>' + self.sel('combos', i, 'mk', c.mk, mk) + '</td><td>' + self.sel('combos', i, 'md', c.md, md) + '</td><td><input type="checkbox" data-a="combos" data-i="' + i + '" data-f="active" data-type="bool"' + (c.active ? ' checked' : '') + ' style="width:20px;min-width:0;height:20px"></td>' + self.delBtn('combos', i) + '</tr>';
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
            var h = this.mgPanel() + '<div class="card"><h4>FLIGHT GROUPS</h4><p class="note">Add a new group with its fares and the prices appear in Live. Dates are DD-MM-YYYY. Nights fill automatically from the dates (20 days = 12 + 8).</p><table><tr><th>AIRLINE</th><th>PNR</th><th>SECTOR</th><th>OUT-BOUND</th><th>IN-BOUND</th><th>TOTAL SEATS</th><th>OPEN SEATS</th><th>ADULT FARE</th><th>CHILD FARE</th><th>INFANT FARE</th><th>BAGGAGE</th><th>MAKKAH NIGHTS</th><th>MADINAH NIGHTS</th><th>MAKKAH NIGHTS BEFORE MADINAH</th><th>OUT FLIGHT NO</th><th>OUT DEPARTS</th><th>OUT ARRIVES</th><th>IN FLIGHT NO</th><th>IN DEPARTS</th><th>IN ARRIVES</th><th>STATUS</th><th>SECTORS &amp; TRANSPORT</th><th></th></tr>';
            p.groups.forEach(function (g, i) {
                if (!self.showPast && self.isPast(g)) { return; }
                h += '<tr><td>' + self.sel('groups', i, 'airlineId', g.airlineId, air) + '</td><td>' + self.inp('groups', i, 'pnr', g.pnr) + '</td><td>' + self.inp('groups', i, 'sector', g.sector, 'text', ' placeholder="ISB-JED-ISB"') + '</td>' +
                    '<td>' + self.inp('groups', i, 'outDate', self.toDmy(g.outDate), 'date', ' placeholder="DD-MM-YYYY"') + '<span class="dt">' + self.pretty(g.outDate) + '</span></td>' +
                    '<td>' + self.inp('groups', i, 'inDate', self.toDmy(g.inDate), 'date', ' placeholder="DD-MM-YYYY"') + '<span class="dt">' + self.pretty(g.inDate) + '</span></td>' +
                    '<td>' + (g.airGroupId ? '<b title="Reserved from Manage Groups">' + g.seats + '</b>' : self.inp('groups', i, 'seats', g.seats || '', 'num')) + '</td><td>' + self.inp('groups', i, 'openSeats', g.openSeats || 0, 'num') + '</td><td>' + self.inp('groups', i, 'fare', g.fare || '', 'num') + '</td><td>' + self.inp('groups', i, 'childFare', g.childFare || '', 'num') + '</td><td>' + self.inp('groups', i, 'infantFare', g.infantFare || '', 'num') + '</td>' +
                    '<td>' + self.inp('groups', i, 'baggage', g.baggage) + '</td><td>' + self.inp('groups', i, 'mkNights', g.mkNights || '', 'num') + '</td><td>' + self.inp('groups', i, 'mdNights', g.mdNights || '', 'num') + '</td>' +
                    '<td>' + self.inp('groups', i, 'trip.mkFirst', (g.trip || {}).mkFirst || '', 'num', ' placeholder="HALF"') + '</td>' +
                    '<td>' + self.inp('groups', i, 'trip.outNo', (g.trip || {}).outNo || '', 'text', ' placeholder="SV 727"') + '</td><td>' + self.inp('groups', i, 'trip.outDep', (g.trip || {}).outDep || '', 'time', ' type="time"') + '</td><td>' + self.inp('groups', i, 'trip.outArr', (g.trip || {}).outArr || '', 'time', ' type="time"') + '</td>' +
                    '<td>' + self.inp('groups', i, 'trip.inNo', (g.trip || {}).inNo || '', 'text', ' placeholder="SV 728"') + '</td><td>' + self.inp('groups', i, 'trip.inDep', (g.trip || {}).inDep || '', 'time', ' type="time"') + '</td><td>' + self.inp('groups', i, 'trip.inArr', (g.trip || {}).inArr || '', 'time', ' type="time"') + '</td>' +
                    '<td>' + self.sel('groups', i, 'status', g.status, [['Opened', 'OPEN'], ['Unopened', 'UNOPENED']]) + '</td><td style="text-align:center"><button class="tripb' + (g.trip && (g.trip.outNo || g.trip.inNo || (g.trip.legs || []).length) ? ' on' : '') + '" data-i="' + i + '" title="Flight numbers, timings and transport that go on the voucher">' + (g.trip && (g.trip.outNo || g.trip.inNo || (g.trip.legs || []).length) ? '&#10003; ' : '') + 'DETAILS</button></td><td>' + (g.airGroupId ? '' : '<button class="del" data-a="groups" data-i="' + i + '" title="Remove">&times;</button>') + '</td></tr>';
            });
            return this.pastBar() + h + '</table><button class="add" data-a="groups">+ ADD FLIGHT GROUP</button> <button class="add pasterows">PASTE FROM EXCEL</button></div>';
        },


        hcell: function (x, city) {
            var m = hm(x.name), ic = '<i class="fas fa-' + (city === 'md' ? 'mosque' : 'kaaba') + '"></i>', n = ic + this.esc(x.name); if (!m) { return '<span class="nm0"><b class="nm">' + n + '</b></span>'; }
            var c = m.shuttle ? 'w' : (m.m <= 700 ? 'g' : (m.m <= 1500 ? 'a' : 'r')), mp = (m.maps || [['', m.dir]]).map(function (x) { return '<a class="ch k pn" target="_blank" rel="noopener" href="' + x[1] + '" title="Map' + (x[0] ? ' ' + x[0] : '') + '"><svg viewBox="0 0 24 24" width="13" height="13" fill="#f3d98b" style="display:block"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg></a>'; }).join('');
            var photo = m.n ? '<span class="th pb" data-gal="' + this.esc(x.name) + '" title="View ' + m.n + ' photos"><span class="fas fa-camera"></span>' + m.n + '</span>' : '';
            return '<div class="hm"><div class="hbx"><div class="hr1"><b class="nm">' + n + '</b><span class="hic">' + photo + mp + '</span></div><div class="hmr"><span class="ch ' + c + '">' + (m.shuttle ? 'SHUTTLE' : m.m.toLocaleString('en-US') + ' M FROM HARAM') + '</span>' + (m.shuttle ? '' : '<span class="ch w">~' + m.walk + ' MIN WALK</span>') + '</div><div class="hms">' + m.area + (m.note ? (m.area ? ' &middot; ' : '') + m.note : '') + '</div></div></div>';
        },

        gallery: function (name) {
            var m = hm(name); if (!m) { return; } var self = this, i = 1;
            $('.hm-ov').remove();
            function gof(k) { var r = null; (m.groups || []).forEach(function (g) { if (k >= g[1] && k <= g[2]) { r = g; } }); return r; }
            var $o = $('<div class="hm-ov"><div class="hm-bx"><div class="hm-hd"><b>' + this.esc(name) + '</b><span>' + (m.shuttle ? 'SHUTTLE' : m.m + ' M FROM HARAM') + ' &middot; ' + m.area + '</span><button class="hm-x">&times;</button></div><div class="hm-st"><button class="hm-p">&lsaquo;</button><img><button class="hm-nx">&rsaquo;</button></div><div class="hm-ct"></div><div class="hm-tb"></div>' + (m.maps || [['', m.dir]]).map(function (x) { return '<a class="hm-mp" target="_blank" rel="noopener" href="' + x[1] + '">OPEN IN GOOGLE MAPS' + (x[0] ? ' - ' + x[0] : '') + '</a>'; }).join('') + '</div></div>').appendTo('body');
            var tb = ''; for (var k = 1; k <= m.n; k++) { var g0 = gof(k); if (g0 && g0[1] === k) { tb += '<span class="hm-gl">' + g0[0] + '</span>'; } tb += '<img data-k="' + k + '" src="' + m.dirName + k + '.jpg">'; } $o.find('.hm-tb').html(tb);
            if (m.groups) { $o.find('.hm-st').before('<div class="hm-gr">' + m.groups.map(function (g) { return '<button data-f="' + g[1] + '">' + g[0] + ' (' + (g[2] - g[1] + 1) + ')</button>'; }).join('') + '</div>'); $o.on('click', '.hm-gr button', function () { show(+$(this).data('f')); }); }
            function show(k) { i = (k - 1 + m.n) % m.n + 1; $o.find('.hm-st img').attr('src', m.dirName + i + '.jpg'); var g1 = gof(i); $o.find('.hm-ct').html(g1 ? '<b>' + g1[0] + '</b> &middot; ' + (i - g1[1] + 1) + ' / ' + (g1[2] - g1[1] + 1) : i + ' / ' + m.n); $o.find('.hm-gr button').removeClass('on').filter(function () { return g1 && +$(this).data('f') === g1[1]; }).addClass('on'); $o.find('.hm-tb img').removeClass('on').filter('[data-k="' + i + '"]').addClass('on'); }
            show(1);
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
                h += '<div class="card"><div class="gh"><b>' + self.esc(a) + ' ' + self.esc(g.pnr) + '</b><span>' + self.esc(g.sector) + '</span><span>' + self.pretty(g.outDate) + ' - ' + self.pretty(g.inDate) + '</span><span>' + (g.openSeats || 0) + ' OPEN / ' + g.seats + ' SEATS</span><span>FARE ' + self.nf(g.fare) + '</span><span>' + g.mkNights + ' + ' + g.mdNights + ' NIGHTS</span><span class="' + (g.status === 'Opened' ? 'op' : 'cl') + '">' + g.status.toUpperCase() + '</span></div>' +
                    '<table><tr><th>MAKKAH HOTEL</th><th>MADINAH HOTEL</th>' + TYPES.map(function (t) { return '<th>' + t[1] + '</th>'; }).join('') + '</tr>';
                var rn = 0;
                (b.combos || []).forEach(function (c) {
                    var mk = hot[c.mk], md = hot[c.md]; if (!c.active || !mk || !md) { return; }
                    rn++;
                    h += '<tr><td class="l">' + self.hcell(mk, 'mk') + '</td><td class="l">' + self.hcell(md, 'md') + '</td>' + TYPES.map(function (t) { return '<td class="p">' + self.nf(self.price(g, mk, md, t[0], +g.fare)) + '</td>'; }).join('') + '</tr>';
                });
                h += '</table></div>';
            });
            return this.pastBar() + (h || '<div class="card"><p class="note">All flight groups have departed. Tick SHOW PAST FLIGHTS or add new flight groups.</p></div>');
        }
    });
});
