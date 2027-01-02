define('custom:views/c-package-booking/hklist1', ['view', 'custom:views/c-package-booking/tba1'], function (Dep) { /* HKGR314: tba1 is loaded so the package proof pop-up (HKVIEWPDF) is there */
    function hkSk(n, tabs) { if (!document.getElementById('hk-sk-css')) { var st = document.createElement('style'); st.id = 'hk-sk-css'; st.textContent = '@keyframes hksk{0%{opacity:.55}50%{opacity:1}100%{opacity:.55}}.hk-sk{animation:hksk 1.1s ease-in-out infinite}.hk-sk div{background:#e9e1d0;border-radius:10px;margin:0 0 10px}'; document.head.appendChild(st); } var h = '<div class="hk-sk">'; if (tabs) { h += '<div style="height:44px"></div><div style="height:38px;background:#0b2a5b"></div>'; } else { h += '<div style="height:92px;background:#0b2a5b"></div><div style="height:44px"></div>'; } for (var i = 0; i < n; i++) { h += '<div style="height:' + (tabs ? 46 : 150) + 'px;background:#fff;border:1px solid #e3d9c2"></div>'; } return h + '</div>'; }
    /* HKGR314 HKRB306 HKRB305 HKRB303 HKRB302: Reservation (On Hold, Confirmed, Cancelled, All) and Booking (Pending, Approved, Rejected, All): one list for everybody, each user sees only the records the CRM already lets them see (a sub admin sees the agents' too) */
    var e = function (s) { return $('<div>').text(s == null ? '' : s).html(); };
    var DEF = {
        res: {title: 'Reservation', def: 'hold', tabs: [['hold', 'On Hold'], ['confirmed', 'Confirmed'], ['cancelled', 'Cancelled'], ['all', 'All']]},
        bk: {title: 'Booking', def: 'pending', tabs: [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']]}
    };
    var dead = function (b) { return b.status === 'Cancelled' || b.status === 'Expired' || b.status === 'Voided'; };
    var cls = {
        res: function (b) { if (!dead(b) && b.tba && b.tbaClosed && !(parseInt(b.seats, 10) > 0)) { return 'confirmed'; } /* HKGS315: every held seat is booked */ return dead(b) ? 'cancelled' : (b.stage === 'UR' ? 'hold' : 'confirmed'); },
        bk: function (b) {
            if (b.stage === 'UR') { return ''; }
            if (dead(b)) { return 'cancelled'; }
            if (b.flowStatus === 'Awaiting Corrections') { return 'rejected'; }
            if (b.stage !== 'UB' || b.flowStatus === 'Confirmed for Travel') { return 'approved'; }
            return 'pending';
        }
    };
    var pdate = function (iso) { if (!iso) { return '-'; } var d = new Date(String(iso).replace(' ', 'T') + 'Z'), f = function (v) { return d.toLocaleString('en-GB', Object.assign({timeZone: 'Asia/Karachi'}, v)); }; return f({weekday: 'long'}) + ' | ' + f({day: 'numeric', month: 'long', year: 'numeric'}); };
    var pdate2 = function (iso) { return '<div>' + pdate(iso).replace(' | ', '</div><div>') + '</div>'; }; /* HKCL375 */
    var chip = function (t, bg, fg) { return '<span style="display:inline-block;border-radius:12px;padding:3px 12px;font-size:12px;font-weight:700;background:' + bg + ';color:' + fg + '">' + t + '</span>'; };
    return Dep.extend({
        templateContent: '<div class="hk-rb"></div>',
        setup: function () { this.kind = this.options.kind === 'bk' ? 'bk' : 'res'; this.st = this.options.st || DEF[this.kind].def; this.q = ''; this.sk = 'createdAt'; this.cf = {}; this.fo = ''; this.fv = ''; this.asc = false; this.open = {}; /* HKNU374 */ },
        afterRender: function () {
            var me = this; this.css(); /* HKNF362 */ if (!(me.rows && me.rows.length)) { me.$el.find('.hk-rb').html(hkSk(6, true)); } this.load();
            clearInterval(this._t); this._t = setInterval(function () { if (!document.hidden && me.$el.find('.hk-rb').length) { me.load(true); } else if (!me.$el.find('.hk-rb').length) { clearInterval(me._t); } }, 30000); /* the list updates by itself */
        },
        /* HKDL470: Download Voucher opens the voucher and starts its print / Save as PDF window once it has been drawn */
        autoPrint: function () {
            var n = 0, t = setInterval(function () { n++; var $p = $('.hk-rc:visible').first(); /* HKAP499 */ var rdy = $p.length && (!$p.find('[data-qr]').length || $p.find('[data-qr] svg').length) && !$p.find('[data-trw]').length && $p.find('.ihh').length; if ($p.length && (rdy || n > 64)) { clearInterval(t); setTimeout(function () { if (window.hkPrintCard) { window.hkPrintCard($p[0]); } else { window.print(); } }, 900); } else if (n > 80) { clearInterval(t); } }, 250); /* HKNB482: prints the card itself, the approved document has no print button */
        },
        /* HKPH462: the agent adds or replaces the passport photos of a booking, saved at once, the status does not change */
        photos: function (id, b0) {
            var me = this, E = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
            var squeeze = function (u) { return new Promise(function (res) { var im = new Image(); im.onload = function () { var w = im.naturalWidth, h = im.naturalHeight, sc = Math.min(1, 1400 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * sc)); c.height = Math.max(1, Math.round(h * sc)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); try { res(c.toDataURL('image/jpeg', 0.8)); } catch (x) { res(''); } }; im.onerror = function () { res(''); }; im.src = u; }); };
            require(['custom:hk-pax3'], function (X) {
                X.css();
                Espo.Ajax.getRequest('CPackageBooking/action/passportList', {id: id}).then(function (r) {
                    var ls = r.list || [], n0 = ls.filter(function (p) { return p.has; }).length;
                    var rows = ls.map(function (p) { return '<tr data-p="' + E(p.passport) + '" style="border-bottom:1px solid #f1ead6"><td style="padding:7px 8px">' + E(p.name) + '</td><td>' + E(p.passport) + '</td><td class="ps" style="color:' + (p.has ? '#166534' : '#b45309') + '">' + (p.has ? 'Added' : 'Not added') + '</td><td style="text-align:right"><button type="button" class="hkp-b" style="padding:4px 14px" data-up>' + (p.has ? 'Replace' : 'Add Photo') + '</button><input type="file" accept="image/*" style="display:none"></td></tr>'; }).join('');
                    X.modal('<h3>Passport Photos</h3><div style="font-size:13px;margin-bottom:8px;text-align:left">UB# ' + E(b0.name) + ' &middot; <b class="pc">' + n0 + '</b> of ' + ls.length + ' added</div>' + (ls.length ? '<table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left">' + rows + '</table>' : '<p>Add the passport numbers of the passengers first.</p>') + '<div class="hkp-act"><button class="hkp-b" data-ok>OK</button></div>', function ($o, close) {
                        $o.find('[data-ok]').on('click', function () { close(); });
                        $o.find('[data-up]').on('click', function () { $(this).next('input').click(); });
                        $o.find('input[type=file]').on('change', function () {
                            var f = this.files && this.files[0], $tr = $(this).closest('tr'), pp = $tr.attr('data-p'); if (!f) { return; }
                            $tr.find('.ps').css('color', '#64748b').text('Saving...');
                            var u = URL.createObjectURL(f);
                            squeeze(u).then(function (d) { URL.revokeObjectURL(u); if (!d) { $tr.find('.ps').css('color', '#b45309').text('Not a picture'); return; }
                                Espo.Ajax.postRequest('CPackageBooking/action/savePassportImage', {id: id, passport: pp, data: d}).then(function () {
                                    $tr.find('.ps').css('color', '#166534').text('Saved'); $tr.find('[data-up]').text('Replace');
                                    $o.find('.pc').text($o.find('.ps').filter(function () { return /^(Added|Saved)$/.test($(this).text()); }).length); Espo.Ui.success('Saved.');
                                }, function (x) { if (x) { x.errorIsHandled = true; } var m = x && x.getResponseHeader ? x.getResponseHeader('X-Status-Reason') : ''; $tr.find('.ps').css('color', '#b45309').text(m || 'Could not save'); });
                            });
                        });
                    });
                }, function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error('The passports could not be loaded.'); });
            });
        },
        /* HKPV352: the invoice, the confirm form and the booking form open in a pop-up; the list stays behind */
        popView: function (view, options, title, width, esc) {
            var me = this;
            require(['custom:hk-popview'], function (PV) { PV.open({parent: me, view: view, options: options, title: title, width: width, esc: esc, onDone: function () { me.load(true); }}); });
        },
        popInv: function (id, view) {
            var me = this, b0 = (this.rows || []).filter(function (x) { return x.id === id; })[0] || {}, num = b0.name; /* HKNU374 */
            this.popView('custom:views/c-package-booking/receipt6', {id: id, view: view, openIn: function (nid) { me.popInv(nid, ''); }}, view === 'ur' ? 'Reservation UR ' + num : 'Booking UB ' + b0.name, '1000px', true);
        },
        onRemove: function () { clearInterval(this._t); clearInterval(this._tk); },
        got: function (b) { var a = []; try { a = JSON.parse(b.passengers || '[]') || []; } catch (x) {} return a.filter(function (p) { return p && p.passport; }).length; },
        /* HKGS315: a group hold shows 25 held, 9 booked, 16 still held; the batches booked from it are its own records (UR 200006-1, 200006-2 ...) */
        seatsTxt: function (b) {
            if (!b.tba) { return e(b.seats); }
            if (!/seatHold/.test(String(b.passengers || ''))) { return this.got(b) + ' of ' + e(b.seats) + ' named'; }
            var bk = 0; (this.rows || []).forEach(function (x) { if (x.tbaLineOf === b.id && !dead(x)) { bk += parseInt(x.seats, 10) || 0; } });
            var left = parseInt(b.seats, 10) || 0;
            return '<div>' + (left + bk) + ' Seats On Hold</div><div class="sm2">' + bk + ' Booked</div><div class="sm2">' + left + ' Pending</div>'; /* HKTD377 HKPX441 HKPN449 */
        },
        pparts: function (b) { var q = (this.pkp || {})[b.packageId]; return (q && (q[0] || q[1])) ? q : [b.packageName || '', '']; }, /* HKCL375 */
        hotelCell: function (b) { /* HKHT376: the hotel the booking picked; a main group UR has none, so "-" */
            if (b.tba) { return '-'; } var h = (this.pkh || {})[b.packageId]; if (!h) { return '-'; } var o = '';
            if (h.mk) { o += '<div class="hh"><b>MAKKAH</b> ' + e(h.mk + (h.mk2 ? ' / ' + h.mk2 : '')) + '</div>'; }
            if (h.md) { o += '<div class="hh"><b>MADINAH</b> ' + e(h.md) + '</div>'; }
            return o || '-';
        },
        left: function (b) { var d = b.tba ? b.tbaDeadline : b.holdExpiry, ms = new Date(String(d || '').replace(' ', 'T') + 'Z').getTime() - Date.now(); if (!d || ms <= 0) { return '-'; } var t = Math.floor(ms / 1000), p = function (n) { return (n < 10 ? '0' : '') + n; }; return Math.floor(t / 86400) + 'D ' + p(Math.floor(t % 86400 / 3600)) + ':' + p(Math.floor(t % 3600 / 60)) + ':' + p(t % 60); },
        load: function (quiet) {
            var me = this;
            var all = [], page = function (off) { /* HKRB303: the CRM gives at most 200 records at once, so the list is read in pages of 200 (up to 1000) */
                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 200, offset: off, orderBy: 'createdAt', order: 'desc'}).then(function (r) {
                    var l = r.list || []; all = all.concat(l);
                    if (l.length >= 200 && all.length < 1000 && all.length < (r.total || 0)) { page(off + 200); } else { me.rows = all; me.pk(function () { me.draw(); }); }
                }, function () { if (!quiet) { me.rows = all; me.draw(); } });
            };
            page(0);
        },
        pk: function (done) { /* HKRB306: package text (sector, date, airline) read only for the packages of the listed records, like the old Package Bookings list */
            var me = this, MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
            me.pkm = me.pkm || {}; var need = {}, ids = [];
            (me.rows || []).forEach(function (b) { if (b.packageId && !(b.packageId in me.pkm) && !need[b.packageId]) { need[b.packageId] = 1; ids.push(b.packageId); } });
            if (!ids.length) { return done(); }
            var left = Math.ceil(ids.length / 100), fin = function () { if (--left <= 0) { done(); } };
            for (var o = 0; o < ids.length; o += 100) {
                (function (part) {
                    Espo.Ajax.getRequest('CPackage', {select: 'route,departureDate,airlineName,groupType,outbound,inbound,makkahHotel,makkahHotel2,madinahHotel', maxSize: 200, where: [{type: 'in', attribute: 'id', value: part}]}).then(function (r) {
                        (r.list || []).forEach(function (p) {
                            var legs = [], codes = [];
                            ['outbound', 'inbound'].forEach(function (k) { if (k === 'inbound' && p.groupType !== 'Return/Two way') { return; } try { legs = legs.concat(JSON.parse(p[k] || '[]') || []); } catch (x) {} });
                            legs.forEach(function (l, n) { if (n === 0 && l.depCode) { codes.push(l.depCode); } if (l.destCode && codes[codes.length - 1] !== l.destCode) { codes.push(l.destCode); } });
                            var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(p.departureDate || ''), d = m ? parseInt(m[3], 10) + ' ' + MON[parseInt(m[2], 10) - 1] + ' ' + m[1] : '';
                            me.pkm[p.id] = [codes.length > 1 ? codes.join('-') : (p.route || ''), d, p.airlineName].filter(function (x) { return x; }).join(' \u00b7 '); me.pkp = me.pkp || {}; me.pkh = me.pkh || {}; me.pkh[p.id] = {mk: p.makkahHotel || '', mk2: p.makkahHotel2 || '', md: p.madinahHotel || ''}; /* HKHT376 */ me.pkp[p.id] = [[codes.length > 1 ? codes.join('-') : (p.route || ''), d].filter(function (x) { return x; }).join(' \u00b7 '), p.airlineName || '']; /* HKCL375 */
                        });
                        part.forEach(function (x) { if (!(x in me.pkm)) { me.pkm[x] = ''; } }); fin();
                    }, function () { part.forEach(function (x) { me.pkm[x] = ''; }); fin(); });
                }(ids.slice(o, o + 100)));
            }
        },
        plabel: function (b) { return (this.pkm || {})[b.packageId] || b.packageName || ''; },
        css: function () {
            $('#hk-rb-css').remove(); /* HKAC347 */
            $('head').append('<style id="hk-rb-css">@keyframes hkglow{0%,100%{background:#fffdf5;box-shadow:inset 0 0 0 rgba(217,178,95,0)}50%{background:#fdeeb9;box-shadow:inset 0 0 16px rgba(217,178,95,.95)}}.hk-rb tr.hknew td{animation:hkglow 1.5s ease-in-out infinite}.hk-rb .hknb{display:inline-block;margin-top:4px;background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b;font-size:10px;font-weight:800;padding:1px 8px;border-radius:10px;letter-spacing:.5px}@media (prefers-reduced-motion:reduce){.hk-rb tr.hknew td{animation:none;background:#fdeeb9}}.hk-rb{color:#0b2a5b}.hk-rb h4{margin:10px 0 8px;font-weight:700;font-size:19px;display:flex;align-items:center;gap:10px}.hk-rb h4:before{content:"";width:5px;height:22px;border-radius:3px;background:linear-gradient(#f3d98b,#b8862d)}.hk-rb .bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}.hk-rb .tab{border:1px solid #d9b25f;border-radius:20px;padding:6px 16px;font-weight:700;font-size:13px;cursor:pointer;background:#fff;color:#0b2a5b}.hk-rb .tab b{margin-left:6px;color:#b8862d}.hk-rb .tab.on{background:#0b2a5b;color:#f3d98b}.hk-rb .tab.on b{color:#fff}.hk-rb input{border:1px solid #d9b25f;border-radius:8px;padding:6px 12px;font-size:13px;min-width:220px;text-transform:uppercase}.hk-rb .hk-rb th{position:relative;white-space:nowrap}.hk-rb th .ht{cursor:pointer;user-select:none}.hk-rb th .ht i{margin-left:5px;font-size:10px;color:#8a9bb5}.hk-rb th .ht i.on{color:#f3d98b}.hk-rb th .hf{margin-left:6px;font-size:10px;color:#8a9bb5;cursor:pointer}.hk-rb th .hf.on{color:#f3d98b}.hk-rb .fp{position:absolute;top:100%;left:0;z-index:30;background:#fff;border:1px solid #d9b25f;border-radius:10px;padding:8px;min-width:170px;box-shadow:0 6px 18px rgba(11,42,91,.25);text-transform:none;font-weight:400}.hk-rb .fp input{width:100%;border:1px solid #d9b25f;border-radius:6px;padding:5px 8px;font-size:13px;color:#0b2a5b;margin:0 0 6px;box-sizing:border-box;height:auto}.hk-rb .fp button{border:1px solid #d9b25f;border-radius:6px;background:#fff;color:#0b2a5b;font-weight:700;font-size:12px;padding:4px 10px;cursor:pointer;margin-right:4px}.hk-rb .fp button.go{background:#0b2a5b;color:#f3d98b}.hk-rb table{width:100%;table-layout:fixed;border-collapse:separate;border-spacing:0 6px}.hk-rb th{background:#0b2a5b;color:#f3d98b;font-size:12px;padding:9px 12px;text-align:left;font-weight:700}.hk-rb th:first-child{border-radius:8px 0 0 8px}.hk-rb th:last-child{border-radius:0 8px 8px 0}.hk-rb td{overflow:hidden;text-overflow:ellipsis;vertical-align:middle;background:#fff;padding:10px 12px;font-size:13px;border-top:1px solid #efe3c4;border-bottom:1px solid #efe3c4}.hk-rb td:first-child{border-left:1px solid #efe3c4;border-radius:8px 0 0 8px;font-weight:700}.hk-rb td:last-child{border-right:1px solid #efe3c4;border-radius:0 8px 8px 0}.hk-rb tr.r{cursor:default}.hk-rb .gtag{display:inline-block;background:#d9b25f;color:#0b2a5b;border-radius:6px;padding:2px 9px;font-size:11px;font-weight:700;letter-spacing:.6px;margin-right:7px;box-shadow:0 1px 0 #b8862d}.hk-rb .gtag i{margin-right:4px}.hk-rb tr.gr td:first-child{border-left:4px solid #d9b25f}.hk-rb .tl{font-variant-numeric:tabular-nums;font-weight:700}.hk-rb .hk-rb .vwb{border:1px solid #c9a646;border-radius:8px;padding:6px 16px;font-weight:700;font-size:13px;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}.hk-rb .vwb:hover{filter:brightness(1.15)}.hk-rb .acs{display:flex;flex-direction:column;gap:5px;align-items:stretch}.hk-rb .vwb{white-space:nowrap;font-size:12px;padding:5px 10px}.hk-rb .vwb.g{background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b}.hk-rb .vwb.w{background:#fff;color:#0b2a5b}.hk-rb .vwb.r{background:#fff;color:#8a1c1c;border-color:#8a1c1c}.hk-rb .acs{flex-direction:row;flex-wrap:nowrap;gap:4px;align-items:center;justify-content:flex-start}.hk-rb .ib{width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;border:1.5px solid #0b2a5b;background:#0b2a5b;color:#fff;cursor:pointer;padding:0;font-size:13px;line-height:1;flex:0 0 auto}.ib i{font-size:13px;color:inherit}.ib[data-a=conf]{background:#1f8f4e;border-color:#176b3a;color:#fff}.ib[data-a=cancel]{background:#c0392b;border-color:#8f2a20;color:#fff}.ib[data-a=hot]{background:#fff3cf;border-color:#b8923a;color:#0b2a5b}.ib[data-a=book]{background:#d9b25f;border-color:#8a6a1d;color:#0b2a5b}.hk-rb .ib:hover{filter:brightness(1.15)}.hk-rb .ib.w{background:#fff3cf;color:#0b2a5b}.hk-rb .ib.g{background:#d9b25f;color:#0b2a5b}@property --hkc{syntax:"<angle>";inherits:false;initial-value:0deg}.hk-rb .ib.rl{position:relative;isolation:isolate;border:0;background:none}.hk-rb .ib.rl::before{content:"";position:absolute;inset:-1.5px;border-radius:8.5px;z-index:-2;pointer-events:none;background:conic-gradient(from var(--hkc),#d9b25f 0deg,#d9b25f 120deg,#0b2a5b 170deg,#16438c 190deg,#d9b25f 200deg,#d9b25f 300deg,#0b2a5b 330deg,#16438c 350deg,#d9b25f 360deg);animation:hkrlc 4.8s linear infinite}.hk-rb .ib.rl::after{content:"";position:absolute;inset:1.5px;border-radius:5.5px;z-index:-1;pointer-events:none;background:var(--rlb,#fff3cf)}.hk-rb .ib.rl[data-a=conf]{--rlb:#1f8f4e}.hk-rb .ib.rl[data-vw]{--rlb:#0b2a5b}@keyframes hkrlc{to{--hkc:360deg}}@media (prefers-reduced-motion:reduce){.hk-rb .ib.rl::before{animation:none}}.hk-rb .ib.r{background:#c0392b;color:#fff;border-color:#8f2a20}.hk-rb tr.kid td{background:#fffaf0}.hk-rb tr.kid td:first-child{border-left:4px solid #0b2a5b;padding-left:26px;font-size:12px}.hk-rb .kt{display:inline-block;margin-top:5px;background:#e8eef9;border:1px solid #d9b25f;border-radius:99px;padding:1px 10px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;color:#0b2a5b}.hk-rb .kt i{font-size:10px;margin-right:4px}.hk-rb .ib.sp{visibility:hidden;pointer-events:none}.hk-rb .pkb{display:inline-flex;flex-direction:column;align-items:center;margin-left:8px;border:1.5px solid #b8923a;background:#fff6e0;border-radius:7px;padding:1px 6px;cursor:pointer;line-height:1.15}.hk-rb .pkb b{font-size:14px;color:#0b2a5b}.hk-rb .pkb small{font-size:9px;font-weight:700;letter-spacing:.5px;color:#8a6a1d}.hk-rb .urc{display:flex;align-items:center}.hk-rb .sm2{color:#475a7a;margin-top:2px;font-weight:400}.hk-rb .hh{font-size:11px;color:#475a7a;margin-top:3px;white-space:normal;font-weight:400}.hk-rb .hh b{color:#0b2a5b;font-weight:700}.hk-rb .acs{justify-content:flex-start}.hk-rb .pkb{margin-left:6px;padding:0 5px;border-width:1px;border-radius:5px;line-height:1.05}.hk-rb .pkb b{font-size:11px}.hk-rb .pkb small{font-size:8px;letter-spacing:.2px}.hk-rb .kt{margin-top:3px;padding:0 8px;font-size:10px}.hk-rb .kt i{font-size:9px;margin-right:3px}.hk-rb .hh:first-child{margin-top:0}.hk-rb th:last-child{text-align:left}.hk-rb .pkt{cursor:pointer}.hk-rb .pkt:hover{filter:brightness(1.08)}.hk-rb .urs{display:flex;align-items:flex-start;gap:6px;margin-top:3px}.hk-rb .urs .kt{margin-top:0}.hk-rb .pkb{display:inline-flex;flex-direction:column;align-items:center;margin:0;padding:0;border:0;background:none;border-radius:0;line-height:1;cursor:pointer}.hk-rb .pkb b{width:22px;height:22px;display:flex;align-items:center;justify-content:center;background:#fff6e0;border:1.5px solid #b8923a;border-radius:6px;font-size:12px;color:#0b2a5b}.hk-rb .pkb small{font-size:8px;font-weight:700;letter-spacing:.2px;color:#8a6a1d;margin-top:2px}</style>'); /* HKPK378 */ /* HKNU374 HKCL375 */
        },
        draw: function () {
            var me = this, k = this.kind, D = DEF[k], byId = {}, kidsOf = {}, kidsBk = {}; (this.rows || []).forEach(function (x) { byId[x.id] = x; }); (this.rows || []).forEach(function (x) { if (k === 'res' && x.tbaLineOf && byId[x.tbaLineOf]) { (kidsOf[x.tbaLineOf] = kidsOf[x.tbaLineOf] || []).push(x); } }); /* HKNU374 */ var all = (this.rows || []).filter(function (b) { return k === 'bk' ? b.stage !== 'UR' : !(b.tbaLineOf && byId[b.tbaLineOf]); }); /* HKRB343 */ /* HKUN340: Reservations lists the holds and the normal reservations; the bookings taken from a hold (200001-1, ...) are listed in Bookings and on the hold page */
            var n = {all: all.length}; D.tabs.forEach(function (t) { if (t[0] !== 'all') { n[t[0]] = all.filter(function (b) { return cls[k](b) === t[0]; }).length; } });
            var q = this.q.trim().toUpperCase();
            var list = all.filter(function (b) { return (me.st === 'all' || cls[k](b) === me.st) && (!q || [b.name, b.agentName, me.plabel(b), b.tbaName, (kidsOf[b.id] || []).map(function (x) { return x.name; }).join(' ')].join(' ').toUpperCase().indexOf(q) > -1); });
            var KV = {name: function (b) { return b.tbaLineOf ? String(b.name).replace(/-\d+$/, '') : String(b.name || ''); }, agent: function (b) { return String(b.agentName || ''); }, pkg: function (b) { return String(me.plabel(b) || ''); }, seats: function (b) { return parseInt(b.seats, 10) || 0; }, left: function (b) { var d = b.tba ? b.tbaDeadline : b.holdExpiry; return d ? new Date(String(d).replace(' ', 'T') + 'Z').getTime() : 9e15; }, total: function (b) { return parseFloat(b.totalAmount) || 0; }, stage: function (b) { return String(b.stage || ''); }, status: function (b) { return String(b.status || ''); }, createdAt: function (b) { return String(b.createdAt || ''); }};
            Object.keys(me.cf || {}).forEach(function (ck) { var t = me.cf[ck]; if (t && KV[ck]) { list = list.filter(function (b) { return String(KV[ck](b)).toUpperCase().indexOf(t) > -1; }); } });
            var sf = KV[me.sk] || KV.createdAt, dir = me.asc ? 1 : -1;
            list.sort(function (a, b) { var x = sf(a), y = sf(b); return x < y ? -dir : (x > y ? dir : 0); });
            if (k === 'bk') { /* HKUD459 */ var seenP = {}, lst2 = []; list.forEach(function (b) { var pr = b.tbaLineOf && byId[b.tbaLineOf]; if (!pr) { lst2.push(b); return; } (kidsBk[pr.id] = kidsBk[pr.id] || []).push(b); if (!seenP[pr.id]) { seenP[pr.id] = 1; lst2.push(pr); } }); list = lst2; }
            var h = '<h4>' + D.title + '</h4><div class="bar">' + D.tabs.map(function (t) { return '<span class="tab' + (t[0] === me.st ? ' on' : '') + '" data-t="' + t[0] + '">' + t[1] + '<b>' + (n[t[0]] || 0) + '</b></span>'; }).join('') + '<input placeholder="SEARCH NUMBER, AGENT, PACKAGE" value="' + e(this.q) + '" data-q></div>';
            var head = k === 'res' ? ['UR #', 'GROUP / PACKAGE', 'HOTEL', 'PAX', 'TIME LEFT', 'STATUS', 'CREATED', 'ACTIONS'] : ['UB #', 'GROUP / PACKAGE', 'HOTEL', 'PAX', 'TOTAL', 'STATUS', 'CREATED', 'ACTIONS'];
            var W = k === 'res' ? [11, 19, 17, 10, 9, 11, 11, 12] : [11, 19, 17, 8, 11, 12, 11, 11];
            h += '<table><colgroup>' + W.map(function (w) { return '<col style="width:' + w + '%">'; }).join('') + '</colgroup><tr>' + head.map(function (x, i) { var ck = (k === 'res' ? ['name', 'pkg', 'hotel', 'seats', 'left', 'status', 'createdAt', ''] : ['name', 'pkg', 'hotel', 'seats', 'total', 'status', 'createdAt', ''])[i]; if (ck !== 'name') { return '<th>' + x + '</th>'; } var fl = false, ar = me.sk === ck ? (me.asc ? 'fa-sort-up' : 'fa-sort-down') : 'fa-sort'; return '<th><span class="ht" data-sk="' + ck + '">' + x + '<i class="fas ' + ar + (me.sk === ck ? ' on' : '') + '"></i></span>' + (fl ? '<i class="fas fa-filter hf' + (me.cf[ck] ? ' on' : '') + '" data-fk="' + ck + '"></i>' : '') + (me.fo === ck ? '<div class="fp"><input data-fi placeholder="Type to filter" value="' + e(me.fv) + '"><div><button class="go" data-fa>Apply</button><button data-fc>Clear</button></div></div>' : '') + '</th>'; }).join('') + '</tr>' + (list.length ? list.reduce(function (acc, b0) { /* HKNU374 */
                var ks = (k === 'res' || k === 'bk') ? ((k === 'bk' ? kidsBk : kidsOf)[b0.id] || []).slice().sort(function (x, y) { return String(x.createdAt || '') < String(y.createdAt || '') ? -1 : 1; }) : [], op = !!(me.open && me.open[b0.id]) || !!(q && ks.some(function (x) { return String(x.name).toUpperCase().indexOf(q) > -1; }));
                var rowOf = function (b, par, show, main) { var mb = main || b; /* HKSR407 */
                var c = cls[k](b), st = k === 'res' ? ({hold: chip('ON HOLD', '#fef3c7', '#b45309'), confirmed: chip('CONFIRMED', '#dcfce7', '#166534'), cancelled: chip('CANCELLED', '#fee2e2', '#991b1b')}[c] || '') : ({pending: chip('PENDING', '#fef3c7', '#b45309'), approved: chip('APPROVED', '#dcfce7', '#166534'), rejected: chip('REJECTED', '#fee2e2', '#991b1b'), cancelled: chip('CANCELLED', '#e5e7eb', '#374151')}[c] || '');
                var isG = b.tba || !!b.tbaLineOf, tag = isG ? '<span class="gtag"><i class="fas fa-users"></i>GROUP</span><!--E-->' + (!b.tba ? '' /* HKPH414 */ : '') : '', /* HKGR318 */ pk = '<div>' + e(me.pparts(b)[0]) + '</div>' + (me.pparts(b)[1] ? '<div class="sm2">' + e(me.pparts(b)[1]) + '</div>' : '') + (tag ? '<div style="margin-top:5px;line-height:2">' + tag + '</div>' : '') /* HKTW408 */, /* HKTG322 */ eye = (mb.tba && (mb.tbaProofId || mb.tbaPdf)) ? '<span class="gtag pkt" title="View package" data-viewpdf="' + e(mb.tbaProofId || mb.tbaPdf) + '" data-title="Package hold &middot; UR# ' + e(mb.name) + '"><span style="display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;box-sizing:border-box;border:1.6px solid currentColor;border-radius:50%;font-size:10px;font-weight:800;line-height:1;margin-right:5px">$</span>PACKAGE</span>' : '';
                var vb = '<button type="button" class="ib' + (k === 'bk' && (function () { var u = me.getUser && me.getUser(), pp = !!(u && u.isPortal && u.isPortal()); return (c === 'pending' && !pp) || (c === 'rejected' && pp); })() ? ' rl' : '') + '" data-vw title="View"><i class="fas fa-file-alt"></i></button>'; /* HKVB346 */
                if (k === 'res') { /* HKAC347: the buttons that were on the invoice are on the row */ /* HKNU374: four fixed slots, so the buttons line up on every row */
                    var us = me.getUser && me.getUser(), por = !!(us && us.isPortal && us.isPortal()), adm = !!(us && us.isAdmin && us.isAdmin()), live = !dead(b), ab = function (a, t, c, ic) { return '<button type="button" class="ib ' + c + '" data-a="' + a + '" title="' + t + '"><i class="fas ' + ic + '"></i></button>'; }, sp = ''; /* HKTD377 */
                    if (b.tbaLineOf && c === 'hold') { st = chip('AWAITING CONFIRM', '#dbe6f7', '#0b2a5b'); }
                    if (b.tba && (/seatHold/.test(String(b.passengers || '')) || b.tbaClosed)) { /* HKBF360 */
                        vb += ab('hot', 'Select Hotels', 'w rl', 'fa-hotel') + sp + (live && b.status === 'On Hold' && por && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? ab('cancel', 'Cancel hold', 'r', 'fa-times-circle') : sp);
                    } else if (b.stage === 'UR') {
                        vb += sp + (live && (por || adm) ? ab('conf', 'Confirm Reservation', 'rl', 'fa-check-circle') : sp) + (live && b.status === 'On Hold' && por ? ab('cancel', 'Cancel Reservation', 'r', 'fa-times-circle') : sp);
                    }
                }
                if (k === 'bk' && b.stage === 'UB' && c !== 'approved' && c !== 'cancelled' && !b.tba && (function () { var u9 = me.getUser && me.getUser(); return !!(u9 && ((u9.isPortal && u9.isPortal()) || (u9.isAdmin && u9.isAdmin()))); }())) { vb += '<button type="button" class="ib rl" data-a="photo" title="Passport Photos" style="--rlb:#0b2a5b;color:#f3d98b"><i class="fas fa-camera"></i></button>'; } /* HKPH462 */ /* HKRD463 */
                if (k === 'bk' && c === 'approved') { vb = '<button type="button" class="ib rl" data-vw title="View Voucher" style="--rlb:#0b2a5b;color:#f3d98b"><i class="fas fa-file-alt"></i></button><button type="button" class="ib rl" data-dlpdf title="Download Voucher" style="--rlb:#0b2a5b;color:#f3d98b"><i class="fas fa-download"></i></button>'; } /* HKDP483: View and Download Voucher (PDF) */
                if (k === 'res' && !b.tba && b.tbaLineOf) { vb += '<span class="ib" title="Price Hold" style="cursor:default;color:#f3d98b"><i class="fas fa-lock"></i></span>'; } /* HKPH414 */ vb = '<div class="acs">' + vb + '</div>'; var row = k === 'res' ? ['<div class="urc"><span>' + (main ? e(main.name) : (b.tbaLineOf ? 'UR ' + e(b.name) : e(b.name))) + '</span></div>' + (main && String(b.name) !== String(main.name) ? '<div class="sm2">UR ' + e(b.name) + '</div>' : '') + (!por && b.agentName ? '<div class="sm2">' + e(b.agentName) + '</div>' : '') + ((!par && !main && ks.length) ? '<div class="urs">' + (!par && ks.length ? '<span class="kt" data-kt="' + e(b.id) + '" title="Show or hide the bookings of this UR"><i class="fas fa-chevron-' + (op ? 'down' : 'right') + '"></i>' + ks.length + ' UR</span>' : '') + '</div>' : ''), /* HKPK378 HKPT379 */ pk.replace('<!--E-->', eye || '') /* HKTO410 */, me.hotelCell(b), me.seatsTxt(b), (c === 'hold' && (b.tba ? b.tbaDeadline : b.holdExpiry)) ? '<span class="tl" data-id="' + e(b.id) + '">' + me.left(b) + '</span>' : '-', st, pdate2(b.createdAt), vb] : [(par ? 'UB ' : '') + e(b.name) + ((function () { var u2 = me.getUser && me.getUser(); return !(u2 && u2.isPortal && u2.isPortal()) && b.agentName; }()) ? '<div class="sm2">' + e(b.agentName) + '</div>' : ''), pk.replace('<!--E-->', ''), me.hotelCell(b), me.seatsTxt(b), 'PKR ' + Number(b.totalPkr || 0).toLocaleString('en-US', {maximumFractionDigits: 0}), /* HKUB416 */ (b.flowStatus && c === 'pending' ? chip(e(b.flowStatus).toUpperCase(), '#fef3c7', '#b45309') : st) /* HKPR417 */ /* HKTG327 */, pdate2(b.createdAt), vb];
                var nwf = (window.HKNEW && String(window.HKNEW.id) === String(b.id) && Date.now() - window.HKNEW.t < 20000); return '<tr class="r' + (nwf ? ' hknew' : '') + (isG ? ' gr' : '') + (par ? ' kid' : '') + '" data-id="' + e(b.id) + '" data-st="' + e(b.stage) + '"' + (par ? ' data-par="' + e(par) + '"' + (show ? '' : ' style="display:none"') : '') + '>' + row.map(function (x, xi) { return '<td>' + x + (xi === 0 && nwf ? '<div><span class="hknb">NEW</span></div>' : '') + '</td>'; }).join('') + '</tr>';
            }; if (k === 'bk' && kidsBk[b0.id]) { /* HKUD459 */ var u3 = me.getUser && me.getUser(), por3 = !!(u3 && u3.isPortal && u3.isPortal()), pt = 0, tt = 0, cc = {}, first = ''; ks.forEach(function (x) { pt += parseInt(x.seats, 10) || 0; tt += Number(x.totalPkr || 0); var c3 = cls.bk(x); cc[c3] = (cc[c3] || 0) + 1; if (!first || String(x.createdAt || '') < first) { first = String(x.createdAt || ''); } }); var CH = {pending: ['PENDING', '#fef3c7', '#b45309'], approved: ['APPROVED', '#dcfce7', '#166534'], rejected: ['REJECTED', '#fee2e2', '#991b1b'], cancelled: ['CANCELLED', '#e5e7eb', '#374151']}, ck3 = Object.keys(cc), stc = ck3.length === 1 ? chip(CH[ck3[0]][0], CH[ck3[0]][1], CH[ck3[0]][2]) : ck3.map(function (c3) { return '<div style="margin:2px 0">' + chip(cc[c3] + ' ' + CH[c3][0], CH[c3][1], CH[c3][2]) + '</div>'; }).join(''); var pp3 = me.pparts(b0); var cells = ['<div class="urc"><span>' + e(b0.name) + '</span></div>' + (!por3 && b0.agentName ? '<div class="sm2">' + e(b0.agentName) + '</div>' : '') + '<div class="urs"><span class="kt" data-kt="' + e(b0.id) + '" title="Show or hide the bookings of this group hold"><i class="fas fa-chevron-' + (op ? 'down' : 'right') + '"></i>' + ks.length + ' UB</span></div>', '<div>' + e(pp3[0]) + '</div>' + (pp3[1] ? '<div class="sm2">' + e(pp3[1]) + '</div>' : '') + '<div style="margin-top:5px;line-height:2"><span class="gtag"><i class="fas fa-users"></i>GROUP</span></div>', '-', String(pt), 'PKR ' + tt.toLocaleString('en-US', {maximumFractionDigits: 0}), stc, pdate2(first), (por3 && cc.rejected ? '<button type="button" class="ib rl" data-cx="' + e(ks.filter(function (x) { return cls.bk(x) === 'rejected'; })[0].id) + '" title="Send Correction" style="--rlb:#0b2a5b;color:#f3d98b;width:auto;height:22px;padding:0 7px;font-size:10px;font-weight:700;white-space:nowrap;gap:4px"><i class="fas fa-edit" style="font-size:10px"></i>Correction</button><!--HKSM464-->' : '')]; acc.push('<tr class="r gr" data-id="' + e(b0.id) + '" data-st="UB">' + cells.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'); ks.forEach(function (x) { acc.push(rowOf(x, b0.id, op)); }); return acc; }
            if (ks.length === 1 && b0.tba && !(parseInt(b0.seats, 10) > 0)) { acc.push(rowOf(ks[0], '', true, b0)); return acc; } acc.push(rowOf(b0, '', true)); ks.forEach(function (x) { acc.push(rowOf(x, b0.id, op)); }); return acc;
            }, []).join('') : '<tr><td colspan="' + head.length + '" style="text-align:center;padding:24px;color:#64748b;border-radius:8px">Nothing here yet.</td></tr>') + '</table>';
            this.$el.find('.hk-rb').html(h); if (window.HKNEW) { var rem = 20000 - (Date.now() - window.HKNEW.t); clearTimeout(me._nt); if (rem > 0) { me._nt = setTimeout(function () { me.$el.find('tr.hknew').removeClass('hknew').find('.hknb').remove(); window.HKNEW = null; }, rem); } else { window.HKNEW = null; } } /* HKGL420 */
            this.$el.find('[data-t]').on('click', function () { window.location.hash = '#CPackageBooking/' + k + '/st=' + $(this).data('t'); });
            this.$el.find('[data-q]').on('input', function () { me.q = $(this).val(); var p = this.selectionStart; me.draw(); var $i = me.$el.find('[data-q]').focus(); try { $i[0].setSelectionRange(p, p); } catch (x) {} });
            this.$el.find('[data-sk]').on('click', function () { var ck = String($(this).data('sk')); if (me.sk === ck) { me.asc = !me.asc; } else { me.sk = ck; me.asc = ck !== 'createdAt'; } me.draw(); });
            this.$el.find('[data-fk]').on('click', function (ev) { ev.stopPropagation(); var ck = String($(this).data('fk')); me.fo = me.fo === ck ? '' : ck; me.fv = me.cf[ck] || ''; me.draw(); });
            var fapply = function (clear) { var ck = me.fo; if (ck) { var v = clear ? '' : String(me.$el.find('[data-fi]').val() || '').trim().toUpperCase(); if (v) { me.cf[ck] = v; } else { delete me.cf[ck]; } } me.fo = ''; me.fv = ''; me.draw(); };
            this.$el.find('[data-kt]').on('click', function (ev) { /* HKNU374 */ ev.stopPropagation(); var id = String($(this).attr('data-kt')), o = !(me.open && me.open[id]); me.open = me.open || {}; me.open[id] = o; me.$el.find('tr.kid').filter(function () { return $(this).attr('data-par') === id; }).css('display', o ? '' : 'none'); $(this).find('i').attr('class', 'fas fa-chevron-' + (o ? 'down' : 'right')); });
            this.$el.find('[data-fa]').on('click', function () { fapply(false); });
            this.$el.find('[data-fc]').on('click', function () { fapply(true); });
            this.$el.find('[data-fi]').on('input', function () { me.fv = $(this).val(); }).on('keydown', function (ev) { if (ev.key === 'Enter') { fapply(false); } else if (ev.key === 'Escape') { me.fo = ''; me.fv = ''; me.draw(); } });
            if (me.fo) { var $fi = this.$el.find('[data-fi]'); if ($fi.length && !$fi.is(':focus')) { $fi.focus(); try { var fl2 = $fi.val().length; $fi[0].setSelectionRange(fl2, fl2); } catch (x) {} } }
            this.$el.find('[data-viewpdf]').on('click', function (ev) { ev.stopPropagation(); window.HKVIEWPDF($(this).attr('data-viewpdf'), $(this).attr('data-title')); });
            clearInterval(this._tk); this._tk = setInterval(function () { var $t = me.$el.find('.tl'); if (!$t.length) { clearInterval(me._tk); return; } $t.each(function () { var id = $(this).data('id'), b = (me.rows || []).filter(function (x) { return x.id === id; })[0]; if (b) { $(this).text(me.left(b)); } }); }, 1000);
            this.$el.find('[data-vw]').on('click', function () { var $r = $(this).closest('tr.r'), id = $r.data('id'), b0 = (me.rows || []).filter(function (x) { return x.id === id; })[0] || {}; /* HKVU339: a seats-only hold keeps its hold page; every other row opens the invoice (Reservations: the UR view, Bookings: the UB view) */
                me.popInv(id, k === 'res' ? 'ur' : ''); /* HKTH344: a hold opens as the UR invoice too */ if ($(this).attr('data-dl')) { me.autoPrint(); } /* HKCV475: Download Voucher opens the compact UV and prints it */ });
            this.$el.find('[data-dlpdf]').on('click', function (ev) { /* HKDP483 */
                ev.stopPropagation(); var $r = $(this).closest('tr.r'), id = $r.data('id'), b0 = (me.rows || []).filter(function (x) { return x.id === id; })[0] || {}, $st = $('<style>.modal,.modal-backdrop,.hkp-ov{opacity:0!important;pointer-events:none!important}</style>').appendTo('body') /* HKHV504 */, n = 0, $me = $(this);
                if ($me.data('busy')) { return; } $me.data('busy', 1); Espo.Ui.notify('Preparing The Voucher...');
                window.hkPdfDone = function (ok) { window.hkPdfDone = null; $st.remove(); $me.data('busy', 0); $('.hkp-ov [data-pvx]').first().trigger('click'); $('.modal.in [data-dismiss="modal"], .modal.in .close, .modal.show [data-dismiss="modal"]').first().trigger('click'); Espo.Ui.notify(false); if (ok) { Espo.Ui.success('Voucher Downloaded'); } else { Espo.Ui.error('Could Not Create The PDF'); } };
                me.popInv(id, '');
                var t = setInterval(function () { n++; var $c = $('.hk-rc:visible').first(); /* HKDR496: wait for the QR, hotels, transport and instructions */ var rdy = $c.length && (!$c.find('[data-qr]').length || $c.find('[data-qr] svg').length) && !$c.find('[data-trw]').length && $c.find('.ihh').length; if ($c.length && (rdy || n > 64)) { clearInterval(t); setTimeout(function () { if (window.hkPrintCard) { window.hkPrintCard($c[0], 'UV ' + String(b0.name || 'Voucher').replace(/[^A-Za-z0-9\- ]/g, '') + '.pdf'); } else { window.hkPdfDone(false); } }, 900); } else if (n > 80) { clearInterval(t); window.hkPdfDone(false); } }, 250);
            });
            this.$el.find('[data-cx]').on('click', function (ev) { ev.stopPropagation(); window.location.hash = '#CPackageBooking/confirm/id=' + $(this).attr('data-cx'); }); /* HKPH462 */
            this.$el.find('[data-a]').on('click', function () { /* HKAC347 */
                var $b = $(this), a = $b.attr('data-a'), id = $b.closest('tr.r').data('id'), b0 = (me.rows || []).filter(function (x) { return x.id === id; })[0] || {};
                if (a === 'book') { window.HKGR = {id: b0.id, name: b0.name, seats: parseInt(b0.seats, 10) || 0, pkg: String(b0.packageId), t: Date.now()}; window.HKROOM = null; me.popView('custom:views/c-package-booking/reserve7', {id: b0.packageId}, 'Book passengers from hold UR ' + b0.name, '1280px', false); }
                else if (a === 'conf') { me.popView('custom:views/c-package-booking/confirm7', {id: id}, 'Confirming hold booking \u00b7 UR ' + b0.name, '1280px', false); }
                else if (a === 'hot') {
                    var r0 = {}; try { r0 = JSON.parse(b0.tbaRates || '{}') || {}; } catch (x) {}
                    var opts = Array.isArray(r0.opts) && r0.opts.length ? r0.opts : [{id: b0.packageId, mk: b0.packageName || 'Package', md: '', rates: r0}];
                    var seats0 = parseInt(b0.seats, 10) || 0, open0 = !dead(b0) && !b0.tbaClosed && seats0 > 0; /* HKHO353: on an open hold a rate can be clicked to book that hotel and room */
                    var bkd = {}, bkl = []; /* HKBK356: seats booked from this hold, per hotel package and room type */
                    (me.rows || []).forEach(function (x) { if (x.tbaLineOf === b0.id && !dead(x)) { var ps = []; try { ps = JSON.parse(x.passengers || '[]') || []; } catch (er) {} var cnt = {}; ps.forEach(function (p) { var rm = p.room || 'Sharing'; cnt[rm] = (cnt[rm] || 0) + 1; }); Object.keys(cnt).forEach(function (rm) { var k = String(x.packageId) + '|' + rm; bkd[k] = (bkd[k] || 0) + cnt[rm]; bkl.push({num: x.name, status: x.status || '', pid: String(x.packageId), room: rm, seats: cnt[rm]}); }); } });
                    require(['custom:hk-grlock'], function (L) { L.hotels({booked: bkd, bookedList: bkl, opts: opts, name: b0.name, lock: b0.createdAt, pdf: b0.tbaProofId || b0.tbaPdf, ownId: String(b0.packageId), need: 1,
                        pick: open0 ? function (pid, room) { window.HKGR = {id: b0.id, name: b0.name, seats: seats0, pkg: String(pid), picked: true, t: Date.now()}; window.HKROOM = {id: String(pid), room: room, t: Date.now()}; me.popView('custom:views/c-package-booking/reserve7', {id: pid}, 'Book passengers from hold UR ' + b0.name, '1280px', false); } : null}); });
                } else if (a === 'photo') { me.photos(id, b0); } else if (a === 'cancel') {
                    require(['custom:hk-pax3'], function (X) { X.css(); X.modal('<h3>' + (b0.tba ? 'Cancel this group reservation?' : 'Cancel this reservation?') + '</h3><p>' + (b0.tba ? 'The seats that are still on hold are released.' : 'Its seats go back on sale.') + '</p><div class="hkp-act"><button class="hkp-g" data-c>No</button><button class="hkp-b" data-y>Yes, cancel</button></div>', function ($o, close) {
                        $o.find('[data-c]').on('click', function () { close(); });
                        $o.find('[data-y]').on('click', function () { close(); Espo.Ui.notify('Cancelling...'); Espo.Ajax.postRequest('AgentPortal/CancelBooking', {scope: 'CPackageBooking', id: id}).then(function () { Espo.Ui.notify(false); Espo.Ui.success('Cancelled.'); me.load(true); }, function () { Espo.Ui.notify(false); }); });
                    }); });
                }
            });
        }
    });
});

/* HKGR318 */

// HKVU339

// HKUN340

// HKRB343

// HKTH344

// HKVB346

// HKAC347

// HKIC348

// HKPV352

// HKHO353

// HKBK356

// HKIV357

// HKIS358

// HKCS359

// HKBF360

// HKCT361

// HKNF362

/* HKHT376 */

/* HKTD377 */

/* HKPK378 */

/* HKPT379 */

/* HKPH380 */

/* HKAH382 */

/* HKDI390 */

/* HKAL391 */

/* HKBN404 */

/* HKCN405 */

/* HKSR407 */

/* HKTW408 */

/* HKHD409 */

/* HKTO410 */

/* HKTB439 */

/* HKNX450 */

/* HKSH451 */
