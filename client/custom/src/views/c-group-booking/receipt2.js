define('custom:views/c-group-booking/receipt2', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-rcw"></div>',

        setup: function () {
            this.bid = this.options.id;
            this.stage = null;
        },

        afterRender: function () {
            this.css();
            Espo.Ajax.getRequest('CGroupBooking/' + this.bid).then(function (b) {
                this.b = b;
                return Promise.all([
                    Espo.Ajax.getRequest('CAirGroup/' + b.groupId),
                    Espo.Ajax.getRequest('CTravelAgent/' + b.agentId).catch(function (x) { if (x) { x.errorIsHandled = true; } return {}; }),
                ]);
            }.bind(this)).then(function (r) {
                this.g = r[0];
                this.agent = r[1] || {};
                return this.g.airlineId ? Espo.Ajax.getRequest('CFlight/' + this.g.airlineId).catch(function () { return {}; }) : {};
            }.bind(this)).then(function (air) {
                this.logoId = (air || {}).logoId || '';
                if (!this.stage) { this.stage = this.b.status === 'Confirmed' ? 'final' : 'hold'; }
                this.draw();
            }.bind(this));
        },

        css: function () {
            if ($('#hk-rc-css').length) { return; }
            $('head').append('<style id="hk-rc-css">' +
                '.hk-rcw{padding:4px 2px 40px}' +
                '.hk-rcw .tb{display:flex;gap:8px;align-items:center;margin:0 auto 14px;max-width:860px;flex-wrap:wrap}' +
                '.hk-rcw .tb .t{padding:8px 18px;border-radius:20px;border:1.5px solid #c9a646;background:#fff;color:#0b2a5b;font-weight:700;cursor:pointer;font-size:13px}' +
                '.hk-rcw .tb .t.on{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '.hk-rcw .tb .t.off{opacity:.45;cursor:not-allowed}' +
                '.hk-rcw .tb .sp{flex:1}' +
                '.hk-rcw .tb .pb{padding:8px 20px;border-radius:8px;border:1px solid #d9b25f;background:#0b2a5b;color:#f3d98b;font-weight:700;cursor:pointer}' +
                '.hk-rc{max-width:860px;margin:0 auto;background:#fff;border:2px solid #d9b25f;border-radius:16px;overflow:hidden;box-shadow:0 10px 40px rgba(11,42,91,.18);font-family:Arial,Helvetica,sans-serif;color:#1f2937;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
                '.hk-rc .hd{display:flex;align-items:center;justify-content:space-between;padding:20px 28px;background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-bottom:5px solid #d9b25f}' +
                '.hk-rc .br{color:#f3d98b;font-size:28px;font-weight:800;letter-spacing:1px;line-height:1}' +
                '.hk-rc .br small{display:block;font-size:10px;font-weight:600;letter-spacing:2px;color:#e8d6a3;margin-top:5px}' +
                '.hk-rc .lg{background:#fff;border-radius:10px;padding:8px 14px;min-width:120px;text-align:center;min-height:44px}' +
                '.hk-rc .lg img{max-height:44px;max-width:150px;object-fit:contain}' +
                '.hk-rc .stamp{text-align:center;border:2px solid #d9b25f;border-radius:10px;padding:8px 20px;background:rgba(255,255,255,.08);min-width:200px}' +
                '.hk-rc .stamp b{display:block;font-size:17px;color:#f3d98b}.hk-rc .stamp small{color:#fff;font-size:11px}' +
                '.hk-rc .stamp.ok b{color:#9be8a3}' +
                '.hk-rc .bd{padding:22px 28px 26px}' +
                '.hk-rc h2{margin:0 0 14px;font-size:24px;font-weight:600;color:#0b2a5b;border-bottom:3px solid #d9b25f;display:inline-block;padding-bottom:4px}' +
                '.hk-rc .info{background:linear-gradient(135deg,#0b2a5b,#16438c);border-radius:12px;padding:14px 22px;color:#fff;border-left:6px solid #d9b25f}' +
                '.hk-rc .info div{display:flex;padding:3px 0;font-size:13px}.hk-rc .info span{width:300px;color:#f3d98b}' +
                '.hk-rc .fh{margin-top:18px;background:linear-gradient(135deg,#b8862d,#f3d98b 55%,#d9b25f);color:#0b2a5b;font-weight:800;font-size:17px;padding:10px 18px;border-radius:10px 10px 0 0}' +
                '.hk-rc .fl{display:grid;grid-template-columns:1.3fr .9fr 1.5fr 70px 1.4fr;gap:8px;padding:14px 8px 10px;align-items:start;font-size:13.5px}' +
                '.hk-rc .fl .h{font-weight:800;color:#0b2a5b;font-size:12.5px;letter-spacing:.4px}' +
                '.hk-rc .fl .pl{color:#0b2a5b;font-size:28px;text-align:center}' +
                '.hk-rc table{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px}' +
                '.hk-rc th{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;text-align:left;padding:8px 10px;font-weight:600;font-size:12px}' +
                '.hk-rc td{padding:9px 10px;border-bottom:1px solid #efe6c8}' +
                '.hk-rc .tt td{border:0;font-weight:800;color:#0b2a5b;font-size:14px}' +
                '.hk-rc .tt .am{background:#fbf3dc;border-radius:6px}' +
                '.hk-rc .tc{margin-top:22px;border-top:1px solid #e6dcc0;padding-top:14px}' +
                '.hk-rc .tc h5{text-align:center;color:#b8862d;font-size:15px;font-weight:700;margin:0 0 10px}' +
                '.hk-rc .tc p{font-size:11.5px;font-weight:700;margin:0 0 8px;color:#1f2937}' +
                '.hk-rc .ft{margin-top:14px;text-align:center;font-size:10.5px;color:#64748b;border-top:3px double #d9b25f;padding-top:10px}' +
                '.hk-rc .pok{color:#1b7a3a;font-weight:700}.hk-rc .phold{color:#c2410c;font-weight:700}' +
                '@media print{body *{visibility:hidden}.hk-rc,.hk-rc *{visibility:visible}.hk-rc{position:absolute;left:0;top:0;width:100%;border:0;box-shadow:none;border-radius:0}#hk-rc-hide{display:none}}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        legs: function (j) { try { return JSON.parse(j || '[]') || []; } catch (e) { return []; } },

        fmtDay: function (d) {
            if (!d) { return ''; }
            var p = d.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
            return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dt.getDay()] + ' ' + p[2] + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+p[1] - 1] + ' ' + p[0];
        },

        fmtExpiry: function (s) {
            if (!s) { return ''; }
            var d = new Date(s.replace(' ', 'T') + 'Z');
            var t = d.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi'});
            var day = d.toLocaleDateString('en-US', {month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Karachi'});
            return t + ', ' + day;
        },

        draw: function () {
            if (!this.hkTried) {
                this.hkTried = true;
                var me = this;
                Espo.Ajax.getRequest('HkPay/CGroupBooking/' + this.bid).then(function (i) {
                    if (!i || !i.info) { return; }
                    var g0 = me.g || {}, a0 = me.agent || (me.agent = {});
                    if (!g0.pnr && i.info.pnr) { g0.pnr = i.info.pnr; }
                    if (!g0.name && (i.info.name || i.info.route)) { g0.name = i.info.name || i.info.route; }
                    if (!a0.phoneNumber && i.info.phone) { a0.phoneNumber = i.info.phone; }
                    me.draw();
                }).catch(function (x) { if (x) { x.errorIsHandled = true; } });
            } /*HKP19*/
            var self = this, e = this.esc.bind(this), b = this.b, g = this.g, st = this.stage;
            var pax = []; try { pax = JSON.parse(b.passengers || '[]') || []; } catch (x) {}
            var pk = function (n) { return 'PKR. ' + Number(n || 0).toLocaleString('en-US'); };
            var legs = this.legs(g.outbound).concat(g.groupType === 'Return/Two way' ? this.legs(g.inbound) : []);
            var showPrice = st !== 'res', showStatus = st !== 'res';
            var statusTxt = st === 'final' ? 'Confirmed' : 'On Hold';
            var expired = b.status === 'Expired' || b.status === 'Cancelled';
            var stamp = st === 'final'
                ? '<div class="stamp ok"><b>' + (b.paymentMethod === 'On Account' ? 'PAID' : 'Confirmed') + '</b><small>' + (b.paymentMethod === 'On Account' ? 'Charged to agent account' : 'Ticket issued') + '</small></div>'
                : '<div class="stamp"><b>' + (expired ? e(b.status) : 'On Hold') + '</b>' + (b.holdExpiry && !expired ? '<small>Expiry Time: ' + e(this.fmtExpiry(b.holdExpiry)) + '</small>' : '') + '</div>';
            var title = st === 'res' ? 'Electronic Ticket Reservation' : 'Electronic Ticket Receipt';

            var flights = legs.map(function (l, i) {
                return '<div class="fh">Flight ' + (i + 1) + ' - ' + e(l.depName) + ' (' + e(l.depCode) + ') to ' + e(l.destName) + ' (' + e(l.destCode) + ')</div>' +
                    '<div class="fl"><div><div class="h">AIRLINE NAME</div>' + e((l.airlineName || g.airlineName || '').toUpperCase()) + '</div>' +
                    '<div><div class="h">FLIGHT #</div>' + e(l.flightCode) + ' ' + e(l.flightNo) + '<div class="h" style="margin-top:12px">Baggage</div>' + e(l.baggage) + ' KG</div>' +
                    '<div><div class="h">DEPARTURE &nbsp; ' + e(l.depTime) + '</div><div style="margin-top:12px">' + e(l.depName) + ' (' + e(l.depCode) + ')<br>' + e(self.fmtDay(l.depDate)) + '</div></div>' +
                    '<div class="pl"><i class="fas fa-plane"></i></div>' +
                    '<div><div class="h">ARRIVAL &nbsp; ' + e(l.arrTime) + '</div><div style="margin-top:12px">' + e(l.destName) + ' (' + e(l.destCode) + ')<br>' + e(self.fmtDay(l.arrDate)) + '</div></div></div>';
            }).join('');

            var head = '<tr><th>Sr #</th><th>Passenger Name</th><th>Passport #</th>' + (showStatus ? '<th>Status</th>' : '') + '<th>Meal</th>' + (showPrice ? '<th>Price</th>' : '') + '</tr>';
            var rows = pax.map(function (p, i) {
                return '<tr><td>' + (i + 1) + '</td><td>' + e((p.name || '').toUpperCase()) + '</td><td>' + e(p.passport) + '</td>' +
                    (showStatus ? '<td class="' + (st === 'final' ? 'pok' : 'phold') + '">' + statusTxt + '</td>' : '') + '<td>' + e(p.meal) + '</td>' + (showPrice ? '<td>' + pk(p.price) + '</td>' : '') + '</tr>';
            }).join('');
            var total = showPrice ? '<tr class="tt"><td colspan="' + (showStatus ? 4 : 3) + '"></td><td style="text-align:right">Total</td><td class="am">' + pk(b.totalAmount) + '</td></tr>' : '';

            var card = '<div class="hk-rc"><div class="hd"><div class="br">NEBRAS<small>UMRAH | TICKETS | HOTELS | TRANSPORT</small></div>' + stamp +
                '<div class="lg">' + (this.logoId ? '<img src="?entryPoint=image&id=' + this.logoId + '">' : '<b style="color:#0b2a5b">' + e(g.airlineName) + '</b>') + '</div></div>' +
                '<div class="bd"><h2>' + title + '</h2>' +
                '<div class="info"><div><span>Booking Reference Number (PNR)</span>' + e(g.pnr) + '</div><div><span>Booking ID</span>' + e(b.name) + '</div>' +
                '<div><span>Issued By</span>' + e((this.agent.name || b.agentName || '').toUpperCase()) + '</div>' +
                '<div><span>Agent Name</span>' + e((b.createdByName || '').toUpperCase()) + '</div><div><span>Contact</span>' + e(this.agent.phoneNumber || '') + '</div></div>' +
                flights + '<table>' + head + rows + total + '</table>' +
                '<div class="tc"><h5>Terms &amp; Conditions</h5>' +
                '<p>1- PASSENGER SHOULD REPORT AT CHECK-IN COUNTER AT LEAST 04:00 HOURS PRIOR TO FLIGHT.</p>' +
                '<p>2- TICKETS ARE NON-REFUNDABLE AND NON-CHANGEABLE ANY TIME.</p>' +
                '<p>3- IN CASE YOU REQUEST A REFUND DUE TO A FLIGHT DELAY OR EARLY DEPARTURE, PLEASE NOTE THAT ANY PSF (PASSENGER SERVICE FEE) WILL BE NON-REFUNDABLE.</p></div>' +
                '<div class="ft">This is a computer-generated document by Nebras Travel &amp; Tours.</div></div></div>';

            var confirmed = b.status === 'Confirmed';
            var tabs = '<div class="tb" id="hk-rc-hide"><span class="t' + (st === 'res' ? ' on' : '') + '" data-s="res">Reservation</span><span class="t' + (st === 'hold' ? ' on' : '') + '" data-s="hold">On Hold Receipt</span><span class="t' + (st === 'final' ? ' on' : '') + (confirmed ? '' : ' off') + '" data-s="final">Final Ticket</span><span class="sp"></span><button class="pb" data-act="print"><i class="fas fa-print"></i> Print / Save PDF</button></div>';
            var $r = this.$el.find('.hk-rcw').html(tabs + card);
            $r.find('.t').on('click', function () { if ($(this).hasClass('off')) { Espo.Ui.warning('The final ticket is available after the booking is confirmed.'); return; } self.stage = $(this).data('s'); self.draw(); });
            $r.find('[data-act="print"]').on('click', function () { if (expired) { Espo.Ui.warning('THIS BOOKING IS ' + String(b.status).toUpperCase() + ', SO IT CANNOT BE PRINTED AS AN INVOICE.'); return; } if (window.hkPrintCard) { window.hkPrintCard($r.find('.hk-rc')[0]); } else { window.print(); } });
            if (window.hkHoldBox) { window.hkHoldBox($r, 'CGroupBooking', b, function () { self.stage = null; self.afterRender(); }); }
        },
    });
});
