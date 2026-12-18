define('custom:views/c-room/kurki3', ['view'], function (Dep) {

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    return Dep.extend({

        templateContent: '<div class="hk-kb"></div>',

        setup: function () {
            this.hotelId = '';
            this.date = '';
            this.city = '';
            this.data = null;
            this.pick = null;      // {booking, rooms: [ids]}
            this.q = '';
            this.filter = 'all';
            var self = this;
            this.hkLive = function () { if (self.pick || $('#hk-kb-pop').length || !self.data) { return; } self.load(); };
            this.hkStorage = function (ev) { if (ev.key === 'hkRoomChanged') { self.hkLive(); } };
            this.hkVis = function () { if (!document.hidden) { self.hkLive(); } };
            window.addEventListener('storage', this.hkStorage);
            document.addEventListener('visibilitychange', this.hkVis);
            try { this.hkBc = new BroadcastChannel('hk-room'); this.hkBc.onmessage = function () { self.hkLive(); }; } catch (e) {}
            this.hkTimer = setInterval(function () { self.hkLive(); }, 15000);
        },

        afterRender: function () { this.css(); this.load(); },

        onRemove: function () {
            $('#hk-kb-pop').remove();
            clearInterval(this.hkTimer);
            window.removeEventListener('storage', this.hkStorage);
            document.removeEventListener('visibilitychange', this.hkVis);
            try { this.hkBc.close(); } catch (e) {}
        },

        css: function () {
            if ($('#hk-kb-css').length) { return; }
            $('head').append('<style id="hk-kb-css">' +
                '.hk-kb{padding:4px 2px 40px;color:#1f2937}' +
                '.hk-kb .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:16px;padding:16px 24px;color:#fff;border-bottom:5px solid #d9b25f;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}' +
                '.hk-kb .hero h2{margin:0;font-size:23px;font-weight:800;color:#f3d98b}.hk-kb .hero p{margin:3px 0 0;color:#dbe6fb;font-size:12.5px}' +
                '.hk-kb .tiles{display:flex;gap:10px;flex-wrap:wrap}.hk-kb .tile{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:12px;padding:6px 16px;text-align:center;min-width:88px}.hk-kb .tile b{display:block;font-size:20px;color:#f3d98b}.hk-kb .tile span{font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;color:#dbe6fb}' +
                '.hk-kb .bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:14px 0}' +
                '.hk-kb .seg{display:inline-flex;border:1px solid #d9b25f;border-radius:10px;overflow:hidden}.hk-kb .seg button{border:0;background:#fff;padding:9px 16px;font-weight:700;color:#0b2a5b;cursor:pointer}.hk-kb .seg button.on{background:#0b2a5b;color:#f3d98b}' +
                '.hk-kb select,.hk-kb input.dt,.hk-kb input.sq{height:40px;border:1px solid #d9dfeb;border-radius:10px;padding:0 12px;background:#fff;font-size:14px;color:#0b2a5b}' +
                '.hk-kb select{min-width:260px;font-weight:700}.hk-kb input.sq{width:170px}' +
                '.hk-kb .nav{display:inline-flex;align-items:center;gap:6px}.hk-kb .nav button{height:40px;width:40px;border:1px solid #d9b25f;border-radius:10px;background:#fff;color:#0b2a5b;font-weight:800;cursor:pointer}.hk-kb .nav b{min-width:150px;text-align:center;color:#0b2a5b;font-size:14px}' +
                '.hk-kb .tdy{height:40px;border:0;border-radius:10px;padding:0 16px;font-weight:700;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;cursor:pointer}' +
                '.hk-kb .main{display:grid;grid-template-columns:300px 1fr;gap:16px;align-items:start}' +
                '.hk-kb .wait{background:#fff;border-radius:14px;border-left:5px solid #d9b25f;box-shadow:0 3px 14px rgba(11,42,91,.1);padding:12px;position:sticky;top:8px;max-height:calc(100vh - 120px);overflow:auto}' +
                '.hk-kb .wait h4{margin:0 0 4px;font-size:13px;letter-spacing:.07em;color:#0b2a5b;font-weight:800}.hk-kb .wait small{color:#64748b;display:block;margin-bottom:8px}' +
                '.hk-kb .wb{border:1px solid #e6dcc0;border-radius:10px;padding:9px 11px;margin-bottom:8px;cursor:pointer;background:#fffdf6}.hk-kb .wb:hover,.hk-kb .wb.on{border-color:#0b2a5b;background:#eef3ff}' +
                '.hk-kb .wb b{display:block;color:#0b2a5b;font-size:13px}.hk-kb .wb span{font-size:11.5px;color:#475569}' +
                '.hk-kb .legend{display:flex;gap:14px;font-size:12px;color:#475569;margin:0 0 10px;flex-wrap:wrap}.hk-kb .legend i{margin-right:5px}' +
                '.hk-kb .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:12px}' +
                '.hk-kb .rc{background:#fff;border-radius:14px;border:1px solid #e3e8f2;border-top:4px solid #1faa6b;padding:10px 12px;cursor:pointer;box-shadow:0 2px 10px rgba(11,42,91,.07);position:relative;min-height:128px}' +
                '.hk-kb .rc.part{border-top-color:#f5a132}.hk-kb .rc.full{border-top-color:#0b2a5b}.hk-kb .rc.blk{border-top-color:#e5484d;background:#fdf2f2}.hk-kb .rc.dirty{border-top-color:#9b5de5}' +
                '.hk-kb .rc:hover{box-shadow:0 5px 20px rgba(11,42,91,.2)}.hk-kb .rc.ok{outline:3px solid #1faa6b}.hk-kb .rc.sel{outline:3px solid #d9b25f;background:#fff9e8}.hk-kb .rc.no{opacity:.45}' +
                '.hk-kb .rc .hd{display:flex;justify-content:space-between;align-items:baseline}.hk-kb .rc .hd b{font-size:18px;color:#0b2a5b}.hk-kb .rc .hd small{color:#64748b;font-size:11px}' +
                '.hk-kb .rc .ty{font-size:11.5px;color:#475569;margin-bottom:6px}' +
                '.hk-kb .kd{font-size:10px;font-weight:800;letter-spacing:.05em;border-radius:10px;padding:1px 8px;margin-right:62px;color:#fff;background:#6b5b95}.hk-kb .kd.m{background:#1f6fb2}.hk-kb .kd.f{background:#b0407a}.hk-kb .kd.k{background:#1f9a63}.hk-kb .kd.x{background:#c0392b}' +
                '.hk-kb .beds{display:flex;gap:5px;flex-wrap:wrap;margin:4px 0 6px}.hk-kb .beds i{font-size:17px;color:#1faa6b}.hk-kb .beds i.u{color:#0b2a5b}.hk-kb .beds i.x{color:#e5484d}' +
                '.hk-kb .st{font-size:11.5px;line-height:1.3;color:#0b2a5b;font-weight:700;margin-top:3px;border-top:1px dashed #e3e8f2;padding-top:3px}.hk-kb .st span{display:block;color:#64748b;font-weight:500;font-size:11px}' +
                '.hk-kb .tag{position:absolute;top:8px;right:10px;font-size:10px;font-weight:800;border-radius:10px;padding:1px 8px;background:#eaf7f0;color:#1a7f45}.hk-kb .tag.r{background:#fdf1d3;color:#8a5a00}.hk-kb .tag.o{background:#fff3df;color:#b26a00}.hk-kb .tag.f{background:#e8eefb;color:#0b2a5b}.hk-kb .tag.b{background:#fdecec;color:#c0392b}.hk-kb .tag.d{background:#f1e8fb;color:#7b4fb3}' +
                '.hk-kb .pickbar{position:sticky;top:0;z-index:50;background:#fff9e8;border:2px solid #d9b25f;border-radius:12px;padding:10px 14px;margin-bottom:12px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}' +
                '.hk-kb .pickbar b{color:#0b2a5b}.hk-kb .btn2{border:0;border-radius:10px;padding:9px 18px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}.hk-kb .btn2.g{background:#fff;color:#0b2a5b;border:1px solid #d9b25f}.hk-kb .btn2[disabled]{opacity:.45;cursor:not-allowed}' +
                '.hk-kb .em{text-align:center;color:#64748b;padding:40px}' +
                '#hk-kb-pop{position:fixed;inset:0;z-index:20000;background:rgba(8,20,48,.6);display:flex;align-items:center;justify-content:center;padding:16px}' +
                '#hk-kb-pop .bx{background:#fff;border-radius:16px;border-left:6px solid #d9b25f;max-width:460px;width:100%;padding:20px 22px;box-shadow:0 25px 70px rgba(0,0,0,.45)}' +
                '#hk-kb-pop h3{margin:0 0 10px;color:#0b2a5b;font-size:18px;font-weight:800}#hk-kb-pop p{margin:4px 0;color:#334155;font-size:13.5px}#hk-kb-pop .ac{display:flex;gap:10px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}' +
                '#hk-kb-pop .btn2{border:0;border-radius:10px;padding:9px 18px;font-weight:800;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}#hk-kb-pop .btn2.g{background:#fff;color:#0b2a5b;border:1px solid #d9b25f}' +
                '#hk-kb-pop .er{background:#fdecec;border:1px solid #f3b4b4;color:#a12525;border-radius:10px;padding:9px 12px;font-size:13px;margin-top:10px}' +
                '@media(max-width:1000px){.hk-kb .main{grid-template-columns:1fr}.hk-kb .wait{position:static;max-height:none}}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },

        fd: function (d) { if (!d) { return ''; } var p = String(d).substr(0, 10).split('-'); return p[2] + ' ' + MONTHS[+p[1] - 1].substr(0, 3) + ' ' + p[0]; },

        shift: function (n) {
            var d = new Date(this.date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n);
            this.date = d.toISOString().substr(0, 10); this.load();
        },

        load: function () {
            var self = this;
            var p = {};
            if (this.hotelId) { p.hotelId = this.hotelId; }
            if (this.date) { p.date = this.date; }
            Espo.Ajax.getRequest('HotelKurki/KsaBoard', p).then(function (r) {
                self.data = r; self.hotelId = r.hotelId; self.date = r.date;
                if (!self.city) {
                    var h = r.hotels.filter(function (x) { return x.id === r.hotelId; })[0];
                    self.city = h ? h.city : 'Makkah';
                }
                self.draw();
            }).catch(function (x) { if (x) { x.errorIsHandled = true; } self.$el.find('.hk-kb').html('<div class="em">The board could not be loaded.</div>'); });
        },

        draw: function () {
            var self = this, d = this.data, esc = this.esc;
            var cities = []; d.hotels.forEach(function (h) { if (cities.indexOf(h.city) < 0) { cities.push(h.city); } });
            var hotels = d.hotels.filter(function (h) { return h.city === self.city; });
            var tb = 0, ub = 0, fr = 0;
            d.rooms.forEach(function (r) { if (!r.blocked) { tb += r.beds; ub += r.used; } if (!r.blocked && !r.dirty && r.used === 0) { fr++; } });

            var h = '<div class="hero"><div><h2>KSA Kurki Board</h2><p>Rooms and beds of the hotel on the chosen date. Click a waiting booking, then a room, to give the guests their room.</p></div>' +
                '<div class="tiles"><div class="tile"><b>' + d.rooms.length + '</b><span>Rooms</span></div><div class="tile"><b>' + fr + '</b><span>Empty rooms</span></div>' +
                '<div class="tile"><b>' + ub + '/' + tb + '</b><span>Beds used</span></div><div class="tile"><b>' + d.waiting.length + '</b><span>Waiting</span></div></div></div>';

            h += '<div class="bar"><div class="seg">' + cities.map(function (c) { return '<button data-city="' + c + '" class="' + (c === self.city ? 'on' : '') + '">' + c + '</button>'; }).join('') + '</div>' +
                '<select data-hotel>' + hotels.map(function (x) { return '<option value="' + x.id + '"' + (x.id === d.hotelId ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join('') + '</select>' +
                '<div class="nav"><button data-day="-1">&lsaquo;</button><b>' + this.fd(d.date) + '</b><button data-day="1">&rsaquo;</button></div>' +
                '<input class="dt" type="date" value="' + d.date + '"><button class="tdy" data-today>Today</button>' +
                '<div class="seg">' + [['all', 'All'], ['free', 'Free beds'], ['full', 'Full']].map(function (f) { return '<button data-f="' + f[0] + '" class="' + (self.filter === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>' +
                '<input class="sq" placeholder="Room / guest / voucher" value="' + esc(this.q) + '"></div>';

            h += '<div class="main"><div class="wait"><h4>WAITING FOR A ROOM (' + d.waiting.length + ')</h4><small>Approved vouchers of this hotel with no room yet.</small>' +
                (d.waiting.length ? d.waiting.map(function (b) {
                    return '<div class="wb' + (self.pick && self.pick.booking.id === b.id ? ' on' : '') + '" data-wait="' + b.id + '"><b>' + esc(b.voucher || b.number) + ' &middot; ' + esc(b.name) + '</b><span>' + b.pax + ' guests &middot; ' + esc(b.sharing) + '<br>' + self.fd(b.in) + ' &rarr; ' + self.fd(b.out) + (b.lost ? '<br><em style="color:#c0392b;font-style:normal;font-weight:700">Old room ' + esc(b.rooms) + ' no longer exists. Choose a new room.</em>' : '') + '</span></div>';
                }).join('') : '<div class="em" style="padding:18px">Nobody is waiting.</div>') + '</div><div>';

            if (this.pick) {
                var need = this.pick.booking.pax, have = this.pickBeds();
                h += '<div class="pickbar"><div><b>' + (this.pick.sw ? 'Switching to ' + esc(this.pick.sw.hotelName) + ': ' : (this.pick.booking.rooms ? 'Moving ' : 'Allocating ')) + esc(this.pick.booking.voucher || this.pick.booking.number) + ' &middot; ' + esc(this.pick.booking.name) + '</b><br>' +
                    this.pick.booking.pax + ' guests &middot; ' + esc(this.pick.booking.sharing) + ' &middot; ' + this.fd(this.pick.booking.in) + ' &rarr; ' + this.fd(this.pick.booking.out) + '<br>' +
                    'Rooms chosen: <b>' + (this.pick.rooms.length ? this.pickNumbers() : 'none yet') + '</b> &middot; beds ' + have + (this.isBedShare(this.pick.booking) ? '' : ' of ' + need) + '</div>' +
                    '<div><button class="btn2 g" data-cancel>Cancel</button> <button class="btn2" data-ok ' + (this.pick.rooms.length ? '' : 'disabled') + '>Confirm</button></div></div>';
            }

            h += '<div class="legend"><span><i class="fas fa-bed" style="color:#1faa6b"></i>Free bed</span><span><i class="fas fa-bed" style="color:#0b2a5b"></i>Bed in use</span><span><i class="fas fa-ban" style="color:#e5484d"></i>Blocked</span><span style="color:#9b5de5"><i class="fas fa-broom"></i>Needs cleaning</span></div><div class="grid">';

            var q = this.q.toLowerCase(), shown = 0;
            d.rooms.forEach(function (r) {
                var text = (r.number + ' ' + r.stays.map(function (s) { return s.name + ' ' + s.voucher + ' ' + s.number; }).join(' ')).toLowerCase();
                if (q && text.indexOf(q) < 0) { return; }
                var free = r.beds - r.used;
                if (self.filter === 'free' && (free < 1 || r.blocked)) { return; }
                if (self.filter === 'full' && free > 0) { return; }
                shown++;
                var cls = r.blocked ? 'blk' : (r.dirty ? 'dirty' : (r.used === 0 ? '' : (free > 0 ? 'part' : 'full')));
                var tag = r.blocked ? '<span class="tag b">BLOCKED</span>' : (r.dirty ? '<span class="tag d">CLEANING</span>' : (r.used === 0 ? (r.upcoming ? '<span class="tag r">RESERVED</span>' : '<span class="tag">FREE</span>') : (free > 0 ? '<span class="tag o">' + free + ' FREE</span>' : '<span class="tag f">FULL</span>')));
                var beds = ''; for (var i = 0; i < r.beds; i++) { beds += '<i class="fas ' + (r.blocked ? 'fa-ban x' : 'fa-bed' + (i < r.used ? ' u' : '')) + '"></i>'; }
                var pc = '';
                if (self.pick) {
                    var on = self.pick.rooms.indexOf(r.id) > -1;
                    pc = on ? ' sel' : (r.blocked || r.dirty ? ' no' : (self.fits(r) ? ' ok' : ' no'));
                }
                h += '<div class="rc ' + cls + pc + '" data-room="' + r.id + '">' + tag + '<div class="hd"><b>' + esc(r.number) + '</b>' + self.kindBadge(r) + '</div><div class="ty">' + esc(r.type) + ' &middot; Floor ' + esc(r.floor || '-') + (r.sharing && r.sharing !== 'No Sharing' ? ' &middot; ' + esc(r.sharing) : '') + '</div><div class="beds">' + beds + '</div>' +
                    r.stays.map(function (s) { return '<div class="st">' + esc(s.voucher || s.number) + ' &middot; ' + esc(s.name) + '<span>' + s.pax + ' guests &middot; ' + self.fd(s.in) + ' &rarr; ' + self.fd(s.out) + '</span></div>'; }).join('') +
                    (r.upcoming ? '<div class="st"><span>' + r.upcoming + ' later booking' + (r.upcoming > 1 ? 's' : '') + '</span></div>' : '') + '</div>';
            });
            if (!shown) { h += '<div class="em" style="grid-column:1/-1">No rooms match.</div>'; }
            h += '</div></div></div>';

            this.$el.find('.hk-kb').html(h);
            this.bind();
        },

        /** what the guests inside decide for the room: male / female / family / whole room / mixed */
        kindBadge: function (r) {
            if (!r.stays.length || r.blocked) { return ''; }
            var k = {}; r.stays.forEach(function (s) { k[s.sharing] = 1; });
            var keys = Object.keys(k), t = keys.length > 1 ? ['MIXED', 'x'] : ({'Male Sharing': ['MALE', 'm'], 'Female Sharing': ['FEMALE', 'f'], 'Family Sharing': ['FAMILY', 'k'], 'Gender Sharing': ['GENDER', ''], 'No Sharing': ['WHOLE ROOM', '']}[keys[0]] || ['', '']);
            return t[0] ? '<span class="kd ' + t[1] + '">' + t[0] + '</span>' : '';
        },

        /** why a room cannot take the chosen booking */
        whyNot: function (r) {
            var b = this.pick.booking, others = r.stays.filter(function (s) { return s.id !== b.id; });
            if (r.blocked) { return 'Room ' + r.number + ' is blocked (' + r.status + ').'; }
            if (r.dirty) { return 'Room ' + r.number + ' is waiting for cleaning.'; }
            if (!others.length) { return ''; }
            var o = others[0];
            if (!this.isBedShare(b)) { return 'Room ' + r.number + ' is already used by ' + (o.voucher || o.number) + ' (' + o.sharing + '). This booking (' + b.sharing + ') needs a whole empty room.'; }
            if (!others.every(function (s) { return s.sharing === b.sharing; })) { return 'Room ' + r.number + ' is ' + o.sharing + '. This booking is ' + b.sharing + ', so they cannot share.'; }
            return 'Room ' + r.number + ' has only ' + (r.beds - r.used) + ' free bed(s). This booking needs ' + b.pax + '.';
        },

        isBedShare: function (b) { return b.sharing === 'Male Sharing' || b.sharing === 'Female Sharing'; },

        roomById: function (id) { return this.data.rooms.filter(function (r) { return r.id === id; })[0]; },

        pickBeds: function () { var s = this, n = 0; this.pick.rooms.forEach(function (id) { var r = s.roomById(id); if (r) { n += this.isBedShare(this.pick.booking) ? r.beds - r.used : r.beds; } }, this); return n; },

        pickNumbers: function () { var s = this; return this.pick.rooms.map(function (id) { var r = s.roomById(id); return r ? r.number : '?'; }).join(', '); },

        /** a room can take the chosen booking: empty, or (bed sharing) already holding a group of the same kind with beds left */
        fits: function (r) {
            var b = this.pick.booking, own = r.stays.filter(function (s) { return s.id === b.id; }).length > 0;
            var others = r.stays.filter(function (s) { return s.id !== b.id; });
            if (!others.length) { return true; }
            if (!this.isBedShare(b)) { return false; }
            return others.every(function (s) { return s.sharing === b.sharing; }) && (r.beds - r.used + (own ? 0 : 0)) >= b.pax;
        },

        bind: function () {
            var self = this, $e = this.$el;
            $e.find('[data-city]').on('click', function () { self.city = $(this).data('city'); var h = self.data.hotels.filter(function (x) { return x.city === self.city; })[0]; self.hotelId = h ? h.id : ''; self.pick = null; self.load(); });
            $e.find('[data-hotel]').on('change', function () { self.hotelId = this.value; self.pick = null; self.load(); });
            $e.find('[data-day]').on('click', function () { self.shift(+$(this).data('day')); });
            $e.find('input.dt').on('change', function () { if (this.value) { self.date = this.value; self.load(); } });
            $e.find('[data-today]').on('click', function () { self.date = ''; self.load(); });
            $e.find('[data-f]').on('click', function () { self.filter = $(this).data('f'); self.draw(); });
            $e.find('input.sq').on('input', function () { self.q = this.value; var pos = this.selectionStart; self.draw(); var i = self.$el.find('input.sq')[0]; i.focus(); i.setSelectionRange(pos, pos); });
            $e.find('[data-wait]').on('click', function () {
                var id = $(this).data('wait'), b = self.data.waiting.filter(function (x) { return x.id === id; })[0];
                self.pick = self.pick && self.pick.booking.id === id ? null : {booking: b, rooms: []}; self.draw();
            });
            $e.find('[data-cancel]').on('click', function () { self.pick = null; self.draw(); });
            $e.find('[data-ok]').on('click', function () { self.save(); });
            $e.find('[data-room]').on('click', function () { self.roomClick($(this).data('room')); });
        },

        roomClick: function (id) {
            var r = this.roomById(id);
            if (this.pick) {
                var i = this.pick.rooms.indexOf(id);
                if (i > -1) { this.pick.rooms.splice(i, 1); }
                else if (!r.blocked && !r.dirty && this.fits(r)) { this.pick.rooms.push(id); }
                else { this.pop('<h3>This room cannot be used</h3><div class="er">' + this.esc(this.whyNot(r)) + '</div><div class="ac"><button class="btn2" data-x>OK</button></div>'); return; }
                this.draw(); return;
            }
            this.roomPopup(r);
        },

        pop: function (html) {
            $('#hk-kb-pop').remove();
            $('body').append('<div id="hk-kb-pop"><div class="bx">' + html + '</div></div>');
            $('#hk-kb-pop').on('click', function (e) { if (e.target.id === 'hk-kb-pop') { $('#hk-kb-pop').remove(); } });
            $('#hk-kb-pop [data-x]').on('click', function () { $('#hk-kb-pop').remove(); });
        },

        roomPopup: function (r) {
            var self = this, e = this.esc, h = '<h3>Room ' + e(r.number) + ' &middot; ' + e(r.type) + '</h3><p>Floor ' + e(r.floor || '-') + ' &middot; ' + r.beds + ' beds &middot; ' + (r.beds - r.used) + ' free on ' + this.fd(this.data.date) + '</p>';
            r.stays.forEach(function (s) {
                h += '<p style="border-top:1px dashed #e3e8f2;padding-top:8px"><b>' + e(s.voucher || s.number) + ' &middot; ' + e(s.name) + '</b><br>' + s.pax + ' guests &middot; ' + e(s.sharing) + ' &middot; ' + e(s.status) + '<br>' + self.fd(s.in) + ' &rarr; ' + self.fd(s.out) + (s.conf ? ' &middot; Conf ' + e(s.conf) : '') + '<br>All rooms of this stay: ' + e(s.rooms || r.number) + '</p>' +
                    '<div class="ac" style="margin-top:6px"><button class="btn2 g" data-open="' + s.id + '">Open booking</button><button class="btn2 g" data-switch="' + s.id + '">Switch hotel</button><button class="btn2" data-move="' + s.id + '">Move / change rooms</button></div>';
            });
            if (!r.stays.length) { h += '<p>This room is ' + (r.blocked ? 'blocked.' : r.dirty ? 'waiting for cleaning.' : 'empty. Choose a waiting booking on the left, then click this room.') + '</p>'; }
            h += '<div class="ac"><button class="btn2 g" data-x>Close</button></div>';
            this.pop(h);
            $('#hk-kb-pop [data-open]').on('click', function () { $('#hk-kb-pop').remove(); window.open('#CBooking/view/' + $(this).data('open'), '_blank'); });
            $('#hk-kb-pop [data-switch]').on('click', function () {
                var id = $(this).data('switch'), s = r.stays.filter(function (x) { return x.id === id; })[0];
                self.switchDialog(s);
            });
            $('#hk-kb-pop [data-move]').on('click', function () {
                var id = $(this).data('move'), s = r.stays.filter(function (x) { return x.id === id; })[0];
                $('#hk-kb-pop').remove(); self.pick = {booking: s, rooms: []}; self.draw();
            });
        },

        switchDialog: function (s) {
            var self = this, e = this.esc, cur = this.data.hotelId;
            var opts = this.data.hotels.filter(function (h) { return h.city === self.city && h.id !== cur; });
            var h = '<h3>Switch hotel &middot; ' + e(s.voucher || s.number) + '</h3><p>' + e(s.name) + ' &middot; ' + s.pax + ' guests &middot; ' + this.fd(s.in) + ' &rarr; ' + this.fd(s.out) + '</p>' +
                '<p>The voucher keeps its price. Guests stay in the same city (' + e(this.city) + ').</p>' +
                '<p><b>New hotel</b><br><select id="sw-h" style="width:100%;height:40px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px">' + opts.map(function (x) { return '<option value="' + x.id + '">' + e(x.name) + '</option>'; }).join('') + '</select></p>' +
                '<p><b>Why</b><br><select id="sw-r" style="width:100%;height:40px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px"><option value="full">No space (hotel full)</option><option value="upgrade">Upgrade</option><option value="request">Guest request</option><option value="other">Other</option></select></p>' +
                '<p><b>Note (optional)</b><br><input id="sw-n" style="width:100%;height:40px;border:1px solid #d9dfeb;border-radius:10px;padding:0 10px"></p>' +
                '<div class="ac"><button class="btn2 g" data-x>Cancel</button><button class="btn2" id="sw-ok">Choose rooms</button></div>';
            this.pop(h);
            $('#sw-ok').on('click', function () {
                var hid = $('#sw-h').val(); if (!hid) { return; }
                var sw = {hotelId: hid, hotelName: $('#sw-h option:selected').text(), reason: $('#sw-r').val(), note: $('#sw-n').val()};
                $('#hk-kb-pop').remove();
                self.pick = {booking: s, rooms: [], sw: sw}; self.hotelId = hid; self.load();
            });
        },

        save: function () {
            var self = this, p = this.pick, b = p.booking;
            if (p.sw) {
                Espo.Ajax.postRequest('HotelKurki/KsaBoard/switchHotel', {bookingId: b.id, hotelId: p.sw.hotelId, roomIds: p.rooms, reason: p.sw.reason, note: p.sw.note}).then(function (r) {
                    self.pick = null;
                    self.pop('<h3>Hotel changed</h3><p>' + self.esc(r.voucher) + ' is now at <b>' + self.esc(r.hotel) + '</b>, room(s) <b>' + self.esc(r.rooms) + '</b>.</p><p>New confirmation: <b>' + self.esc(r.confirmation) + '</b>.</p><p>' + self.esc(r.cost) + '</p><p>The voucher shows the change and the Pakistan team has been told.</p><div class="ac"><button class="btn2" data-x>OK</button></div>');
                    $('#hk-kb-pop [data-x]').on('click', function () { $('#hk-kb-pop').remove(); });
                    self.load();
                }).catch(function (x) {
                    var msg = (x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'The hotel could not be changed.';
                    if (x) { x.errorIsHandled = true; }
                    self.pop('<h3>Not possible</h3><div class="er">' + self.esc(msg) + '</div><div class="ac"><button class="btn2" data-x>OK</button></div>');
                });
                return;
            }
            var go = function (force) {
                Espo.Ajax.postRequest('HotelKurki/KsaBoard/allocate', {bookingId: b.id, roomIds: p.rooms, force: !!force}).then(function (r) {
                    self.pick = null;
                    self.pop('<h3>Done</h3><p>' + self.esc(b.voucher || b.number) + ' now has room(s) <b>' + self.esc(r.rooms) + '</b>.</p><p>' + self.esc(r.voucher) + (r.confirmation ? ' Confirmation: <b>' + self.esc(r.confirmation) + '</b>.' : '') + '</p><div class="ac"><button class="btn2" data-x>OK</button></div>');
                    $('#hk-kb-pop [data-x]').on('click', function () { $('#hk-kb-pop').remove(); self.load(); });
                    self.load();
                }).catch(function (x) {
                    var msg = (x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'The rooms could not be given.';
                    if (x) { x.errorIsHandled = true; }
                    self.pop('<h3>Not possible</h3><div class="er">' + self.esc(msg) + '</div><div class="ac"><button class="btn2" data-x>OK</button></div>');
                });
            };
            go(false);
        }
    });
});
