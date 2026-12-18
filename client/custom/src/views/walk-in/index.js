define('custom:views/walk-in/index', ['view', 'custom:hk-pax3'], function (Dep, PAX) {
    var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function fd(s) { var q = String(s || '').split('-'); return q.length === 3 ? q[2] + '-' + MN[+q[1] - 1] + '-' + q[0] : ''; }
    function esc(x) { return String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function money(n) { return (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}); }

    /* ---------------- passport MRZ (two lines of 44 characters) ---------------- */
    var W = [7, 3, 1];
    function val(c) { if (c === '<') return 0; if (c >= '0' && c <= '9') return +c; return c.charCodeAt(0) - 55; }
    function chk(s) { var t = 0; for (var i = 0; i < s.length; i++) t += val(s[i]) * W[i % 3]; return t % 10; }
    function num(s) { return s.replace(/O/g, '0').replace(/[IL]/g, '1').replace(/B/g, '8').replace(/S/g, '5').replace(/Z/g, '2').replace(/G/g, '6'); }
    function yymmdd(s, future) {
        var yy = +s.slice(0, 2), cur = new Date().getFullYear() % 100, y = future ? 2000 + yy : (yy > cur ? 1900 + yy : 2000 + yy);
        return y + '-' + s.slice(2, 4) + '-' + s.slice(4, 6);
    }
    function parseMrz(text) {
        var L = String(text || '').toUpperCase().split(/\n/).map(function (x) { return x.replace(/[^A-Z0-9<]/g, ''); }).filter(function (x) { return x.length >= 30 && x.indexOf('<') > -1; });
        if (L.length < 2) return null;
        var a = L[L.length - 2], b = L[L.length - 1];
        a = a.replace(/[LKCS<]{4,}$/, function (m) { return new Array(m.length + 1).join('<'); }); /* filler '<' is often misread as L, K, C or S */
        while (a.length < 44) a += '<'; while (b.length < 44) b += '<';
        a = a.slice(0, 44); b = b.slice(0, 44);
        var no = b.slice(0, 9), dob = num(b.slice(13, 19)), exp = num(b.slice(21, 27));
        var ok = chk(no) === +num(b[9]) && chk(dob) === +num(b[19]) && chk(exp) === +num(b[27]);
        var nm = a.slice(5).split('<<'), sur = (nm[0] || '').replace(/</g, ' ').trim(), giv = (nm.slice(1).join(' ') || '').replace(/</g, ' ').trim();
        if (!/^\d{6}$/.test(dob)) return null;
        return {name: (giv + ' ' + sur).trim(), passport: no.replace(/</g, ''), nationality: b.slice(10, 13).replace(/</g, ''), dob: yymmdd(dob, false), expiry: /^\d{6}$/.test(exp) ? yymmdd(exp, true) : '', gender: b[20] === 'M' ? 'M' : b[20] === 'F' ? 'F' : '', ok: ok};
    }
    var LIB = new URL('client/custom/lib/tesseract/', document.baseURI).href, WORKER = null;
    function loadOcr() {
        return new Promise(function (res, rej) {
            if (window.Tesseract) return res(window.Tesseract);
            var s = document.createElement('script'), amd = window.define; /* the CRM's module loader would swallow the library: hide it while loading */
            window.define = undefined;
            s.src = LIB + 'tesseract.min.js';
            s.onload = function () { window.define = amd; res(window.Tesseract); };
            s.onerror = function () { window.define = amd; rej(new Error('The scanner engine could not be loaded. Type the details instead.')); };
            document.head.appendChild(s);
        });
    }
    function worker() {
        if (WORKER) return WORKER;
        WORKER = loadOcr().then(function (T) {
            return T.createWorker('eng', 1, {workerPath: LIB + 'worker.min.js', corePath: LIB, langPath: LIB, gzip: true, workerBlobURL: false});
        }).then(function (w) {
            return w.setParameters({tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<', tessedit_pageseg_mode: '6'}).then(function () { return w; });
        }).catch(function (e) { WORKER = null; throw e; });
        return WORKER;
    }
    function readImage(canvas, step) {
        /* the two code lines are at the bottom of the photo page: try the lower part first, then a tighter strip, then the whole picture */
        function crop(from, bw) {
            var h = canvas.height, y = Math.floor(h * from), c = document.createElement('canvas'), k = Math.min(2.5, 2400 / canvas.width);
            c.width = Math.floor(canvas.width * k); c.height = Math.floor((h - y) * k);
            var g = c.getContext('2d'); g.filter = bw ? 'grayscale(1) contrast(2.2) brightness(1.1)' : 'grayscale(1) contrast(1.4)'; g.drawImage(canvas, 0, y, canvas.width, h - y, 0, 0, c.width, c.height);
            return c;
        }
        var tries = [[0.55, false], [0.7, true], [0.4, true], [0, false]], i = 0;
        step('Reading the passport (first time takes a few seconds)...');
        function next() {
            if (i >= tries.length) return Promise.resolve(null);
            var t = tries[i++];
            return worker().then(function (w) { return w.recognize(crop(t[0], t[1])); }).then(function (r) { return parseMrz(r.data.text) || next(); });
        }
        return next();
    }

    var CSS = '<style>' +
        '.wi{--bg:#0f1b2d;--card:#16263d;--line:#2a3d5a;--tx:#e8eef7;--mut:#9fb0c8;--gold:#d9b25f;--ok:#3fbf7f;--bad:#e5584f;--warn:#e8a93a;color:var(--tx);padding:6px 4px 60px;max-width:1180px;margin:0 auto;font-size:14px}' +
        '.wi *{box-sizing:border-box}.wi>h1{font-size:22px;margin:4px 0 2px;color:#10203a}.wi>.sub{color:#51627c;margin:0 0 14px}.wi .sub{color:var(--mut);margin:0 0 14px}' +
        '.wi .card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px;margin:0 0 14px}' +
        '.wi h2{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--gold);margin:0 0 10px}' +
        '.wi .slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}' +
        '.wi .slot{border:1px solid var(--line);border-radius:10px;padding:10px 12px;cursor:pointer;background:#10203a;text-align:left;color:var(--tx)}' +
        '.wi .slot.on{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold) inset}.wi .slot.off{opacity:.45;cursor:not-allowed}' +
        '.wi .slot b{display:block;font-size:13px}.wi .slot small{color:var(--mut)}.wi .city{font-size:11px;color:var(--gold);text-transform:uppercase;letter-spacing:.06em}' +
        '.wi .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}' +
        '.wi label{display:block;font-size:11px;color:var(--mut);text-transform:uppercase;letter-spacing:.05em;margin:0 0 3px}' +
        '.wi input,.wi select{width:100%;height:36px;padding:0 10px;background:#0c1829;color:var(--tx);border:1px solid var(--line);border-radius:8px;font-size:14px}' +
        '.wi input.up{text-transform:uppercase}.wi .fd{font-size:11px;color:var(--gold);margin-top:2px;min-height:14px}' +
        '.wi button.b{height:36px;padding:0 16px;border-radius:8px;border:1px solid var(--line);background:#1d3555;color:var(--tx);cursor:pointer;font-weight:600}' +
        '.wi button.b.p{background:var(--gold);color:#1b1405;border-color:var(--gold)}.wi button.b:disabled{opacity:.5;cursor:wait}' +
        '.wi table{width:100%;border-collapse:collapse}.wi th{font-size:11px;text-align:left;color:var(--mut);text-transform:uppercase;padding:6px 6px;border-bottom:1px solid var(--line)}' +
        '.wi td{padding:5px 4px;border-bottom:1px solid #1d3050;vertical-align:middle}.wi td input,.wi td select{height:32px}' +
        '.wi .msg{padding:9px 12px;border-radius:8px;margin:8px 0;font-size:13px}.wi .msg.bad{background:#3a1b1d;border:1px solid var(--bad)}.wi .msg.warn{background:#3a2d12;border:1px solid var(--warn)}.wi .msg.ok{background:#12301f;border:1px solid var(--ok)}' +
        '.wi .pill{display:inline-flex;align-items:center;justify-content:center;height:24px;padding:0 12px;border-radius:12px;font-size:11px;font-weight:700;text-transform:uppercase;min-width:96px;white-space:nowrap;padding:0 14px}' +
        '.wi .pill.ok{background:#12301f;color:var(--ok)}.wi .pill.warn{background:#3a2d12;color:var(--warn)}.wi .pill.bad{background:#3a1b1d;color:var(--bad)}.wi .pill.n{background:#1d3050;color:var(--mut)}' +
        '.wi .row{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}.wi .sp{flex:1}.wi .tot{font-size:20px;font-weight:800;color:var(--gold)}' +
        '.wi .cam{position:fixed;inset:0;background:rgba(5,10,20,.88);z-index:2000;display:flex;align-items:center;justify-content:center}.wi .cam div{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;max-width:96vw;text-align:center}.wi .cam video{width:min(640px,90vw);border-radius:8px;background:#000}' +
        '</style>';

    return Dep.extend({
        templateContent: '<div class="wi"></div>',

        setup: function () {
            var self = this;
            this.S = {slot: '', hotel: null, alt: false, from: '', guests: [{}], mode: 'rate', rate: null, free: null, rooms: [], similar: null, result: null, busy: false, msg: '', tried: {}};
            this.F = {checkIn: iso(new Date()), checkOut: iso(new Date(Date.now() + 86400000)), meal: 'RO', roomType: 'Double', rooms: 1, phone: '', visaNo: '', entryDate: '', price: '', discount: '', cash: '', card: '', remarks: ''};
            this.wait(Espo.Ajax.getRequest('WalkIn/Slots').then(function (d) { self.D = d; var m = d.slots.filter(function (s) { return s.mine; }); if (m.length === 1) self.S.slot = m[0].id; }));
        },

        slot: function () { var s = this.S.slot; return this.D.slots.filter(function (x) { return x.id === s; })[0]; },

        afterRender: function () { this.draw(); },

        draw: function () {
            var self = this, S = this.S, F = this.F, D = this.D, h = CSS;
            h += '<h1>Walk-in Booking</h1><p class="sub">Hotel direct check-in for walk-in customers. Pick your hotel, scan the passports, set the price, collect the payment in SAR and print the HV voucher.</p>';

            h += '<div class="card"><h2>1. Hotel</h2><div class="slots">';
            D.slots.forEach(function (s) {
                var names = s.hotels.map(function (x) { return esc(x.label); }).join(' <span style="color:var(--gold)">/</span> ');
                if (s.any) names += ' <span style="color:var(--gold)">/</span> SIMILAR';
                h += '<button type="button" class="slot' + (S.slot === s.id ? ' on' : '') + (s.mine ? '' : ' off') + '" data-slot="' + s.id + '"' + (s.mine ? '' : ' disabled') + '><span class="city">' + s.city + '</span><b>' + names + '</b>' + (s.hotels.some(function (x) { return !x.id; }) ? '<small style="color:var(--warn)">A HOTEL OF THIS SLOT IS NOT IN THE HOTELS LIST</small>' : '') + '</button>';
            });
            h += '</div>' + (D.slots.some(function (s) { return s.mine; }) ? '' : '<div class="msg warn">THIS LOGIN IS NOT TIED TO A HOTEL YET. ASK THE ADMIN TO ASSIGN IT.</div>') + '</div>';

            if (D.admin) {
                h += '<div class="card"><h2>Logins and hotels (admin)</h2><table><tr><th>Login</th><th>Hotel slot</th></tr>';
                D.users.forEach(function (u) {
                    h += '<tr><td>' + esc(u.name) + '</td><td><select data-assign="' + u.id + '"><option value="">NOT ASSIGNED</option>' + D.slots.map(function (s) { return '<option value="' + s.id + '"' + (u.slot === s.id ? ' selected' : '') + '>' + esc(s.city + ' - ' + s.hotels.map(function (x) { return x.label; }).join(' / ')) + '</option>'; }).join('') + '</select></td></tr>';
                });
                h += '</table><h2 style="margin-top:14px">Hotels of each slot (admin)</h2><table><tr><th>Slot</th><th>Main hotel</th><th>Alternate (if main is full)</th></tr>';
                var opt = function (sel) { return '<option value="">-</option>' + D.allHotels.map(function (x) { return '<option value="' + x.id + '"' + (sel === x.id ? ' selected' : '') + '>' + esc(x.name) + '</option>'; }).join(''); };
                D.slots.forEach(function (s) {
                    h += '<tr><td>' + esc(s.city) + ' - ' + esc(s.wanted) + '</td><td><select data-hs="' + s.id + '.0">' + opt((s.hotels[0] || {}).id) + '</select></td><td><select data-hs="' + s.id + '.1">' + opt((s.hotels[1] || {}).id) + '</select></td></tr>';
                });
                h += '</table></div>';
            }

            var sl = this.slot();

            if (sl && !S.result) {
                var hotels = sl.hotels.filter(function (x) { return x.id; });
                h += '<div class="card"><h2>2. Stay</h2><div class="g">';
                h += '<div><label>Hotel</label><select data-k="hotel">' + hotels.map(function (x, i) { return '<option value="' + x.id + '"' + (S.hotel && S.hotel.id === x.id ? ' selected' : '') + '>' + esc(x.name || x.label) + (i ? ' (ALTERNATE)' : '') + '</option>'; }).join('') + (S.similar ? S.similar.map(function (x) { return '<option value="' + x.id + '"' + (S.hotel && S.hotel.id === x.id ? ' selected' : '') + '>' + esc(x.name) + ' (SIMILAR)</option>'; }).join('') : '') + '</select></div>';
                h += this.inp('Check-in', 'checkIn', 'date') + this.inp('Check-out', 'checkOut', 'date');
                h += '<div><label>Room type</label><select data-f="roomType">' + ['Sharing', 'Double', 'Triple', 'Quad', 'Quint'].map(function (t) { return '<option' + (F.roomType === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>';
                h += '<div><label>Meal</label><select data-f="meal">' + ['RO', 'BB', 'HB', 'FB'].map(function (t) { return '<option' + (F.meal === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>';
                h += this.inp('Rooms', 'rooms', 'number');
                h += '</div><div class="fd">' + (F.checkIn ? 'CHECK-IN ' + fd(F.checkIn) : '') + (F.checkOut ? ' &nbsp;|&nbsp; CHECK-OUT ' + fd(F.checkOut) : '') + '</div>';
                if (S.free === false) {
                    h += '<div class="msg bad">NO FREE ROOM IN THIS HOTEL FOR THESE DATES AND GUESTS (HOTEL FULL).' + (this.nextHotel() ? ' <button type="button" class="b p" data-move="1">MOVE TO ' + esc(this.nextHotel().name || this.nextHotel().label) + '</button>' : '') + (sl.any ? ' <button type="button" class="b" data-similar="1">CHOOSE A SIMILAR HOTEL</button>' : '') + '</div>';
                } else if (S.free === true) {
                    h += '<div class="msg ok">ROOMS FREE: ' + esc(S.rooms.join(', ')) + (S.alt ? ' (ALTERNATE HOTEL - REASON: NO SPACE, HOTEL FULL)' : '') + '</div>';
                }
                h += '</div>';

                h += '<div class="card"><h2>3. Guests</h2><div class="row" style="margin-bottom:8px"><button type="button" class="b" data-scan="cam">SCAN WITH CAMERA</button><button type="button" class="b" data-scan="file">UPLOAD PASSPORT PHOTO</button><input type="file" accept="image/*" capture="environment" style="display:none" data-file="1"><span class="sub" style="margin:0">Scan the bottom two lines of the passport. Details are filled in; check them before saving.</span></div>';
                S.guests.forEach(function (g, i) {
                    var fld = function (lab, k, type, up) { return '<div><label>' + lab + '</label><input ' + (up ? 'class="up" ' : '') + 'type="' + type + '" data-g="' + i + '.' + k + '" value="' + esc(g[k]) + '"></div>'; };
                    h += '<div style="border:1px solid var(--line);border-radius:10px;padding:10px;margin-bottom:8px"><div class="row" style="margin-bottom:6px"><b style="color:var(--gold)">GUEST ' + (i + 1) + '</b><div class="sp"></div>' + (S.guests.length > 1 ? '<button type="button" class="b" data-del="' + i + '">REMOVE</button>' : '') + '</div><div class="g">' + fld('Name', 'name', 'text', 1) + fld('Passport no', 'passport', 'text', 1) + fld('Nationality', 'nationality', 'text', 1) + fld('Date of birth', 'dob', 'date') + '<div><label>Gender</label><select data-g="' + i + '.gender"><option value=""></option><option' + (g.gender === 'M' ? ' selected' : '') + ' value="M">M</option><option' + (g.gender === 'F' ? ' selected' : '') + ' value="F">F</option></select></div>' + fld('Passport expiry', 'expiry', 'date') + '</div>' + (g.dob ? '<div class="fd">BORN ' + fd(g.dob) + (g.expiry ? ' | PASSPORT EXPIRES ' + fd(g.expiry) : '') + '</div>' : '') + '</div>';
                });
                h += '<div class="row" style="margin-top:8px"><button type="button" class="b" data-add="1">+ ADD GUEST</button></div>';
                h += '<div class="g" style="margin-top:12px">' + this.inp('Phone', 'phone', 'text', 1) + this.inp('Visa number', 'visaNo', 'text', 1) + this.inp('Entry date to KSA', 'entryDate', 'date') + '</div></div>';

                var nights = Math.max(0, Math.round((new Date(F.checkOut) - new Date(F.checkIn)) / 86400000)), rooms = Math.max(1, +F.rooms || 1);
                var per = S.mode === 'special' ? (+F.price || 0) : Math.max(0, (S.rate || 0) - (+F.discount || 0));
                var total = per * rooms * nights, paid = (+F.cash || 0) + (+F.card || 0);
                var approve = S.mode === 'special' || (+F.discount || 0) > 0 || S.rate == null;
                h += '<div class="card"><h2>4. Price and payment (SAR)</h2><div class="g">';
                h += '<div><label>Price</label><select data-mode="1"><option value="rate"' + (S.mode === 'rate' ? ' selected' : '') + '>RATE CARD' + (S.rate != null ? ' (' + money(S.rate) + ' PER ROOM / NIGHT)' : ' (NO PRICE FOUND)') + '</option><option value="special"' + (S.mode === 'special' ? ' selected' : '') + '>SPECIAL PRICE</option></select></div>';
                if (S.mode === 'special') h += this.inp('Price per room per night', 'price', 'number'); else h += this.inp('Discount per room per night', 'discount', 'number');
                h += this.inp('Cash received', 'cash', 'number') + this.inp('Card received', 'card', 'number') + this.inp('Remarks', 'remarks', 'text', 1) + '</div>';
                h += '<div class="row" style="margin-top:10px"><div><label>' + rooms + ' room(s) x ' + nights + ' night(s)</label><div class="tot">' + money(total) + ' SAR</div></div><div><label>Received</label><div class="tot">' + money(paid) + ' SAR</div></div><div><label>Balance</label><div class="tot" style="color:' + (total - paid > 0.005 ? 'var(--bad)' : 'var(--ok)') + '">' + money(total - paid) + ' SAR</div></div><div class="sp"></div><button type="button" class="b p" data-save="1"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'SAVING...' : 'SAVE AND CHECK IN') + '</button></div>';
                if (approve) h += '<div class="msg warn">' + (S.rate == null ? 'THERE IS NO RATE CARD PRICE FOR THIS HOTEL AND DATES. ' : '') + 'THIS PRICE NEEDS ADMIN APPROVAL. THE VOUCHER AND RECEIPT SHOW "PRICE PENDING APPROVAL" UNTIL THE ADMIN APPROVES IT (CONTROL > APPROVALS).</div>';
                if (S.msg) h += '<div class="msg bad">' + esc(S.msg) + '</div>';
                h += '</div>';
            }

            if (S.result) {
                var r = S.result;
                h += '<div class="card"><h2>Walk-in saved</h2><div class="msg ok">VOUCHER <b>' + esc(r.voucherNo) + '</b> IS CREATED AND THE GUESTS ARE CHECKED IN' + (r.rooms ? ' - ROOM(S) ' + esc(r.rooms) : '') + '.</div>';
                h += '<div class="row"><div><label>Total</label><div class="tot">' + money(r.total) + ' SAR</div></div><div><label>Received</label><div class="tot">' + money(r.paid) + ' SAR</div></div><div><label>Balance</label><div class="tot">' + money(r.balance) + ' SAR</div></div><div><label>Price</label><span class="pill ' + (r.priceStatus === 'Pending' ? 'warn' : 'ok') + '">' + (r.priceStatus === 'Pending' ? 'Special price - awaiting admin approval' : 'Standard price') + '</span></div><div class="sp"></div><button type="button" class="b p" data-print="1">PRINT VOUCHER AND RECEIPT</button><button type="button" class="b" data-open="' + r.id + '">OPEN FULL VOUCHER</button><button type="button" class="b" data-new="1">NEW WALK-IN</button></div></div>';
            }

            if (sl) {
                h += '<div class="card"><h2>Today\'s walk-ins</h2><div data-list="1" class="sub">Loading...</div></div>';
            }

            this.$el.find('.wi').html(h);
            this.wire();
            if (sl) this.loadList();
        },

        inp: function (label, key, type, up) {
            return '<div><label>' + label + '</label><input ' + (up ? 'class="up" ' : '') + 'type="' + type + '" data-f="' + key + '" value="' + esc(this.F[key]) + '"' + (type === 'number' ? ' min="0" step="any"' : '') + '></div>';
        },

        nextHotel: function () {
            var sl = this.slot(), cur = this.S.hotel && this.S.hotel.id, hs = sl.hotels.filter(function (x) { return x.id; });
            for (var i = 0; i < hs.length; i++) if (hs[i].id !== cur && !this.S.tried[hs[i].id]) return hs[i];
            return null;
        },

        wire: function () {
            var self = this, S = this.S, F = this.F, $e = this.$el;
            S.tried = S.tried || {};
            var sl = this.slot();
            if (sl && !S.hotel) { var f = sl.hotels.filter(function (x) { return x.id; })[0]; if (f) { S.hotel = f; S.from = f.name || f.label; setTimeout(function () { self.check(); }, 0); } }

            $e.find('[data-slot]').on('click', function () { S.slot = $(this).data('slot'); S.hotel = null; S.alt = false; S.free = null; S.tried = {}; S.similar = null; self.draw(); });
            $e.find('[data-assign]').on('change', function () { var s = this.value; Espo.Ajax.postRequest('WalkIn/Assign', {userId: $(this).data('assign'), slot: s}).then(function () { Espo.Ui.success('Saved'); }); });
            $e.find('[data-hs]').on('change', function () {
                var sid = String($(this).data('hs')).split('.')[0], v = $e.find('[data-hs^="' + sid + '."]').map(function () { return this.value; }).get().filter(Boolean);
                Espo.Ajax.postRequest('WalkIn/SetHotels', {slot: sid, hotels: v}).then(function () { Espo.Ui.success('Saved'); return Espo.Ajax.getRequest('WalkIn/Slots'); }).then(function (d) { self.D = d; S.hotel = null; S.free = null; self.draw(); });
            });
            $e.find('[data-k="hotel"]').on('change', function () {
                var id = this.value, all = sl.hotels.concat(S.similar || []), h = all.filter(function (x) { return x.id === id; })[0];
                S.hotel = h; S.alt = !(sl.hotels[0] && sl.hotels[0].id === id); self.check();
            });
            $e.find('[data-f]').on('change input', function (ev) {
                var k = $(this).data('f'); F[k] = this.value;
                if (ev.type === 'change') {
                    if (['checkIn', 'checkOut', 'roomType', 'meal', 'rooms'].indexOf(k) > -1) { S.tried = {}; self.check(); }
                    else self.draw();
                }
            });
            $e.find('[data-mode]').on('change', function () { S.mode = this.value; self.draw(); });
            $e.find('[data-g]').on('change input', function (ev) {
                var p = String($(this).data('g')).split('.'), v = this.value; if (p[1] === 'name' || p[1] === 'passport' || p[1] === 'nationality') v = v.toUpperCase();
                S.guests[+p[0]][p[1]] = v; if (ev.type === 'change' && p[1] !== 'name' && p[1] !== 'passport') self.checkBeds();
            });
            $e.find('[data-add]').on('click', function () { S.guests.push({}); self.draw(); self.check(); });
            $e.find('[data-del]').on('click', function () { S.guests.splice(+$(this).data('del'), 1); self.draw(); self.check(); });
            $e.find('[data-move]').on('click', function () {
                var n = self.nextHotel(); if (!n) return; S.tried[S.hotel.id] = true; S.from = S.hotel.name || S.hotel.label; S.hotel = n; S.alt = true; self.check();
            });
            $e.find('[data-similar]').on('click', function () {
                Espo.Ajax.getRequest('WalkIn/Similar', {slot: S.slot}).then(function (d) {
                    var inSlot = {}; sl.hotels.forEach(function (x) { inSlot[x.id] = 1; });
                    S.similar = d.hotels.filter(function (x) { return !inSlot[x.id]; }); S.from = S.hotel.name || S.hotel.label;
                    if (!S.similar.length) Espo.Ui.warning('No other hotel of this city is set up.'); self.draw();
                });
            });
            $e.find('[data-scan]').on('click', function () { if ($(this).data('scan') === 'cam') self.camera(); else $e.find('[data-file]').trigger('click'); });
            $e.find('[data-file]').on('change', function () { var f = this.files && this.files[0]; this.value = ''; if (f) self.fromFile(f); });
            $e.find('[data-save]').on('click', function () { self.save(); });
            $e.find('[data-print]').on('click', function () { self.print(); });
            $e.find('[data-open]').on('click', function () { window.open('#CHotelVoucher/view/' + $(this).data('open'), '_blank'); });
            $e.find('[data-new]').on('click', function () { S.result = null; S.guests = [{}]; S.msg = ''; F.cash = F.card = F.price = F.discount = F.phone = F.visaNo = F.entryDate = F.remarks = ''; S.mode = 'rate'; S.tried = {}; self.draw(); self.check(); });
        },

        beds: function () { return Math.max(1, this.S.guests.filter(function (g) { return (g.name || '').trim(); }).length); },

        checkBeds: function () { this.check(); },

        /* free rooms + rate card price of the chosen hotel */
        check: function () {
            var self = this, S = this.S, F = this.F;
            if (!S.hotel || !F.checkIn || !F.checkOut || F.checkOut <= F.checkIn) { S.free = null; S.rate = null; return self.draw(); }
            var q = {hotelId: S.hotel.id, in: F.checkIn, out: F.checkOut, beds: this.beds()};
            Promise.all([Espo.Ajax.getRequest('WalkIn/Free', q), Espo.Ajax.getRequest('WalkIn/Rate', {hotelId: S.hotel.id, in: F.checkIn, out: F.checkOut, type: F.roomType, meal: F.meal})]).then(function (r) {
                S.free = r[0].free; S.rooms = r[0].rooms || []; S.rate = r[1].rate === undefined ? null : r[1].rate; self.draw();
            });
        },

        fill: function (m, i) {
            var S = this.S, g = S.guests[i] || (S.guests[i] = {});
            g.name = m.name; g.passport = m.passport; g.nationality = m.nationality; g.dob = m.dob; g.expiry = m.expiry; g.gender = m.gender;
            var age = (new Date(this.F.checkIn) - new Date(m.dob)) / 31557600000; g.paxType = age < 2 ? 'Infant' : age < 12 ? 'Child' : 'Adult';
        },

        scanned: function (m) {
            var S = this.S, i = S.guests.length - 1;
            if (S.guests[i] && (S.guests[i].name || S.guests[i].passport)) { S.guests.push({}); i++; }
            this.fill(m, i);
            Espo.Ui[m.ok ? 'success' : 'warning'](m.ok ? 'Passport read.' : 'Passport read, but the check digits do not match. Check the details carefully.');
            this.draw(); this.check();
        },

        /* passport photo -> guests, with the same reader as the Umrah package booking (several passports in one photo are all added) */
        fromFile: function (file) {
            var self = this;
            Espo.Ui.notify('Reading the passport...');
            PAX.scan([file], function (t) { Espo.Ui.notify(t); }).then(function (list) {
                Espo.Ui.notify(false);
                list.forEach(function (p) { self.scanned(p, list.length > 1); });
                self.draw(); self.check();
                Espo.Ui.success(list.length + ' passport(s) read. Check the details before saving.');
            }).catch(function (e) { Espo.Ui.notify(false); Espo.Ui.warning(e.message || 'The passport could not be read. Type the details.'); });
        },

        scanned: function (p) {
            var S = this.S, i = S.guests.length - 1;
            if (S.guests[i] && (S.guests[i].name || S.guests[i].passport)) { S.guests.push({}); i++; }
            var g = S.guests[i];
            g.name = ((p.givenName || '') + ' ' + (p.surname || '')).trim().toUpperCase(); g.passport = p.passport; g.nationality = p.nationality; g.dob = p.dob; g.expiry = p.expiry; g.gender = p.sex;
            g.paxType = PAX.typeFromDob(p.dob, this.F.checkIn) || 'Adult';
        },

        camera: function () {
            var self = this, $o = $('<div class="wi"><div class="cam"><div><video autoplay playsinline muted></video><p class="sub">Place the bottom two lines of the passport inside the picture, flat and well lit.</p><button type="button" class="b p" data-snap="1">TAKE PICTURE</button> <button type="button" class="b" data-close="1">CANCEL</button></div></div></div>').appendTo('body'), stream = null;
            var stop = function () { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); $o.remove(); };
            if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { stop(); return Espo.Ui.warning('This browser cannot open the camera here. Use "Upload passport photo".'); }
            navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}}}).then(function (s) { stream = s; $o.find('video')[0].srcObject = s; }).catch(function () { stop(); Espo.Ui.warning('The camera could not be opened. Allow the camera, or use "Upload passport photo".'); });
            $o.find('[data-close]').on('click', stop);
            $o.find('[data-snap]').on('click', function () {
                var v = $o.find('video')[0], c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0); stop(); c.toBlob(function (bl) { self.fromFile(new File([bl], 'passport.jpg', {type: 'image/jpeg'})); }, 'image/jpeg', 0.95);
            });
        },

        save: function () {
            var self = this, S = this.S, F = this.F;
            if (S.busy) return;
            if (S.free === false) { S.msg = 'NO FREE ROOM IN THIS HOTEL (HOTEL FULL). MOVE TO THE OTHER HOTEL OR CHOOSE A SIMILAR ONE.'; return this.draw(); }
            S.busy = true; S.msg = ''; this.draw();
            var body = {slot: S.slot, hotelId: S.hotel.id, checkIn: F.checkIn, checkOut: F.checkOut, meal: F.meal, roomType: F.roomType, rooms: +F.rooms || 1, guests: S.guests, phone: F.phone, visaNo: F.visaNo, entryDate: F.entryDate, priceMode: S.mode, price: F.price, discount: F.discount, cash: F.cash, card: F.card, remarks: F.remarks, alternate: S.alt ? '1' : '', fromHotel: S.from};
            Espo.Ajax.postRequest('WalkIn/Create', body).then(function (r) { S.busy = false; S.result = r; S.snapshot = {body: body, hotel: S.hotel.name || S.hotel.label}; self.draw(); }).catch(function (xhr) {
                S.busy = false; var m = ''; try { m = xhr.getResponseHeader('X-Status-Reason') || ''; } catch (e) {} S.msg = (m || 'COULD NOT SAVE').toUpperCase(); self.draw();
            });
        },

        loadList: function () {
            var self = this;
            Espo.Ajax.getRequest('WalkIn/List', {date: iso(new Date())}).then(function (d) {
                var h = d.list.length ? '<table><tr><th>Voucher</th><th>Guest</th><th>Pax</th><th>Rooms</th><th>Total</th><th>Paid</th><th>Balance</th><th>Price</th></tr>' : 'No walk-ins today yet.';
                d.list.forEach(function (x) { h += '<tr><td><a href="#CHotelVoucher/view/' + x.id + '" style="color:var(--gold)">' + esc(x.no) + '</a></td><td>' + esc(x.head) + '</td><td>' + x.pax + '</td><td>' + esc(x.rooms) + '</td><td>' + money(x.total) + '</td><td>' + money(x.paid) + '</td><td>' + money(x.balance) + '</td><td><span class="pill ' + (x.price === 'Pending' ? 'warn' : x.price === 'Rejected' ? 'bad' : 'ok') + '">' + (x.price === 'Pending' ? 'Awaiting admin approval' : x.price === 'Rejected' ? 'Price rejected' : x.price === 'Approved' ? 'Price approved' : 'Standard price') + '</span></td></tr>'; });
                self.$el.find('[data-list]').removeClass('sub').html(h + (d.list.length ? '</table>' : ''));
            });
        },

        print: function () {
            var S = this.S, r = S.result, b = S.snapshot.body, w = window.open('', '_blank');
            if (!w) return Espo.Ui.warning('Allow pop-ups to print.');
            var pend = r.priceStatus === 'Pending';
            var guests = b.guests.filter(function (g) { return (g.name || '').trim(); }).map(function (g, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(g.name) + '</td><td>' + esc(g.passport) + '</td><td>' + esc(g.nationality) + '</td></tr>'; }).join('');
            w.document.write('<!doctype html><title>' + esc(r.voucherNo) + '</title><style>body{font-family:Arial,sans-serif;margin:24px;color:#111}h1{margin:0}table{width:100%;border-collapse:collapse;margin:10px 0}td,th{border:1px solid #999;padding:6px;text-align:left;font-size:13px}.k{background:#eee;width:30%}.pend{color:#b00;font-weight:700;margin:8px 0}.r{border-top:2px dashed #555;margin-top:26px;padding-top:12px}</style>' +
                '<h1>HOTEL VOUCHER ' + esc(r.voucherNo) + '</h1><p>DATE: ' + fd(iso(new Date())) + ' &nbsp; | &nbsp; WALK-IN (DIRECT CHECK-IN)</p>' +
                '<table><tr><td class="k">HOTEL</td><td>' + esc(S.snapshot.hotel) + '</td></tr><tr><td class="k">CHECK-IN</td><td>' + fd(b.checkIn) + '</td></tr><tr><td class="k">CHECK-OUT</td><td>' + fd(b.checkOut) + ' (' + r.nights + ' NIGHTS)</td></tr><tr><td class="k">ROOM(S)</td><td>' + esc(r.rooms || '-') + '</td></tr><tr><td class="k">MEAL / ROOM TYPE</td><td>' + esc(b.meal) + ' / ' + esc(b.roomType.toUpperCase()) + '</td></tr><tr><td class="k">PHONE</td><td>' + esc(b.phone) + '</td></tr><tr><td class="k">VISA NO / ENTRY DATE</td><td>' + esc(b.visaNo) + ' / ' + fd(b.entryDate) + '</td></tr></table>' +
                '<table><tr><th>#</th><th>GUEST</th><th>PASSPORT</th><th>NATIONALITY</th></tr>' + guests + '</table>' +
                (pend ? '<div class="pend">PRICE PENDING APPROVAL - FINAL AMOUNT WILL BE CONFIRMED BY THE ADMIN.</div>' : '') +
                '<div class="r"><h1>RECEIPT</h1><table><tr><td class="k">TOTAL</td><td>' + (pend ? 'PENDING APPROVAL' : money(r.total) + ' SAR') + '</td></tr><tr><td class="k">CASH</td><td>' + money(b.cash) + ' SAR</td></tr><tr><td class="k">CARD</td><td>' + money(b.card) + ' SAR</td></tr><tr><td class="k">RECEIVED</td><td>' + money(r.paid) + ' SAR</td></tr><tr><td class="k">BALANCE</td><td>' + (pend ? 'PENDING APPROVAL' : money(r.balance) + ' SAR') + '</td></tr></table></div>' +
                '<script>window.onload=function(){window.print()}<\/script>');
            w.document.close();
        }
    });
});
