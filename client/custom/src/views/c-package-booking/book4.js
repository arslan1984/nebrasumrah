define('custom:views/c-package-booking/book4', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-bk"></div>',

        setup: function () {
            this.gid = this.options.id;
            this.pax = [{type: 'Adult', name: '', passport: '', room: 'Sharing'}];
            this.agentId = ''; this.method = 'Cash';
        },

        afterRender: function () {
            this.css();
            this.load();
        },

        css: function () {
            if ($('#hk-bk-css').length) { return; }
            $('head').append('<style id="hk-bk-css">' +
                '.hk-bk{padding:4px 2px 40px;color:#1f2937;max-width:1100px}' +
                '.hk-bk h4{margin:20px 0 10px;font-weight:700;color:#0b2a5b;font-size:19px;display:flex;align-items:center;gap:10px}' +
                '.hk-bk h4:before{content:"";width:5px;height:22px;border-radius:3px;background:linear-gradient(#f3d98b,#b8862d)}' +
                '.hk-bk .card{background:#fff;border:1px solid #e6dcc0;border-radius:12px;padding:18px 22px;box-shadow:0 2px 10px rgba(11,42,91,.08)}' +
                '.hk-bk .sum{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}' +
                '.hk-bk .sum div{background:linear-gradient(135deg,#0b2a5b,#16438c);border-radius:10px;padding:12px 16px;color:#fff;border-bottom:3px solid #d9b25f}' +
                '.hk-bk .sum small{display:block;color:#f3d98b;font-size:11px;text-transform:uppercase;letter-spacing:.5px}' +
                '.hk-bk .sum b{font-size:16px}' +
                '.hk-bk label{display:block;font-weight:600;color:#0b2a5b;font-size:13px;margin:10px 0 5px}' +
                '.hk-bk input,.hk-bk select{width:100%;height:40px;border:1px dashed #c9a646;border-radius:8px;padding:0 12px;background:#fbfaf5;font-size:14px}' +
                '.hk-bk input:focus,.hk-bk select:focus{outline:0;border-style:solid;border-color:#16438c;background:#fff}' +
                '.hk-bk .pr{display:grid;grid-template-columns:40px 110px 1.4fr 1.1fr 110px 190px 40px;gap:10px;align-items:center;margin-bottom:8px}' +
                '.hk-bk .ph{font-size:12px;font-weight:700;color:#0b2a5b}' +
                '.hk-bk .x{width:36px;height:36px;border:0;border-radius:6px;background:#dc3545;color:#fff;cursor:pointer}' +
                '.hk-bk .bt{border:1px solid #d9b25f;border-radius:8px;padding:10px 26px;font-weight:700;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}' +
                '.hk-bk .bg{border:1.5px solid #c9a646;border-radius:8px;padding:8px 18px;font-weight:700;cursor:pointer;background:#fff;color:#0b2a5b}' +
                '.hk-bk .ft{display:flex;justify-content:space-between;align-items:center;margin-top:18px;padding-top:14px;border-top:1px solid #efe6c8}' +
                '.hk-bk .tot{font-size:18px;font-weight:800;color:#0b2a5b}' +
                '.hk-bk .bk{display:inline-block;margin-bottom:6px;color:#0b2a5b;cursor:pointer;font-weight:600}' +
                '</style>');
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        legs: function (j) { try { return JSON.parse(j || '[]') || []; } catch (e) { return []; } },

        load: function () {
            Promise.all([
                Espo.Ajax.getRequest('CPackage/' + this.gid),
                Espo.Ajax.getRequest('CPackageLot', {maxSize: 200, where: [{type: 'equals', attribute: 'packageId', value: this.gid}]}),
                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 200, select: 'seats,status,holdExpiry', where: [{type: 'equals', attribute: 'packageId', value: this.gid}, {type: 'in', attribute: 'status', value: ['On Hold', 'Confirmed']}]}),
                Espo.Ajax.getRequest('CTravelAgent', {maxSize: 200, orderBy: 'name', order: 'asc', select: 'name'}),
            ]).then(function (r) {
                this.group = r[0];
                var open = 0, rooms = ['Sharing', 'Quad', 'Triple', 'Double'], pr = {Adult: {}, Child: {}, Infant: {}}, now = Date.now();
                (r[1].list || []).forEach(function (l) {
                    open += parseInt(l.seatsOpened, 10) || 0;
                    rooms.forEach(function (m) {
                        [['Adult', 'adult'], ['Child', 'child']].forEach(function (t) { var v = parseFloat(l[t[1] + m]); if (v > 0 && (pr[t[0]][m] == null || v < pr[t[0]][m])) { pr[t[0]][m] = v; } });
                        var iv = parseFloat(l.infantPrice); if (iv > 0 && (pr.Infant[m] == null || iv < pr.Infant[m])) { pr.Infant[m] = iv; }
                    });
                });
                var booked = 0;
                (r[2].list || []).forEach(function (b) {
                    if (b.status === 'On Hold' && b.holdExpiry && new Date(b.holdExpiry.replace(' ', 'T') + 'Z').getTime() < now) { return; }
                    booked += parseInt(b.seats, 10) || 0;
                });
                this.avail = open - booked;
                this.pr = pr;
                this.agents = r[3].list || [];
                this.draw();
            }.bind(this));
        },

        cost: function (x) { return (this.pr[x.type] || {})[x.room] || 0; },
        split: function (x) {
            var g = this.group, roe = parseFloat(g.roe) || 0, price = this.cost(x), sar = 0, pre = x.type === 'Child' ? 'child' : 'adult', f = function (k) { return parseFloat(g[k]) || 0; };
            if (roe > 0) {
                sar = x.type === 'Infant' ? f('infantVisa') : f(pre + 'Visa') + f(pre + 'Mk' + x.room) + f(pre + 'Md' + x.room) + f(pre + 'MkZiarat') + f(pre + 'MdZiarat');
            }
            var pkr = Math.round((price - sar * roe) * 100) / 100;
            if (pkr < 0) { pkr = 0; sar = Math.round(price / roe * 100) / 100; }
            return {pkr: pkr, sar: Math.round(sar * 100) / 100, price: price};
        },
        both: function (pkr, sar) { var n = function (v) { return Number(v).toLocaleString('en-US', {maximumFractionDigits: 2}); }; return 'PKR ' + n(pkr) + (sar > 0 ? ' + SAR ' + n(sar) : ''); },
        totals: function () { var s = this, r = {pkr: 0, sar: 0, price: 0}; this.pax.forEach(function (x) { var t = s.split(x); r.pkr += t.pkr; r.sar += t.sar; r.price += t.price; }); return r; },
        total: function () { var s = this; return this.pax.reduce(function (a, x) { return a + s.cost(x); }, 0); },

        draw: function () {
            var self = this, e = this.esc.bind(this), g = this.group, pk = function (n) { return 'PKR ' + Number(n).toLocaleString('en-US'); };
            var out = this.legs(g.outbound), all = out.concat(g.groupType === 'Return/Two way' ? this.legs(g.inbound) : []), lowest = Math.min.apply(null, ['Sharing', 'Quad', 'Triple', 'Double'].map(function (m) { return self.pr.Adult[m] || Infinity; }));
            var sector = all.map(function (l) { return e(l.flightCode) + ' ' + e(l.flightNo) + ' ' + e(l.depCode) + '-' + e(l.destCode) + ' ' + e(l.depDate); }).join('<br>');
            var rows = this.pax.map(function (p, i) {
                return '<div class="pr"><div>' + (i + 1) + '</div>' +
                    '<select data-i="' + i + '" data-k="type">' + ['Adult', 'Child', 'Infant'].map(function (t) { return '<option' + (p.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select>' +
                    '<input data-i="' + i + '" data-k="name" placeholder="Passenger name (as on passport)" value="' + e(p.name) + '">' +
                    '<input data-i="' + i + '" data-k="passport" placeholder="Passport #" value="' + e(p.passport) + '">' +
                    '<select data-i="' + i + '" data-k="room">' + ['Sharing', 'Quad', 'Triple', 'Double'].map(function (m) { return '<option' + (p.room === m ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select>' +
                    '<div><b>' + (function () { var t = self.split(p); return self.both(t.pkr, t.sar); })() + '</b></div>' +
                    '<button class="x" data-del="' + i + '"' + (self.pax.length < 2 ? ' disabled' : '') + '>&times;</button></div>';
            }).join('');
            var h = '<span class="bk" data-act="back"><i class="fas fa-arrow-left"></i> Back to Umrah Packages</span><h4>Book Seats</h4>' +
                '<div class="sum"><div><small>Package</small><b>' + e(g.name) + '</b></div><div><small>Airline / PNR</small><b>' + e(g.airlineName || '') + ' / ' + e(g.pnr) + '</b></div><div><small>Available Seats</small><b>' + this.avail + '</b></div><div><small>From (per person)</small><b>' + (isFinite(lowest) ? pk(lowest) : '-') + '</b></div></div>' +
                '<div style="margin:8px 2px 0;color:#0b2a5b;font-size:13px;font-weight:700"><i class="fas fa-kaaba"></i> ' + e(g.makkahHotel) + ' ' + e(g.makkahDistance) + ' &nbsp;|&nbsp; <i class="fas fa-mosque"></i> ' + e(g.madinahHotel) + ' ' + e(g.madinahDistance) + '</div>' +
                '<div style="margin:8px 2px;color:#475569;font-size:12.5px">' + sector + '</div>' +
                '<h4>Agent</h4><div class="card"><label>Travel Agent</label><select data-agent><option value="">Select Agent</option>' + this.agents.map(function (a) { return '<option value="' + a.id + '"' + (a.id === self.agentId ? ' selected' : '') + '>' + e(a.name) + '</option>'; }).join('') + '</select></div>' +
                '<h4>Passengers</h4><div class="card"><div class="pr ph"><div>#</div><div>Type</div><div>Name</div><div>Passport</div><div>Room</div><div>Price</div><div></div></div>' + rows +
                '<button class="bg" data-act="add">+ Add Passenger</button>' +
                '<div class="ft"><div><label style="margin:0 0 4px">Payment Method</label><select data-method style="width:200px">' + ['Cash', 'Bank Transfer', 'Cheque', 'Online', 'Card', 'Other'].map(function (m) { return '<option' + (m === self.method ? ' selected' : '') + '>' + m + '</option>'; }).join('') + '</select></div><div class="tot">Total: ' + (function () { var t = self.totals(); return self.both(t.pkr, t.sar) + ' <small style="font-weight:500;color:#64748b">(= ' + pk(t.price) + ' at ROE ' + (self.group.roe || '-') + ')</small>'; })() + '</div><button class="bt" data-act="reserve">Pay &amp; Generate Invoice</button></div></div>';
            var $r = this.$el.find('.hk-bk').html(h);
            $r.find('[data-act="back"]').on('click', function () { window.location.hash = '#CPackage/live'; });
            $r.find('[data-method]').on('change', function () { self.method = $(this).val(); });
            $r.find('[data-agent]').on('change', function () { self.agentId = $(this).val(); });
            $r.find('[data-k]').on('change input', function () { var i = $(this).data('i'); self.pax[i][$(this).data('k')] = $(this).val(); if ($(this).data('k') === 'type' || $(this).data('k') === 'room') { self.collect(); self.draw(); } });
            $r.find('[data-del]').on('click', function () { self.collect(); self.pax.splice($(this).data('del'), 1); self.draw(); });
            $r.find('[data-act="add"]').on('click', function () {
                self.collect();
                if (self.pax.length >= self.avail) { Espo.Ui.warning('Only ' + self.avail + ' seat(s) available.'); return; }
                self.pax.push({type: 'Adult', name: '', passport: '', room: 'Sharing'}); self.draw();
            });
            $r.find('[data-act="reserve"]').on('click', function () { self.reserve(); });
        },

        collect: function () {
            var self = this;
            this.$el.find('[data-k]').each(function () { self.pax[$(this).data('i')][$(this).data('k')] = $(this).val(); });
        },

        reserve: function () {
            this.collect();
            if (!this.agentId) { Espo.Ui.error('Select an agent.'); return; }
            if (this.pax.some(function (x) { return !this.cost(x); }.bind(this))) { Espo.Ui.error('No price is set for a selected passenger type / room.'); return; }
            if (this.pax.length > this.avail) { Espo.Ui.error('Only ' + this.avail + ' seat(s) available.'); return; }
            for (var i = 0; i < this.pax.length; i++) {
                if (!this.pax[i].name.trim() || !this.pax[i].passport.trim()) { Espo.Ui.error('Passenger ' + (i + 1) + ': name and passport are required.'); return; }
            }
            var agent = this.agents.filter(function (a) { return a.id === this.agentId; }.bind(this))[0];
            Espo.Ui.notify('Processing payment...');
            Espo.Ajax.postRequest('CPackageBooking', {
                agentId: this.agentId, agentName: agent ? agent.name : '', packageId: this.gid, packageName: this.group.name,
                passengers: JSON.stringify(this.pax), seats: this.pax.length, status: 'Confirmed', paymentMethod: this.method,
            }).then(function (b) {
                Espo.Ui.notify(false);
                Espo.Ui.success('Payment received. Invoice ' + b.name);
                window.location.hash = '#CPackageBooking/receipt/id=' + b.id;
            }, function (xhr) {
                Espo.Ui.notify(false);
                var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : '';
                Espo.Ui.error(m || 'Could not complete the booking.');
            });
        },
    });
});
