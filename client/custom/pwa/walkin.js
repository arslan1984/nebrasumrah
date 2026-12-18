/* Walk-in Booking tab of the Nebras KSA app (phone version of the CRM page Bookings > Walk-in Booking).
   Uses the CRM's WalkIn/* functions with the person's own login. Passport photo reading is the same reader as the CRM (hk-pax3). */
(function () {
    'use strict';
    var MN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    var iso = function (d) { d = d || new Date(); d = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return d.toISOString().slice(0, 10); };
    var fd = function (s) { var q = String(s || '').split('-'); return q.length === 3 ? +q[2] + ' ' + MN[+q[1] - 1] + ' ' + q[0] : ''; };
    var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
    var money = function (n) { return (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2}); };

    /* hk-pax3 is written for the CRM's module loader: give it a tiny one so the same passport reader can be used here */
    var PAX = null;
    function pax(base) {
        if (PAX) { return Promise.resolve(PAX); }
        return new Promise(function (res, rej) {
            var keep = window.define;
            window.define = function (n, d, f) { try { PAX = f(); } catch (x) { PAX = null; } };
            var s = document.createElement('script'); s.src = base + 'client/custom/src/hk-pax3.js?' + Date.now();
            s.onload = function () { window.define = keep; PAX ? res(PAX) : rej(new Error('The passport reader could not start. Type the details.')); };
            s.onerror = function () { window.define = keep; rej(new Error('The passport reader could not be loaded. Type the details.')); };
            document.head.appendChild(s);
        });
    }

    window.NebrasWalkIn = {
        open: function (o) {
            var api = o.api, main = o.main, toast = o.toast, base = o.base;
            var D = null, S = {slot: '', hotel: null, alt: false, from: '', guests: [{}], mode: 'rate', rate: null, free: null, rooms: [], similar: null, result: null, busy: false, msg: '', tried: {}, snap: null};
            var F = {checkIn: iso(), checkOut: iso(new Date(Date.now() + 86400000)), meal: 'RO', roomType: 'Double', rooms: 1, phone: '', visaNo: '', entryDate: '', price: '', discount: '', cash: '', card: '', remarks: ''};

            function slot() { return D.slots.filter(function (x) { return x.id === S.slot; })[0]; }
            function nextHotel() { var sl = slot(), cur = S.hotel && S.hotel.id; var hs = sl.hotels.filter(function (x) { return x.id; }); for (var i = 0; i < hs.length; i++) { if (hs[i].id !== cur && !S.tried[hs[i].id]) { return hs[i]; } } return null; }
            function beds() { return Math.max(1, S.guests.filter(function (g) { return (g.name || '').trim(); }).length); }
            function fld(lab, key, type) { return '<div style="margin:0 0 8px"><label style="display:block;font-size:11px;font-weight:700;color:#5a6b86;margin:0 0 3px">' + lab + '</label><input type="' + type + '" data-f="' + key + '" value="' + esc(F[key]) + '"' + (type === 'number' ? ' inputmode="decimal" min="0" step="any" style="width:100%;padding:11px 12px;border:1.5px solid #cfd9e8;border-radius:10px;background:#fff"' : '') + '></div>'; }
            function sel(lab, key, list) { return '<div style="margin:0 0 8px"><label style="display:block;font-size:11px;font-weight:700;color:#5a6b86;margin:0 0 3px">' + lab + '</label><select data-f="' + key + '">' + list.map(function (t) { return '<option' + (F[key] === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>'; }
            function h2(t) { return '<div style="font-size:12px;font-weight:800;letter-spacing:.08em;color:#a8801f;margin:2px 0 8px">' + t + '</div>'; }

            function check() {
                if (!S.hotel || !F.checkIn || !F.checkOut || F.checkOut <= F.checkIn) { S.free = null; S.rate = null; return draw(); }
                Promise.all([api('GET', 'WalkIn/Free', {hotelId: S.hotel.id, 'in': F.checkIn, out: F.checkOut, beds: beds()}), api('GET', 'WalkIn/Rate', {hotelId: S.hotel.id, 'in': F.checkIn, out: F.checkOut, type: F.roomType, meal: F.meal})]).then(function (r) {
                    S.free = r[0].free; S.rooms = r[0].rooms || []; S.rate = r[1].rate === undefined ? null : r[1].rate; draw();
                }, function (x) { toast(x.message); });
            }

            function addPassport(p) {
                var i = S.guests.length - 1;
                if (S.guests[i] && (S.guests[i].name || S.guests[i].passport)) { S.guests.push({}); i++; }
                var g = S.guests[i];
                g.name = ((p.givenName || '') + ' ' + (p.surname || '')).trim().toUpperCase(); g.passport = p.passport; g.nationality = p.nationality; g.dob = p.dob; g.expiry = p.expiry; g.gender = p.sex;
                g.paxType = (PAX && PAX.typeFromDob(p.dob, F.checkIn)) || 'Adult';
            }

            function scan(file) {
                toast('Reading the passport...');
                pax(base).then(function (P) { return P.scan([file], function () {}); }).then(function (list) {
                    list.forEach(addPassport); draw(); check(); toast(list.length + ' passport(s) read. Check the details.');
                }).catch(function (e) { toast(e.message || 'The passport could not be read. Type the details.'); });
            }

            function save() {
                if (S.busy) { return; }
                if (S.free === false) { S.msg = 'NO FREE ROOM IN THIS HOTEL (HOTEL FULL). MOVE TO THE OTHER HOTEL OR CHOOSE A SIMILAR ONE.'; return draw(); }
                S.busy = true; S.msg = ''; draw();
                var body = {slot: S.slot, hotelId: S.hotel.id, checkIn: F.checkIn, checkOut: F.checkOut, meal: F.meal, roomType: F.roomType, rooms: +F.rooms || 1, guests: S.guests, phone: F.phone, visaNo: F.visaNo, entryDate: F.entryDate, priceMode: S.mode, price: F.price, discount: F.discount, cash: F.cash, card: F.card, remarks: F.remarks, alternate: S.alt ? '1' : '', fromHotel: S.from};
                api('POST', 'WalkIn/Create', body).then(function (r) { S.busy = false; S.result = r; S.snap = {body: body, hotel: S.hotel.name || S.hotel.label}; draw(); }, function (x) { S.busy = false; S.msg = String(x.message || 'COULD NOT SAVE').toUpperCase(); draw(); });
            }

            function print() {
                var r = S.result, b = S.snap.body, w = window.open('', '_blank');
                if (!w) { return toast('Allow pop-ups to print.'); }
                var pend = r.priceStatus === 'Pending';
                var gs = b.guests.filter(function (g) { return (g.name || '').trim(); }).map(function (g, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(g.name) + '</td><td>' + esc(g.passport) + '</td><td>' + esc(g.nationality) + '</td></tr>'; }).join('');
                w.document.write('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(r.voucherNo) + '</title><style>body{font-family:Arial,sans-serif;margin:16px;color:#111}h1{margin:0;font-size:20px}table{width:100%;border-collapse:collapse;margin:10px 0}td,th{border:1px solid #999;padding:6px;text-align:left;font-size:13px}.k{background:#eee;width:34%}.pend{color:#b00;font-weight:700}.r{border-top:2px dashed #555;margin-top:22px;padding-top:10px}</style>' +
                    '<h1>HOTEL VOUCHER ' + esc(r.voucherNo) + '</h1><p>DATE: ' + fd(iso()) + ' | WALK-IN</p><table><tr><td class="k">HOTEL</td><td>' + esc(S.snap.hotel) + '</td></tr><tr><td class="k">CHECK-IN</td><td>' + fd(b.checkIn) + '</td></tr><tr><td class="k">CHECK-OUT</td><td>' + fd(b.checkOut) + ' (' + r.nights + ' NIGHTS)</td></tr><tr><td class="k">ROOM(S)</td><td>' + esc(r.rooms || '-') + '</td></tr><tr><td class="k">MEAL / ROOM</td><td>' + esc(b.meal) + ' / ' + esc(String(b.roomType).toUpperCase()) + '</td></tr><tr><td class="k">PHONE</td><td>' + esc(b.phone) + '</td></tr></table>' +
                    '<table><tr><th>#</th><th>GUEST</th><th>PASSPORT</th><th>NAT.</th></tr>' + gs + '</table>' + (pend ? '<p class="pend">PRICE PENDING APPROVAL - FINAL AMOUNT IS CONFIRMED BY THE ADMIN.</p>' : '') +
                    '<div class="r"><h1>RECEIPT</h1><table><tr><td class="k">TOTAL</td><td>' + money(r.total) + ' SAR' + (pend ? ' (PRICE PENDING APPROVAL)' : '') + '</td></tr><tr><td class="k">CASH</td><td>' + money(b.cash) + ' SAR</td></tr><tr><td class="k">CARD</td><td>' + money(b.card) + ' SAR</td></tr><tr><td class="k">RECEIVED</td><td>' + money(r.paid) + ' SAR</td></tr><tr><td class="k">BALANCE</td><td>' + money(r.balance) + ' SAR</td></tr></table></div><script>window.onload=function(){window.print()}<\/script>');
                w.document.close();
            }

            function list() {
                api('GET', 'WalkIn/List', {date: iso()}).then(function (d) {
                    var el = document.getElementById('wl'); if (!el) { return; }
                    el.innerHTML = d.list.length ? d.list.map(function (x) {
                        return '<div class="card"><h4><span>' + esc(x.no) + '</span><span class="pill ' + (x.price === 'Pending' ? 'o' : x.price === 'Rejected' ? 'r' : 'g') + '" style="min-width:120px;white-space:nowrap">' + (x.price === 'Pending' ? 'AWAITING ADMIN APPROVAL' : x.price === 'Rejected' ? 'PRICE REJECTED' : x.price === 'Approved' ? 'PRICE APPROVED' : 'STANDARD PRICE') + '</span></h4><div class="m">' + esc(x.head) + ' · ' + x.pax + ' PAX · ROOM ' + esc(x.rooms || '-') + '</div><div class="m">TOTAL ' + money(x.total) + ' · PAID ' + money(x.paid) + ' · BALANCE ' + money(x.balance) + ' SAR</div></div>';
                    }).join('') : '<div class="empty" style="padding:14px">No walk-ins today yet.</div>';
                });
            }

            function draw() {
                var h = '<div style="padding:10px 12px 90px">';
                var mine = D.slots.filter(function (s) { return s.mine; });
                if (!mine.length) { main('<div class="empty">THIS LOGIN IS NOT TIED TO A HOTEL FOR WALK-INS YET.<br>ASK THE ADMIN TO ASSIGN IT.</div>'); return; }
                if (mine.length > 1) {
                    h += '<div class="card">' + h2('HOTEL') + '<select data-slot="1"><option value="">CHOOSE A HOTEL</option>' + mine.map(function (s) { return '<option value="' + s.id + '"' + (S.slot === s.id ? ' selected' : '') + '>' + esc(s.city + ' - ' + s.hotels.map(function (x) { return x.label; }).join(' / ') + (s.any ? ' / SIMILAR' : '')) + '</option>'; }).join('') + '</select></div>';
                }
                var sl = S.slot ? slot() : null;
                if (sl && !S.result) {
                    var hotels = sl.hotels.filter(function (x) { return x.id; });
                    h += '<div class="card">' + h2('STAY') + '<div style="margin:0 0 8px"><label style="display:block;font-size:11px;font-weight:700;color:#5a6b86;margin:0 0 3px">HOTEL</label><select data-k="hotel">' + hotels.map(function (x, i) { return '<option value="' + x.id + '"' + (S.hotel && S.hotel.id === x.id ? ' selected' : '') + '>' + esc(x.name || x.label) + (i ? ' (ALTERNATE)' : '') + '</option>'; }).join('') + (S.similar || []).map(function (x) { return '<option value="' + x.id + '"' + (S.hotel && S.hotel.id === x.id ? ' selected' : '') + '>' + esc(x.name) + ' (SIMILAR)</option>'; }).join('') + '</select></div>' +
                        fld('CHECK-IN', 'checkIn', 'date') + fld('CHECK-OUT', 'checkOut', 'date') + '<div class="m" style="margin:-4px 0 8px;color:#a8801f;font-weight:700">' + (F.checkIn ? fd(F.checkIn) : '') + (F.checkOut ? ' → ' + fd(F.checkOut) : '') + '</div>' +
                        sel('ROOM TYPE', 'roomType', ['Sharing', 'Double', 'Triple', 'Quad', 'Quint']) + sel('MEAL', 'meal', ['RO', 'BB', 'HB', 'FB']) + fld('ROOMS', 'rooms', 'number');
                    if (S.free === false) {
                        h += '<div class="card" style="border-left-color:#c0392b">HOTEL FULL: NO FREE ROOM FOR THESE DATES AND GUESTS.<div class="btns">' + (nextHotel() ? '<button class="b" data-move="1">MOVE TO ' + esc(nextHotel().name || nextHotel().label) + '</button>' : '') + (sl.any ? '<button class="b s" data-similar="1">CHOOSE A SIMILAR HOTEL</button>' : '') + '</div></div>';
                    } else if (S.free === true) {
                        h += '<div class="card" style="border-left-color:#1a8f4a">ROOMS FREE: ' + esc(S.rooms.join(', ')) + (S.alt ? ' (ALTERNATE HOTEL - NO SPACE IN ' + esc(S.from) + ')' : '') + '</div>';
                    }
                    h += '</div>';

                    h += '<div class="card">' + h2('GUESTS') + '<div class="btns" style="margin:0 0 10px"><button class="b" data-scan="cam">📷 SCAN PASSPORT</button><button class="b s" data-scan="file">UPLOAD PHOTO</button></div><input type="file" accept="image/*" capture="environment" data-file="cam" style="display:none"><input type="file" accept="image/*" data-file="file" style="display:none">';
                    S.guests.forEach(function (g, i) {
                        var gf = function (lab, k, type) { return '<div style="margin:0 0 6px"><label style="display:block;font-size:11px;font-weight:700;color:#5a6b86;margin:0 0 3px">' + lab + '</label><input type="' + type + '" data-g="' + i + '.' + k + '" value="' + esc(g[k]) + '"></div>'; };
                        h += '<div style="border:1px solid #d6e0ef;border-radius:10px;padding:8px;margin:0 0 8px"><div style="display:flex;justify-content:space-between;align-items:center;margin:0 0 6px"><b style="color:#a8801f">GUEST ' + (i + 1) + '</b>' + (S.guests.length > 1 ? '<button class="b s" style="flex:none;min-width:0;padding:6px 10px" data-del="' + i + '">REMOVE</button>' : '') + '</div>' + gf('NAME', 'name', 'text') + gf('PASSPORT NO', 'passport', 'text') + gf('NATIONALITY', 'nationality', 'text') + gf('DATE OF BIRTH', 'dob', 'date') + gf('PASSPORT EXPIRY', 'expiry', 'date') + '<div style="margin:0 0 6px"><label style="display:block;font-size:11px;font-weight:700;color:#5a6b86;margin:0 0 3px">GENDER</label><select data-g="' + i + '.gender"><option value=""></option><option value="M"' + (g.gender === 'M' ? ' selected' : '') + '>M</option><option value="F"' + (g.gender === 'F' ? ' selected' : '') + '>F</option></select></div></div>';
                    });
                    h += '<div class="btns"><button class="b s" data-add="1">+ ADD GUEST</button></div><div style="margin-top:10px">' + fld('PHONE', 'phone', 'text') + fld('VISA NUMBER', 'visaNo', 'text') + fld('ENTRY DATE TO KSA', 'entryDate', 'date') + '</div></div>';

                    var nights = Math.max(0, Math.round((new Date(F.checkOut) - new Date(F.checkIn)) / 86400000)), rooms = Math.max(1, +F.rooms || 1);
                    var per = S.mode === 'special' ? (+F.price || 0) : Math.max(0, (S.rate || 0) - (+F.discount || 0));
                    var total = per * rooms * nights, paid = (+F.cash || 0) + (+F.card || 0), approve = S.mode === 'special' || (+F.discount || 0) > 0 || S.rate == null;
                    h += '<div class="card">' + h2('PRICE AND PAYMENT (SAR)') + '<div style="margin:0 0 8px"><label style="display:block;font-size:11px;font-weight:700;color:#5a6b86;margin:0 0 3px">PRICE</label><select data-mode="1"><option value="rate"' + (S.mode === 'rate' ? ' selected' : '') + '>RATE CARD' + (S.rate != null ? ' (' + money(S.rate) + ' PER ROOM / NIGHT)' : ' (NO PRICE FOUND)') + '</option><option value="special"' + (S.mode === 'special' ? ' selected' : '') + '>SPECIAL PRICE</option></select></div>' +
                        (S.mode === 'special' ? fld('PRICE PER ROOM PER NIGHT', 'price', 'number') : fld('DISCOUNT PER ROOM PER NIGHT', 'discount', 'number')) + fld('CASH RECEIVED', 'cash', 'number') + fld('CARD RECEIVED', 'card', 'number') + fld('REMARKS', 'remarks', 'text') +
                        '<div class="m" style="font-size:13px">' + rooms + ' ROOM(S) × ' + nights + ' NIGHT(S)</div><div style="display:flex;justify-content:space-between;font-weight:800;color:#0a2c55;margin:6px 0"><span>TOTAL ' + money(total) + '</span><span>RECEIVED ' + money(paid) + '</span><span style="color:' + (total - paid > 0.005 ? '#c0392b' : '#1a8f4a') + '">BALANCE ' + money(total - paid) + '</span></div>' +
                        (approve ? '<div class="card" style="border-left-color:#e8a93a">' + (S.rate == null ? 'NO RATE CARD PRICE FOUND. ' : '') + 'THIS PRICE NEEDS ADMIN APPROVAL. THE VOUCHER SHOWS "PRICE PENDING APPROVAL" UNTIL THEN.</div>' : '') + (S.msg ? '<div class="card" style="border-left-color:#c0392b">' + esc(S.msg) + '</div>' : '') +
                        '<div class="btns"><button class="b ok" data-save="1"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? 'SAVING...' : 'SAVE AND CHECK IN') + '</button></div></div>';
                }
                if (S.result) {
                    var r = S.result;
                    h += '<div class="card" style="border-left-color:#1a8f4a"><h4><span>' + esc(r.voucherNo) + '</span><span class="pill ' + (r.priceStatus === 'Pending' ? 'o' : 'g') + '" style="min-width:120px;white-space:nowrap">' + (r.priceStatus === 'Pending' ? 'AWAITING ADMIN APPROVAL' : 'STANDARD PRICE') + '</span></h4><div class="m">GUESTS CHECKED IN' + (r.rooms ? ' · ROOM(S) ' + esc(r.rooms) : '') + '</div><div class="m">TOTAL ' + money(r.total) + ' · PAID ' + money(r.paid) + ' · BALANCE ' + money(r.balance) + ' SAR</div><div class="btns"><button class="b" data-print="1">PRINT VOUCHER AND RECEIPT</button><button class="b s" data-new="1">NEW WALK-IN</button></div></div>';
                }
                if (sl) { h += '<div style="margin:12px 0 6px">' + h2("TODAY'S WALK-INS") + '</div><div id="wl"><div class="empty" style="padding:14px">Loading…</div></div>'; }
                main(h + '</div>');
                wire(); if (sl) { list(); }
            }

            function wire() {
                var root = document.getElementById('main'), q = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); }, sl = S.slot ? slot() : null;
                if (sl && !S.hotel) { var f = sl.hotels.filter(function (x) { return x.id; })[0]; if (f) { S.hotel = f; S.from = f.name || f.label; setTimeout(check, 0); } }
                q('[data-slot]').forEach(function (el) { el.onchange = function () { S.slot = el.value; S.hotel = null; S.alt = false; S.free = null; S.tried = {}; S.similar = null; draw(); }; });
                q('[data-k="hotel"]').forEach(function (el) { el.onchange = function () { var all = sl.hotels.concat(S.similar || []); S.hotel = all.filter(function (x) { return x.id === el.value; })[0]; S.alt = !(sl.hotels[0] && sl.hotels[0].id === el.value); check(); }; });
                q('[data-f]').forEach(function (el) { var k = el.getAttribute('data-f'); el.oninput = function () { F[k] = el.value; }; el.onchange = function () { F[k] = el.value; if (['checkIn', 'checkOut', 'roomType', 'meal', 'rooms'].indexOf(k) > -1) { S.tried = {}; check(); } else { draw(); } }; });
                q('[data-mode]').forEach(function (el) { el.onchange = function () { S.mode = el.value; draw(); }; });
                q('[data-g]').forEach(function (el) { var p = el.getAttribute('data-g').split('.'); el.oninput = function () { S.guests[+p[0]][p[1]] = (p[1] === 'name' || p[1] === 'passport' || p[1] === 'nationality') ? el.value.toUpperCase() : el.value; }; el.onchange = function () { el.oninput(); if (p[1] !== 'name' && p[1] !== 'passport') { check(); } }; });
                q('[data-add]').forEach(function (el) { el.onclick = function () { S.guests.push({}); draw(); check(); }; });
                q('[data-del]').forEach(function (el) { el.onclick = function () { S.guests.splice(+el.getAttribute('data-del'), 1); draw(); check(); }; });
                q('[data-move]').forEach(function (el) { el.onclick = function () { var n = nextHotel(); if (!n) { return; } S.tried[S.hotel.id] = true; S.from = S.hotel.name || S.hotel.label; S.hotel = n; S.alt = true; check(); }; });
                q('[data-similar]').forEach(function (el) { el.onclick = function () { api('GET', 'WalkIn/Similar', {slot: S.slot}).then(function (d) { var used = {}; sl.hotels.forEach(function (x) { used[x.id] = 1; }); S.similar = d.hotels.filter(function (x) { return !used[x.id]; }); S.from = S.hotel.name || S.hotel.label; if (!S.similar.length) { toast('No other hotel of this city is set up.'); } draw(); }); }; });
                q('[data-scan]').forEach(function (el) { el.onclick = function () { var t = el.getAttribute('data-scan'); var inp = root.querySelector('[data-file="' + t + '"]'); if (inp) { inp.click(); } }; });
                q('[data-file]').forEach(function (el) { el.onchange = function () { var f = el.files && el.files[0]; el.value = ''; if (f) { scan(f); } }; });
                q('[data-save]').forEach(function (el) { el.onclick = save; });
                q('[data-print]').forEach(function (el) { el.onclick = print; });
                q('[data-new]').forEach(function (el) { el.onclick = function () { S.result = null; S.guests = [{}]; S.msg = ''; F.cash = F.card = F.price = F.discount = F.phone = F.visaNo = F.entryDate = F.remarks = ''; S.mode = 'rate'; S.tried = {}; draw(); check(); }; });
            }

            api('GET', 'WalkIn/Slots').then(function (d) { D = d; var m = d.slots.filter(function (s) { return s.mine; }); if (m.length === 1) { S.slot = m[0].id; } draw(); }, function (x) { main('<div class="empty">' + esc(x.message) + '</div>'); });
        }
    };
})();
