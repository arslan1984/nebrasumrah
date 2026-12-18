define('custom:views/c-package/umrah2', ['view'], function (Dep) {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var TYPES = [['Sharing', 'SHARING'], ['Quad', 'QUAD'], ['Triple', 'TRIPLE'], ['Double', 'DOUBLE']];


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
            this.plan = null; this.airlines = []; this.tab = 'prices'; this.counts = {}; this.dirty = false;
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
            var r = +h.room || 0;
            return t === 'Sharing' ? (+h.sharing || 0) : t === 'Quad' ? r / 4 : t === 'Triple' ? r / 3 : r / 2;
        },
        mround: function (x, m) { return m > 0 ? Math.floor(x / m + 0.5) * m : x; },
        price: function (g, mk, md, t, fare) {
            var r = this.plan.rates, a = this.room(mk, t), b = this.room(md, t);
            if (a <= 0 || b <= 0 || !(fare > 0)) { return 0; }
            var cost = a * (+g.mkNights || 0) + b * (+g.mdNights || 0) + (+r.visa || 0) + (+r.ziarat || 0);
            return this.mround(cost + fare, +r.rounding || 0) + (+r.transport || 0);
        },

        afterRender: function () {
            this.css(); this.bind(); this.load();
        },

        load: function () {
            Espo.Ajax.getRequest('UmrahPlan/Data').then(function (r) {
                this.plan = r.plan; this.airlines = r.airlines; this.counts = r.packages; this.plan.rates.roe = 1;
                /* a group on a code-only airline (PK, 9P ...) moves to the airline with the logo and details (PIA, FLY JINNAH ...) */
                var A = this.airlines, byId = {}; A.forEach(function (a) { byId[a.id] = a; });
                this.plan.groups.forEach(function (g) {
                    var a = byId[g.airlineId]; if (!a || a.logo) { return; }
                    var b = A.filter(function (x) { return x.code === a.code && x.logo; })[0];
                    if (b) { g.airlineId = b.id; this.dirty = true; }
                }.bind(this));
                this.draw();
            }.bind(this), function () { this.$el.find('.hk-um').html('<div class="em">YOU DO NOT HAVE ACCESS TO UMRAH PACKAGES.</div>'); }.bind(this));
        },

        css: function () {
            if ($('#hk-um-css').length) { return; }
            $('head').append('<style id="hk-um-css">' +
                '.hk-um .hm{display:flex;gap:10px;align-items:center}.hk-um .hm .th{position:relative;flex:0 0 78px;height:58px;border-radius:8px;overflow:hidden;cursor:pointer;border:1px solid #d9b25f}.hk-um .hm .th img{width:100%;height:100%;object-fit:cover;display:block}.hk-um .hm .th i{position:absolute;left:0;right:0;bottom:0;background:rgba(7,29,66,.85);color:#f3d98b;font:700 9px/14px Segoe UI,sans-serif;text-align:center;font-style:normal}' +
                '.hk-um .hmr{display:flex;gap:5px;flex-wrap:wrap;margin-top:4px}.hk-um .ch{font:700 10px/1 Segoe UI,sans-serif;padding:4px 7px;border-radius:10px;text-decoration:none;white-space:nowrap}.hk-um .ch.g{background:#dff5e5;color:#17703a}.hk-um .ch.a{background:#fdf1d3;color:#8a5b00}.hk-um .ch.r{background:#fde2e2;color:#a12626}.hk-um .ch.w{background:#e8eefb;color:#1d3f85}.hk-um .ch.k{background:#071d42;color:#f3d98b}.hk-um .hms{font-size:10px;color:#6b7280;margin-top:3px}' +
                '.hm-gr{display:flex;gap:8px;padding:10px 14px;background:#f3f6fc}.hm-gr button{border:1px solid #c9d6ee;background:#fff;color:#0b2a5b;font:700 12px Segoe UI,sans-serif;padding:7px 14px;border-radius:16px;cursor:pointer}.hm-gr button.on{background:#071d42;color:#f3d98b;border-color:#071d42}.hm-ct b{color:#0b2a5b;font-size:14px}.hm-ct{font-size:13px!important}.hm-tb{align-items:center}.hm-gl{flex:0 0 auto;font:700 10px Segoe UI,sans-serif;color:#fff;background:#d9a02f;padding:4px 8px;border-radius:4px;margin:0 2px 0 8px;writing-mode:horizontal-tb;white-space:nowrap}.hm-gl:first-child{margin-left:0}' +
                '.hk-um .hm .th.nop{background:#eef2f9;cursor:default;border-style:dashed}.hk-um .hm .th.nop i{background:none;color:#64748b;top:20px;bottom:auto}' +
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
            $e.on('click', '.sv', function () { self.save(); });
            $e.on('click', '.add', function () { self.addRow($(this).data('a'), $(this).data('c')); });
            $e.on('click', '.del', function () {
                var a = $(this).data('a'), i = $(this).data('i'), self2 = self;
                self.modal('Remove this row?', 'Packages made from it are closed (not deleted) when you save.', function () { self2.plan[a].splice(i, 1); self2.dirty = true; self2.draw(); });
            });
            $e.on('click', '.auto', function () { var g = self.plan.groups[$(this).data('i')]; self.autoNights(g); self.dirty = true; self.draw(); });
            $e.on('click', '.seed', function () { self.seed(); });
            $e.on('change', '[data-a]', function () { self.edit($(this)); });
        },

        edit: function ($i) {
            var a = $i.data('a'), f = $i.data('f'), i = $i.data('i'), v = $i.val(), t = $i.data('type');
            if (a === 'groups' && f === 'status') { this.setStatus(this.plan.groups[i], v); return; }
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

        t_rates: function () {
            var r = this.plan.rates, self = this, f = [['visa', 'VISA RATE (PKR)'], ['ziarat', 'ZIARAT MAK + MED (PKR)'], ['transport', 'DISCOUNT ADD-ON (PKR)'], ['rounding', 'ROUND PRICE TO (PKR)'], ['infant', 'INFANT FARE (PKR)']];
            return '<div class="card"><h4>RATES</h4><p class="note">Price = Makkah room x nights + Madinah room x nights + Visa + Ziarat + air fare, rounded, + discount add-on. All amounts are in PKR.</p><div class="rates">' +
                f.map(function (x) { return '<div><label>' + x[1] + '</label>' + self.inp('rates', 0, x[0], r[x[0]], 'num') + '</div>'; }).join('') + '</div></div>';
        },

        t_hotels: function () {
            var self = this, h = '';
            [['MAK', 'MAKKAH HOTELS'], ['MED', 'MADINAH HOTELS']].forEach(function (cc) {
                h += '<div class="card"><h4>' + cc[1] + '</h4><table><tr><th>HOTEL</th><th>LOCATION</th><th>DISTANCE</th><th>ROOM RATE (PKR)</th><th>SHARING (PKR)</th><th>QUAD</th><th>TRIPLE</th><th>DOUBLE</th><th></th></tr>';
                self.plan.hotels.forEach(function (x, i) {
                    if (x.city !== cc[0]) { return; }
                    h += '<tr><td class="l">' + self.inp('hotels', i, 'name', x.name) + '</td><td>' + self.inp('hotels', i, 'location', x.location) + '</td><td>' + self.inp('hotels', i, 'distance', x.distance) + '</td><td>' + self.inp('hotels', i, 'room', x.room, 'num') + '</td><td>' +
                        self.inp('hotels', i, 'sharing', x.sharing || '', 'num', ' placeholder="N/A"') + '</td><td>' + self.nf(self.room(x, 'Quad')) + '</td><td>' + self.nf(self.room(x, 'Triple')) + '</td><td>' + self.nf(self.room(x, 'Double')) + '</td>' + self.delBtn('hotels', i) + '</tr>';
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

        t_groups: function () {
            var self = this, p = this.plan, air = this.airlines.map(function (a) { return [a.id, self.esc(a.name) + (a.code ? ' (' + self.esc(a.code) + ')' : '')]; });
            var h = '<div class="card"><h4>FLIGHT GROUPS</h4><p class="note">Add a new group with its fares and the prices appear in Live. Dates are DD-MM-YYYY. Nights fill automatically from the dates (20 days = 12 + 8).</p><table><tr><th>AIRLINE</th><th>PNR</th><th>SECTOR</th><th>OUT-BOUND</th><th>IN-BOUND</th><th>TOTAL SEATS</th><th>OPEN SEATS</th><th>ADULT FARE</th><th>CHILD FARE</th><th>INFANT FARE</th><th>BAGGAGE</th><th>MAKKAH NIGHTS</th><th>MADINAH NIGHTS</th><th>STATUS</th><th></th></tr>';
            p.groups.forEach(function (g, i) {
                h += '<tr><td>' + self.sel('groups', i, 'airlineId', g.airlineId, air) + '</td><td>' + self.inp('groups', i, 'pnr', g.pnr) + '</td><td>' + self.inp('groups', i, 'sector', g.sector, 'text', ' placeholder="ISB-JED-ISB"') + '</td>' +
                    '<td>' + self.inp('groups', i, 'outDate', self.toDmy(g.outDate), 'date', ' placeholder="DD-MM-YYYY"') + '<span class="dt">' + self.pretty(g.outDate) + '</span></td>' +
                    '<td>' + self.inp('groups', i, 'inDate', self.toDmy(g.inDate), 'date', ' placeholder="DD-MM-YYYY"') + '<span class="dt">' + self.pretty(g.inDate) + '</span></td>' +
                    '<td>' + self.inp('groups', i, 'seats', g.seats || '', 'num') + '</td><td>' + self.inp('groups', i, 'openSeats', g.openSeats || 0, 'num') + '</td><td>' + self.inp('groups', i, 'fare', g.fare || '', 'num') + '</td><td>' + self.inp('groups', i, 'childFare', g.childFare || '', 'num') + '</td><td>' + self.inp('groups', i, 'infantFare', g.infantFare || '', 'num') + '</td>' +
                    '<td>' + self.inp('groups', i, 'baggage', g.baggage) + '</td><td>' + self.inp('groups', i, 'mkNights', g.mkNights || '', 'num') + '</td><td>' + self.inp('groups', i, 'mdNights', g.mdNights || '', 'num') + '</td>' +
                    '<td>' + self.sel('groups', i, 'status', g.status, [['Opened', 'OPEN'], ['Unopened', 'UNOPENED']]) + '</td><td><button class="del" data-a="groups" data-i="' + i + '" title="Remove">&times;</button></td></tr>';
            });
            return h + '</table><button class="add" data-a="groups">+ ADD FLIGHT GROUP</button> <button class="add seed">RELOAD FROM SHEET</button></div>';
        },


        hcell: function (x) {
            var m = hm(x.name), n = this.esc(x.name); if (!m) { return n; }
            var c = m.shuttle ? 'w' : (m.m <= 700 ? 'g' : (m.m <= 1500 ? 'a' : 'r')), mp = (m.maps || [['', m.dir]]).map(function (x) { return '<a class="ch k" target="_blank" rel="noopener" href="' + x[1] + '"><i class="fas fa-location-dot"></i> MAP' + (x[0] ? ' ' + x[0] : '') + '</a>'; }).join('');
            return '<div class="hm">' + (m.n ? '<span class="th" data-gal="' + this.esc(x.name) + '" title="View photos"><img src="' + m.dirName + '1.jpg"><i>' + m.n + ' PHOTOS</i></span>' : '<span class="th nop"><i>NO PHOTOS YET</i></span>') + '<div><b>' + n + '</b><div class="hmr"><span class="ch ' + c + '">' + (m.shuttle ? 'SHUTTLE' : m.m.toLocaleString('en-US') + ' M FROM HARAM') + '</span>' + (m.shuttle ? '' : '<span class="ch w">~' + m.walk + ' MIN WALK</span>') + mp + '</div><div class="hms">' + m.area + (m.note ? (m.area ? ' &middot; ' : '') + m.note : '') + '</div></div></div>';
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
            $o.on('click', '.hm-p', function () { show(i - 1); }).on('click', '.hm-nx', function () { show(i + 1); }).on('click', '.hm-tb img', function () { show(+$(this).data('k')); }).on('click', '.hm-x', function () { $o.remove(); }).on('click', function (ev) { if (ev.target === $o[0]) { $o.remove(); } });
        },

        t_prices: function () {
            var self = this, p = this.plan, hot = {}, h = '';
            p.hotels.forEach(function (x) { hot[x.id] = x; });
            if (!p.groups.length) { return '<div class="card"><p class="note">No flight groups yet. Add one under Flight Groups.</p></div>'; }
            p.groups.forEach(function (g) {
                var a = (self.airlines.filter(function (x) { return x.id === g.airlineId; })[0] || {}).name || '-';
                h += '<div class="card"><div class="gh"><b>' + self.esc(a) + ' ' + self.esc(g.pnr) + '</b><span>' + self.esc(g.sector) + '</span><span>' + self.pretty(g.outDate) + ' - ' + self.pretty(g.inDate) + '</span><span>' + (g.openSeats || 0) + ' OPEN / ' + g.seats + ' SEATS</span><span>FARE ' + self.nf(g.fare) + '</span><span>' + g.mkNights + ' + ' + g.mdNights + ' NIGHTS</span><span class="' + (g.status === 'Opened' ? 'op' : 'cl') + '">' + g.status.toUpperCase() + '</span></div>' +
                    '<table><tr><th>MAKKAH HOTEL</th><th>MADINAH HOTEL</th>' + TYPES.map(function (t) { return '<th>' + t[1] + '</th>'; }).join('') + '</tr>';
                p.combos.forEach(function (c) {
                    var mk = hot[c.mk], md = hot[c.md]; if (!c.active || !mk || !md) { return; }
                    h += '<tr><td class="l">' + self.hcell(mk) + '</td><td class="l">' + self.hcell(md) + '</td>' + TYPES.map(function (t) { return '<td class="p">' + self.nf(self.price(g, mk, md, t[0], +g.fare)) + '</td>'; }).join('') + '</tr>';
                });
                h += '</table></div>';
            });
            return h;
        }
    });
});
