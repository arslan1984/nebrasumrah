define('custom:views/c-package-booking/dept1', ['view'], function (Dep) {

    var SH = ['Finance', 'Visa', 'Passports', 'Hotel', 'Flight', 'Transport', 'Final operations'];
    var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var LB = ['Pending', 'In progress', 'Done'];

    return Dep.extend({

        templateContent: '<div class="hk-dpw"></div>',

        setup: function () { this.bid = this.options.id; this.line = +this.options.line; },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        day: function (d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? m[3] + ' ' + MN[+m[2] - 1] + ' ' + m[1] : '-'; },
        pk: function (n) { return 'PKR ' + Math.round(+n || 0).toLocaleString('en-US'); },
        stamp: function (s) { var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(s || ''); if (!m) { return ''; } var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + 5 * 3600000); return ('0' + d.getUTCDate()).slice(-2) + ' ' + MN[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ', ' + ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); },

        css: function () {
            if ($('#hk-dp-css').length) { return; }
            $('head').append('<style id="hk-dp-css">' +
                '.hk-dpw{max-width:1100px;margin:0 auto;padding:6px 0 30px;font-size:13px;color:#0b2a5b}' +
                '.hk-dp .bar{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#f3d98b;border-radius:10px 10px 0 0;padding:10px 16px;font-weight:700}' +
                '.hk-dp .bd{background:#fff;border:1px solid #e3cf9a;border-top:0;border-radius:0 0 10px 10px;padding:12px 16px;overflow-x:auto;margin-bottom:12px}' +
                '.hk-dp table{width:100%;border-collapse:collapse}.hk-dp th{background:#fdf3d8;font-size:12px;padding:8px;text-align:left;border-bottom:1px solid #e3cf9a}.hk-dp td{padding:7px 8px;border-bottom:1px solid #f1ead6;vertical-align:middle}' +
                '.hk-dp .kv{display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px dashed #eadfbd}.hk-dp .kv.t{font-weight:700;border-top:2px solid #d9b25f;border-bottom:0;margin-top:4px}' +
                '.hk-dp input,.hk-dp select,.hk-dp textarea{border:1px solid #cdbf98;border-radius:6px;padding:6px 8px;font-size:12px;width:100%}' +
                '.hk-dp .bt{background:#d9b25f;color:#111;border:0;border-radius:6px;padding:7px 14px;font-weight:700;cursor:pointer;font-size:12px}.hk-dp .bt.n{background:#0b2a5b;color:#f3d98b}.hk-dp .bt[disabled]{opacity:.45;cursor:not-allowed}' +
                '.hk-dp .gate{border:1px solid #d9b25f;background:#fdf0d5;border-radius:8px;padding:8px 12px;margin-bottom:8px}.hk-dp .gate.ok{background:#dcfce7;border-color:#16a34a}' +
                '.hk-dp .y{color:#166534;font-weight:700}.hk-dp .n{color:#b42318;font-weight:700}.hk-dp .w{color:#b36b00;font-weight:700}.hk-dp small,.hk-dp .nt{color:#64748b;font-size:11px}' +
                '.hk-dp a.back{color:#0b2a5b;font-weight:700;text-decoration:none}.hk-dp ul.lg{list-style:none;margin:0;padding:0}.hk-dp ul.lg li{padding:4px 0;border-bottom:1px solid #f1ead6}' +
                '</style>');
        },

        afterRender: function () {
            var me = this;
            this.css(); this.load();
            if (this.line === 5) { /* HKTRANS224: follow the Transport Board without a refresh, but never while someone is typing */
                this.tmr = setInterval(function () { if (!$('.hk-dpw').length) { clearInterval(me.tmr); return; } if (!$('.hk-dpw input:focus, .hk-dpw select:focus').length) { me.load(); } }, 20000);
            }
        },

        load: function () {
            var me = this;
            Espo.Ajax.getRequest('CPackageBooking/action/deptState', {id: this.bid, line: this.line}).then(function (s) { me.s = s; me.draw(); }).catch(function (x) {
                if (x) { x.errorIsHandled = true; }
                me.$el.find('.hk-dpw').html('<div class="hk-dp"><div class="bd">This booking is not waiting for the office. <a class="back" href="#CPackageBooking/queue">Back to the queue</a></div></div>');
            });
        },

        /* HKSAV264: a clear centred "Saved" note that stays visible, instead of a small toast that is easy to miss */
        flash: function (msg) {
            $('.hk-flash').remove();
            var $f = $('<div class="hk-flash"></div>').text('\u2713 ' + String(msg).replace(/\.$/, '')).css({position: 'fixed', left: '50%', top: '42%', transform: 'translate(-50%,-50%)', zIndex: 20000, background: '#0b2a5b', color: '#f3d98b', border: '2px solid #d9b25f', borderRadius: '12px', padding: '14px 30px', font: '800 16px/1 "Segoe UI",Arial,sans-serif', boxShadow: '0 12px 40px rgba(0,0,0,.35)', pointerEvents: 'none'}).appendTo('body');
            setTimeout(function () { $f.fadeOut(300, function () { $f.remove(); }); }, 1600);
        },

        save: function (data, ok) {
            var me = this;
            if (this.busy) { return; }
            this.busy = true;
            Espo.Ajax.postRequest('CPackageBooking/action/deptSave', $.extend({id: this.bid, line: this.line}, data)).then(function () { if (ok) { me.flash(ok); } me.busy = false; me.load(); }).catch(function () { me.busy = false; });
        },

        panel: function () {
            var me = this, s = this.s, e = this.esc.bind(this), d = s.data, i = this.line, h = '';
            if (i === 0) {
                var c = s.credit, f = d.fin || {};
                h += '<div class="kv"><span>Agent credit limit</span><span>' + me.pk(c.limit) + '</span></div><div class="kv"><span>Used (open bookings)</span><span>' + me.pk(c.used) + '</span></div><div class="kv"><span>Available</span><span class="' + (c.available >= c.total ? 'y' : 'n') + '">' + me.pk(c.available) + '</span></div>';
                h += '<div class="kv"><span>Payment received on this UB</span><span>' + me.pk(c.paid) + '</span></div><div class="kv t"><span>Net payable</span><span>' + me.pk(c.total) + '</span></div>';
                h += '<div class="kv"><span>Covered by</span><span class="' + (c.byPayment || c.byCredit ? 'y' : 'n') + '">' + (c.byPayment ? 'PAYMENT RECEIVED' : c.byCredit ? 'AGENT CREDIT' : 'NOT COVERED') + '</span></div>';
                h += '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="bt" data-a="credit"' + (f.credit ? ' disabled' : '') + '>' + (f.credit ? 'Credit check passed' : 'Pass credit and payment check') + '</button><button class="bt n" data-a="invoice"' + (f.invoice || !f.credit ? ' disabled' : '') + '>' + (f.invoice ? 'Invoice confirmed' : 'Confirm invoice') + '</button></div>';
                if (f.credit) { h += '<p class="nt">Credit check: ' + e(f.credit.how) + ' · ' + e(f.credit.by) + ' · ' + me.stamp(f.credit.at) + '</p>'; }
                /* HKBUY226 */
                var pf = s.profit || {}, fs = function (n) { return 'SAR ' + Math.round(+n || 0).toLocaleString('en-US'); };
                h += '<div style="margin-top:12px;border-top:1px solid #e3cf9a;padding-top:8px"><b>Selling, cost and profit</b> <span class="nt">(buying rate = selling rate less ' + Math.round((pf.cut || 0) * 100) + '%)</span>' +
                    '<table style="margin-top:6px"><thead><tr><th></th><th>PKR</th><th>SAR</th></tr></thead><tbody><tr><td>Selling</td><td>' + me.pk(pf.sellPkr) + '</td><td>' + fs(pf.sellSar) + '</td></tr><tr><td>Buying cost</td><td>' + me.pk(pf.buyPkr) + '</td><td>' + fs(pf.buySar) + '</td></tr><tr><td><b>Profit</b></td><td><b>' + me.pk(pf.profPkr) + '</b></td><td><b>' + fs(pf.profSar) + '</b></td></tr></tbody></table></div>';
                /* HKAMEND225 */
                var TY = {discount: 'Discount', extra: 'Extra charge', price: 'Price correction'}, am = s.amend || [];
                h += '<div style="margin-top:14px;border-top:1px solid #e3cf9a;padding-top:10px"><b>Amendments</b> <span class="nt">(the sub admin of the office approves; the admin sees every change)</span>';
                if (s.canAmend) {
                    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px"><select id="amt" class="form-control"><option value="discount">Discount</option><option value="extra">Extra charge</option><option value="price">Price correction (+ or -)</option></select>' +
                        '<input id="ama" class="form-control hk-nocaps" placeholder="Amount in PKR"><input id="amr" class="form-control" placeholder="Reason (required)" style="grid-column:span 2"></div><button class="bt n" style="margin-top:8px" data-a="amend">' + (s.canDecide ? 'Apply amendment' : 'Request amendment') + '</button>';
                }
                if (am.length) {
                    h += '<table style="margin-top:10px"><thead><tr><th>When</th><th>Type</th><th>Amount</th><th>Reason</th><th>By</th><th>Status</th></tr></thead><tbody>' + am.map(function (a) {
                        var st = a.status === 'approved' ? '<span class="y">APPROVED' + (a.decidedBy ? ' by ' + e(a.decidedBy) : '') + '</span>' : a.status === 'rejected' ? '<span class="n">REJECTED' + (a.decidedBy ? ' by ' + e(a.decidedBy) : '') + '</span>' : '<span class="w">WAITING</span>' + (s.canDecide ? ' <button class="bt" data-a="adec" data-id="' + e(a.id) + '" data-d="approve">Approve</button> <button class="bt n" data-a="adec" data-id="' + e(a.id) + '" data-d="reject">Reject</button>' : '');
                        return '<tr><td>' + me.stamp(a.at) + '</td><td>' + e(TY[a.type] || a.type) + '</td><td>' + (a.delta < 0 ? '- ' : '+ ') + me.pk(Math.abs(a.delta)) + '</td><td>' + e(a.reason) + '</td><td>' + e(a.by) + '</td><td>' + st + '</td></tr>';
                    }).join('') + '</tbody></table>';
                }
                h += '<p class="nt">An approved amendment changes the booking total. The credit check and the invoice are then done again. Adding or removing a passenger and cancelling a UB are done as before. The agent is charged when the UV# is issued.</p></div>';
            } else if (i === 1) {
                h += '<table><thead><tr><th>#</th><th>Passenger</th><th>Passport</th><th>Visa status</th><th>Visa number</th><th>Reason (if no visa)</th><th></th></tr></thead><tbody>';
                s.pax.forEach(function (p, k) {
                    var v = (d.visa && d.visa.pax && d.visa.pax[k]) || {};
                    h += '<tr data-k="' + k + '"><td>' + (k + 1) + '</td><td>' + e(p.name) + '</td><td>' + e(p.passport) + '</td><td><select class="vs">' + ['Submitted', 'Issued', 'Rejected'].map(function (o) { return '<option' + ((v.status || 'Submitted') === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></td><td><input class="vn" value="' + e(v.number || '') + '" placeholder="Visa number">' + (function () { var m = (s.mofa || {})[k]; /* HKMOFA228 */ return m ? (m.applied ? '<div class="nt y">FROM MOFA ✓</div>' : '<div class="nt">MOFA register: <b>' + e(m.number) + '</b> ' + (m.date ? '(' + me.day(m.date) + ') ' : '') + '<button class="bt" data-a="mofa" data-mk="' + k + '">Accept</button></div>') : ''; })() + '</td><td><input class="vr" value="' + e(v.reason || '') + '"></td><td><button class="bt n" data-a="visa">Save</button></td></tr>';
                });
                var mo = s.mofa || {}, mopen = Object.keys(mo).filter(function (q) { return !mo[q].applied; }).length;
                h += '</tbody></table>' + (mopen ? '<div style="margin:8px 0"><span class="nt">' + mopen + ' passenger' + (mopen === 1 ? '' : 's') + ' found in the MOFA register (matched on passport number).</span> <button class="bt" data-a="mofa" data-mk="-1">Accept all</button></div>' : '') + '<p class="nt">The visa is applied outside the CRM (MOFA). Record the result for each passenger here.</p>';
            } else if (i === 2) {
                var lim = ''; if (s.depart) { var dt = new Date(s.depart + 'T00:00:00'); dt.setMonth(dt.getMonth() + 6); lim = dt.toISOString().slice(0, 10); }
                h += '<table><thead><tr><th>#</th><th>Passenger</th><th>Passport</th><th>Expiry</th><th>6 months at departure</th><th>Passport image</th><th>Verified</th></tr></thead><tbody>';
                s.pax.forEach(function (p, k) {
                    var ok = !!(d.docs && d.docs.pax && d.docs.pax[k] && d.docs.pax[k].ok), short = lim && p.expiry && p.expiry < lim;
                    h += '<tr data-k="' + k + '"><td>' + (k + 1) + '</td><td>' + e(p.name) + '</td><td>' + e(p.passport) + '</td><td>' + me.day(p.expiry) + '</td><td class="' + (short ? 'n' : 'y') + '">' + (short ? 'No' : 'Yes') + '</td><td class="pi" data-pp="' + e(p.passport || '') + '"><span class="nt">Loading...</span></td><td><button class="bt ' + (ok ? '' : 'n') + '" data-a="doc" data-ok="' + (ok ? 0 : 1) + '">' + (ok ? 'Verified ✓ (undo)' : 'Mark verified') + '</button></td></tr>';
                });
                h += '</tbody></table><div style="margin-top:10px"><label class="nt">Something wrong? Tell the agent what to correct:</label><textarea id="cn" rows="2"></textarea><button class="bt n" style="margin-top:6px" data-a="corr">Send correction to agent</button></div>';
            } else if (i === 3) {
                var man = (d.hotel && d.hotel.manual) || {};
                h += (s.hold || []).map(function (l, k) { var by = l.state === 'Book by hand', okm = by && man[k]; return '<div class="kv"><span>' + e(l.hotel) + ' · ' + me.day(l.in) + ' to ' + me.day(l.out) + '</span><span class="' + (l.state === 'Held' || okm ? 'y' : 'n') + '">' + (l.state === 'Held' ? 'Held · rooms ' + e(l.roomNos) : okm ? 'Booked by hand' : e(l.state)) + (by ? ' <button class="bt n" data-a="manual" data-hk="' + k + '" data-on="' + (okm ? 0 : 1) + '">' + (okm ? 'Undo' : 'Mark booked by hand') + '</button>' : '') + '</span></div>'; }).join('') || '<p class="nt">No space held yet.</p>';
                h += '<p class="nt">To check the space again or change the hotel, use the <a href="#CPackageBooking/review/id=' + s.id + '">review page</a>.</p>';
            } else if (i === 4) {
                h += '<label class="nt">PNR / ticket reference (the airline sends it 2 to 4 days before departure)</label><input id="pnr" value="' + e((d.flight && d.flight.pnr) || '') + '"><button class="bt n" style="margin-top:8px" data-a="pnr">Save PNR</button>';
            } else if (i === 5) {
                /* HKTRANS224: each leg goes to the Transport Board; the Transport team picks the vehicle and driver there */
                var LG = s.tlegs || {}, MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
                var nd = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ''); return m ? m[3] + ' ' + MN[+m[2] - 1] + ' ' + m[1] : ''; };
                var dm = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ''); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };
                ['arr', 'dep', 'ex'].forEach(function (k) {
                    var g = LG[k]; if (!g) { return; }
                    var asg = g.sent && (g.status === 'ASSIGNED' || g.status === 'DONE');
                    var chip = !g.sent ? '<span class="w">NOT SENT</span>' : asg ? '<span class="y">' + e(g.status) + '</span>' : '<span class="w">ON THE BOARD: WAITING FOR A VEHICLE</span>';
                    h += '<div class="kv" style="display:block;border-bottom:1px solid #f1ead6;padding:10px 0" data-leg="' + k + '"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>' + e(g.label) + (k === 'ex' ? ' (optional)' : '') + '</b>' + chip + '</div>';
                    if (asg) {
                        h += '<div class="nt">' + e(g.route) + ' · ' + e(nd(g.date)) + (g.time ? ' ' + e(g.time) : '') + (g.flight ? ' · ' + e(g.flight) : '') + '<br>Vehicle ' + e(g.vehicle || '-') + ' · driver ' + e(g.driver || '-') + (g.phone ? ' · ' + e(g.phone) : '') + '</div>';
                    } else {
                        var dflt = g.date ? dm(g.date) : (k === 'arr' ? dm(s.depart) : '');
                        h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:8px;margin-top:8px"><select class="tr form-control">' + g.routes.map(function (r) { return '<option' + (r === g.route ? ' selected' : '') + '>' + e(r) + '</option>'; }).join('') + '</select>' +
                            '<input class="td form-control hk-nocaps" placeholder="DD-MM-YYYY" value="' + e(dflt) + '"><input class="tt form-control hk-nocaps" placeholder="HH:MM (24 hour)" value="' + e(g.time) + '"><input class="tf form-control" placeholder="Flight no." value="' + e(g.flight) + '"></div>' +
                            '<button class="bt n" style="margin-top:8px" data-a="tsend" data-k="' + k + '"' + (me.s.mine.indexOf(5) >= 0 ? '' : ' disabled') + '>' + (g.sent ? 'Update on the board' : 'Send to the Transport Board') + '</button>';
                    }
                    h += '</div>';
                });
                h += '<p class="nt">The Transport team assigns the vehicle and driver on the Transport Board. This page updates by itself and unlocks Done when the arrival and departure are assigned. The extra leg is optional.</p>';
            } else {
                h += s.names.slice(0, 6).map(function (n, k) { var x = s.depts[k]; return '<div class="kv"><span>' + e(n) + '</span><span class="' + (x.s === 2 ? 'y' : 'w') + '">' + LB[x.s] + '</span></div>'; }).join('');
                h += '<p class="nt">This is an automatic checklist. It unlocks when the six lines above are Done.</p>';
            }
            return h;
        },

        /* HKTRANS224 */
        tdate: function (v) { var m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(v || '').trim()); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; },
        tsend: function (k, $r) {
            var me = this, $b = $r.find('[data-leg="' + k + '"]');
            Espo.Ajax.postRequest('CPackageBooking/action/deptSave', {id: me.bid, line: me.line, act: 'tsend', key: k, route: $b.find('.tr').val(), date: me.tdate($b.find('.td').val()), time: $b.find('.tt').val(), flight: $b.find('.tf').val()}).then(function () { Espo.Ui.success('Sent to the Transport Board.'); me.load(); }).catch(function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not send.'); });
        },

        pimgs: function ($r) { /* HKPI461: the passport photo of each passenger, opened big in front */
            var me = this;
            $r.find('td.pi').each(function () {
                var $c = $(this), pp = String($c.attr('data-pp') || '');
                if (!pp) { $c.html('<span class="nt">No image</span>'); return; }
                Espo.Ajax.getRequest('CPackageBooking/action/passportImage', {id: me.bid, passport: pp}).then(function (r) {
                    if (r && r.data) { $c.html('<img src="' + r.data + '" style="height:38px;width:56px;object-fit:cover;border:1px solid #c9a646;border-radius:4px;cursor:zoom-in;vertical-align:middle"> <a href="javascript:" style="font-size:12px;margin-left:6px">View</a>'); $c.find('img,a').on('click', function () { me.pzoom(r.data); }); } else { $c.html('<span class="nt" style="color:#b45309">No image</span>'); }
                }).catch(function (x) { if (x) { x.errorIsHandled = true; } $c.html('<span class="nt">No image</span>'); });
            });
        },

        pzoom: function (u) {
            $('#hk-pz').remove(); $('body').append('<div id="hk-pz" style="position:fixed;inset:0;z-index:100500;background:rgba(11,42,91,.55);display:flex;align-items:center;justify-content:center;padding:20px"><div style="background:#fff;border-top:5px solid #d9b25f;border-radius:16px;padding:14px;max-width:92vw;max-height:92vh;box-shadow:0 12px 40px rgba(0,0,0,.35);text-align:right"><img src="' + u + '" style="display:block;max-width:86vw;max-height:78vh;object-fit:contain"><button class="bt" style="margin-top:10px">OK</button></div></div>');
            $('#hk-pz').on('click', function (ev) { if (ev.target === this || $(ev.target).is('button')) { $(this).remove(); } });
        },

        draw: function () {
            var me = this, s = this.s, e = this.esc.bind(this), i = this.line, mine = s.mine.indexOf(i) >= 0, st = s.depts[i].s;
            var h = '<div class="hk-dp"><div style="margin-bottom:8px;display:flex;justify-content:space-between"><a class="back" href="#CPackageBooking/queue"><i class="fas fa-arrow-left"></i> Department Queue</a><a class="back" href="#CPackageBooking/review/id=' + s.id + '">Full review page</a></div>';
            h += '<div class="bar"><span>' + SH[i] + ' · UB# ' + e(s.name) + '</span><span>' + e(s.agent) + ' · ' + s.pax.length + ' pax · departs ' + me.day(s.depart) + '</span></div><div class="bd">' + me.panel() + '</div>';
            var miss = s.missing;
            h += '<div class="gate' + (miss.length || !mine ? '' : ' ok') + '">' + (st === 2 ? '<b>Done</b> by ' + e(s.depts[i].by) + ' · ' + me.stamp(s.depts[i].at) : !mine ? '<b>View only.</b> This line belongs to another department.' : miss.length ? '<b>Done is locked.</b> ' + miss.map(e).join(' · ') : '<b>Ready.</b> Everything needed is entered.') + '</div>';
            h += '<div style="margin-bottom:12px">' + (st === 2 ? '<button class="bt" data-a="reopen"' + (mine ? '' : ' disabled') + '>Reopen this line</button>' : '<button class="bt" data-a="done"' + (mine && !miss.length ? '' : ' disabled') + '>Mark ' + SH[i] + ' Done</button>') + '</div>';
            var lg = (s.log || []).slice(-8).reverse();
            if (lg.length) { h += '<div class="bar"><span>Latest history</span><span></span></div><div class="bd"><ul class="lg">' + lg.map(function (l) { return '<li><b>' + e(l.by) + '</b> · ' + me.stamp(l.at) + '<br><small>' + e(l.note || l.act) + '</small></li>'; }).join('') + '</ul></div>'; }
            var $r = this.$el.find('.hk-dpw').html(h + '</div>'); this.pimgs($r); /* HKPI461 */
            $r.find('.td').on('input', function () { var v = this.value.replace(/\D/g, '').slice(0, 8); this.value = v.length > 4 ? v.slice(0, 2) + '-' + v.slice(2, 4) + '-' + v.slice(4) : v.length > 2 ? v.slice(0, 2) + '-' + v.slice(2) : v; });
            $r.find('.tt').on('input', function () { var v = this.value.replace(/\D/g, '').slice(0, 4); this.value = v.length > 2 ? v.slice(0, 2) + ':' + v.slice(2) : v; });
            $r.on('click', '[data-a]', function () {
                var a = $(this).attr('data-a'), $t = $(this).closest('tr'), k = +$t.attr('data-k');
                if (a === 'manual') { me.save({act: 'manual', i: +$(this).attr('data-hk'), on: +$(this).attr('data-on') === 1}, ''); }
                else if (a === 'mofa') { me.save({act: 'mofa', i: +$(this).attr('data-mk')}, 'Visa taken from the MOFA register.'); }
                else if (a === 'amend') {
                    Espo.Ajax.postRequest('CPackageBooking/action/amend', {id: me.bid, type: $r.find('#amt').val(), amount: String($r.find('#ama').val() || '').replace(/,/g, ''), reason: $r.find('#amr').val()}).then(function (x) { Espo.Ui.success(x.status === 'approved' ? 'Amendment applied.' : 'Sent for approval.'); me.load(); }).catch(function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not save.'); });
                }
                else if (a === 'adec') {
                    Espo.Ajax.postRequest('CPackageBooking/action/amendDecide', {id: me.bid, aid: $(this).attr('data-id'), decision: $(this).attr('data-d')}).then(function () { Espo.Ui.success('Done.'); me.load(); }).catch(function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not save.'); });
                }
                else if (a === 'credit') { me.save({act: 'credit'}, 'Credit check passed.'); }
                else if (a === 'invoice') { me.save({act: 'invoice'}, 'Invoice confirmed.'); }
                else if (a === 'visa') { me.save({act: 'pax', i: k, status: $t.find('.vs').val(), number: $t.find('.vn').val(), reason: $t.find('.vr').val()}, 'Saved.'); }
                else if (a === 'doc') { me.save({act: 'pax', i: k, ok: +$(this).attr('data-ok') === 1}, 'Saved.'); }
                else if (a === 'pnr') { me.save({act: 'pnr', pnr: $r.find('#pnr').val()}, 'PNR saved.'); }
                else if (a === 'tsend') { me.tsend($(this).attr('data-k'), $r); }
                else if (a === 'trans') {
                    Espo.Ajax.postRequest('CPackageBooking/action/deptSave', {id: me.bid, line: me.line, act: 'sector', key: 'arr', val: $r.find('#tarr').val()}).then(function () {
                        return Espo.Ajax.postRequest('CPackageBooking/action/deptSave', {id: me.bid, line: me.line, act: 'sector', key: 'dep', val: $r.find('#tdep').val()});
                    }).then(function () { Espo.Ui.success('Transport saved.'); me.load(); });
                }
                else if (a === 'corr') {
                    var v = String($r.find('#cn').val() || '').trim();
                    if (!v) { Espo.Ui.warning('Write what the agent must correct.'); return; }
                    Espo.Ajax.postRequest('CPackageBooking/action/review', {id: me.bid, act: 'correction', note: v}).then(function () { Espo.Ui.success('Sent to the agent.'); me.load(); });
                }
                else if (a === 'done' || a === 'reopen') {
                    Espo.Ajax.postRequest('CPackageBooking/action/department', {id: me.bid, line: me.line, state: a === 'done' ? 2 : 1}).then(function () { Espo.Ui.success(a === 'done' ? SH[i] + ' marked Done.' : 'Line reopened.'); me.load(); });
                }
            });
        }
    });
});
