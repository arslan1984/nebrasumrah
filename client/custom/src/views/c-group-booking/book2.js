define('custom:views/c-group-booking/book2', ['custom:hk-pax3', 'view'], function (X, Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-bk"></div>',

        setup: function () {
            this.gid = this.options.id;
            this.pax = [this.blank()];
            this.agentId = '';
        },

        afterRender: function () {
            this.css();
            this.load();
        },

        blank: function () { return {type: 'Adult', givenName: '', surname: '', passport: '', expiryTxt: '', expiry: '', meal: 'No', sex: '', dob: '', dobTxt: ''}; },

        css: function () {
            X.css();
            if ($('#hk-bk-css').length) { return; }
            $('head').append('<style id="hk-bk-css">' +
                '.hk-bk{padding:4px 2px 40px;color:#1f2937;max-width:1250px}' +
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
                '.hk-bk .pr{display:grid;grid-template-columns:40px 130px 1.5fr 1.2fr 100px 120px 40px;gap:10px;align-items:center;margin-bottom:8px}' +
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
                Espo.Ajax.getRequest('CAirGroup/' + this.gid),
                Espo.Ajax.getRequest('CSeatLot', {maxSize: 200, where: [{type: 'equals', attribute: 'groupId', value: this.gid}]}),
                Espo.Ajax.getRequest('CGroupBooking', {maxSize: 200, select: 'seats,status', where: [{type: 'equals', attribute: 'groupId', value: this.gid}, {type: 'in', attribute: 'status', value: ['On Hold', 'Confirmed']}]}),
                Espo.Ajax.getRequest('CTravelAgent', {maxSize: 200, orderBy: 'name', order: 'asc', select: 'name'}),
            ]).then(function (r) {
                this.group = r[0];
                var open = 0, best = null;
                (r[1].list || []).forEach(function (l) { open += parseInt(l.seatsOpened, 10) || 0; if (!best || (+l.adultPrice) < (+best.adultPrice)) { best = l; } });
                var booked = 0;
                (r[2].list || []).forEach(function (b) { booked += parseInt(b.seats, 10) || 0; });
                this.avail = open - booked;
                var a = best ? +best.adultPrice : 0;
                this.price = {Adult: a, Child: best && best.childPrice !== null ? +best.childPrice : a, Infant: best && best.infantPrice !== null ? +best.infantPrice : a};
                this.agents = r[3].list || [];
                this.draw();
            }.bind(this));
        },

        total: function () { var p = this.price; return this.pax.reduce(function (a, x) { return a + (p[x.type] || 0); }, 0); },

        draw: function () {
            var self = this, e = this.esc.bind(this), g = this.group, pk = function (n) { return 'PKR ' + Number(n).toLocaleString('en-US'); };
            var out = this.legs(g.outbound), all = out.concat(g.groupType === 'Return/Two way' ? this.legs(g.inbound) : []);
            var sector = all.map(function (l) { return e(l.flightCode) + ' ' + e(l.flightNo) + ' ' + e(l.depCode) + '-' + e(l.destCode) + ' ' + e(l.depDate); }).join('<br>');
            var rows = this.pax.map(function (p, i) {
                var d = function (k, lbl, ph, extra) { return '<div><span class="hkp-lbl">' + lbl + '</span><input data-i="' + i + '" data-k="' + k + '" placeholder="' + ph + '" value="' + e(p[k]) + '" ' + (extra || '') + '></div>'; };
                return '<div class="hkp-card"><div class="hkp-g1"><div style="padding-top:22px;font-weight:700">' + (i + 1) + '</div>' +
                    d('givenName', 'Given Name', 'GIVEN NAME (AS ON PASSPORT)') + d('surname', 'Surname', 'SURNAME (AS ON PASSPORT)') + d('passport', 'Passport #', 'PASSPORT #', 'maxlength="9"') +
                    '<div><span class="hkp-lbl">Date of Birth</span><input data-i="' + i + '" data-k="dobTxt" placeholder="DD-MM-YYYY" maxlength="10" value="' + e(p.dobTxt) + '"><div style="font-size:11px;color:#64748b;margin-top:2px">' + e(X.longDate(X.parseDate(p.dobTxt))) + '</div></div>' +
                    '<div><span class="hkp-lbl">Passport Expiry</span><input data-i="' + i + '" data-k="expiryTxt" placeholder="DD-MM-YYYY" maxlength="10" value="' + e(p.expiryTxt) + '"><div style="font-size:11px;color:#64748b;margin-top:2px">' + e(X.longDate(X.parseDate(p.expiryTxt))) + '</div></div>' +
                    '<div><span class="hkp-lbl">Type</span><select data-i="' + i + '" data-k="type">' + ['Adult', 'Child', 'Infant'].map(function (t) { return '<option' + (p.type === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
                    '<div><span class="hkp-lbl">Gender</span><select data-i="' + i + '" data-k="sex"><option value="">Select</option><option value="M"' + (p.sex === 'M' ? ' selected' : '') + '>Male</option><option value="F"' + (p.sex === 'F' ? ' selected' : '') + '>Female</option></select></div></div>' +
                    '<div class="hkp-g2"><div></div><div><span class="hkp-lbl">Meal</span><select data-i="' + i + '" data-k="meal"><option' + (p.meal === 'No' ? ' selected' : '') + '>No</option><option' + (p.meal === 'Yes' ? ' selected' : '') + '>Yes</option></select></div><div></div>' +
                    '<div><span class="hkp-lbl">Price</span><b>' + pk(self.price[p.type] || 0) + '</b></div>' +
                    '<button type="button" class="hkp-scan" data-scan="' + i + '"><i class="fas fa-camera"></i> Scan passport</button>' +
                    '<button class="x" data-del="' + i + '"' + (self.pax.length < 2 ? ' disabled' : '') + '>&times;</button></div>' +
                    '<input type="file" accept="image/*" multiple data-file="' + i + '" style="display:none"></div>';
            }).join('');
            var h = '<span class="bk" data-act="back"><i class="fas fa-arrow-left"></i> Back to Groups</span><h4>Book Seats</h4>' +
                '<div class="sum"><div><small>PNR</small><b>' + e(g.pnr) + '</b></div><div><small>Sector</small><b>' + e(g.route || '') + '</b></div><div><small>Available Seats</small><b>' + this.avail + '</b></div><div><small>Adult / Child / Infant</small><b>' + pk(this.price.Adult).replace('PKR ', '') + ' / ' + pk(this.price.Child).replace('PKR ', '') + ' / ' + pk(this.price.Infant).replace('PKR ', '') + '</b></div></div>' +
                '<div style="margin:8px 2px;color:#475569;font-size:12.5px">' + sector + '</div>' +
                '<h4>Agent</h4><div class="card"><label>Travel Agent</label><select data-agent><option value="">Select Agent</option>' + this.agents.map(function (a) { return '<option value="' + a.id + '"' + (a.id === self.agentId ? ' selected' : '') + '>' + e(a.name) + '</option>'; }).join('') + '</select></div>' +
                '<h4>Passengers</h4><div class="card">' + rows +
                '<button class="bg" data-act="add">+ Add Passenger</button> <button class="bg" data-act="scanall" style="margin-left:8px"><i class="fas fa-camera"></i> Scan Multiple Passports</button><input type="file" accept="image/*" multiple data-fileall style="display:none">' +
                '<div class="ft"><div class="tot">Total: ' + pk(this.total()) + '</div><button class="bt" data-act="reserve">Reserve Seats</button></div></div>';
            var $r = this.$el.find('.hk-bk').html(h);
            $r.find('[data-act="back"]').on('click', function () { window.location.hash = '#CAirGroup/list/primaryFilter=opened'; });
            $r.find('[data-agent]').on('change', function () { self.agentId = $(this).val(); });
            $r.find('input[data-k]').on('input', function () {
                var k = $(this).data('k'), v = this.value, p = self.pax[$(this).data('i')], pos = this.selectionStart;
                if (k === 'expiryTxt' || k === 'dobTxt') { v = X.maskDate(v); } else if (k === 'passport') { v = v.toUpperCase().replace(/[^A-Z0-9]/g, ''); } else { v = v.toUpperCase(); }
                if (v !== this.value) { this.value = v; try { this.setSelectionRange(pos, pos); } catch (x) {} }
                p[k] = v; $(this).removeClass('hk-bad');
                if (k === 'expiryTxt' || k === 'dobTxt') { $(this).next().text(X.longDate(X.parseDate(v))); }
                if (k === 'dobTxt') { var iso = X.parseDate(v), ty = iso && X.typeFromDob(iso, self.ref()); if (ty) { p.type = ty; $(this).closest('.hkp-g1').find('select[data-k="type"]').val(ty); } }
            });
            $r.find('select[data-k]').on('change', function () { var i = $(this).data('i'), k = $(this).data('k'); self.collect(); self.pax[i][k] = $(this).val(); if (k === 'type') { self.draw(); } });
            $r.find('[data-del]').on('click', function () { self.collect(); self.pax.splice($(this).data('del'), 1); self.draw(); });
            $r.find('[data-scan]').on('click', function () { $r.find('[data-file="' + $(this).data('scan') + '"]').trigger('click'); });
            $r.find('[data-file]').on('change', function () { var f = this.files && this.files.length ? Array.prototype.slice.call(this.files) : null, i = $(this).data('file'); this.value = ''; if (f) { self.scan(i, f); } });
            $r.find('[data-act="scanall"]').on('click', function () { $r.find('[data-fileall]').trigger('click'); });
            $r.find('[data-fileall]').on('change', function () { var f = this.files && this.files.length ? Array.prototype.slice.call(this.files) : null; this.value = ''; if (f) { self.scan('auto', f); } });
            $r.find('[data-act="add"]').on('click', function () {
                self.collect();
                if (self.pax.length >= self.avail) { Espo.Ui.warning('Only ' + self.avail + ' seat(s) available.'); return; }
                self.pax.push(self.blank()); self.draw();
            });
            $r.find('[data-act="reserve"]').on('click', function () { self.reserve(); });
        },

        collect: function () {
            var self = this;
            this.$el.find('[data-k]').each(function () { self.pax[$(this).data('i')][$(this).data('k')] = $(this).val(); });
            this.pax.forEach(function (p) { p.expiry = X.parseDate(p.expiryTxt) || ''; p.dob = X.parseDate(p.dobTxt) || ''; p.name = ((p.givenName || '') + ' ' + (p.surname || '')).trim(); });
        },

        ref: function () { var d = ''; try { var o = this.legs(this.group.outbound)[0]; d = (o && o.depDate) ? String(o.depDate).slice(0, 10) : ''; } catch (x) {} return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : new Date().toISOString().slice(0, 10); },

        scan: function (i, files) {
            var self = this;
            this.collect();
            if (i === 'auto') {
                var empty = -1;
                this.pax.forEach(function (p, n) { if (empty < 0 && !p.passport && !p.surname && !p.givenName) { empty = n; } });
                i = empty >= 0 ? empty : this.pax.length;
            }
            Espo.Ui.notify('Reading ' + files.length + ' passport photo' + (files.length > 1 ? 's' : '') + '…');
            X.scan(files).then(function (list) {
                Espo.Ui.notify(false);
                var skipped = 0;
                list.forEach(function (d, n) {
                    var idx = i + n;
                    if (idx >= self.pax.length) {
                        if (self.pax.length >= self.avail) { skipped++; return; }
                        self.pax.push(self.blank());
                    }
                    var p = self.pax[idx], ty = X.typeFromDob(d.dob, self.ref());
                    p.givenName = d.givenName; p.surname = d.surname; p.passport = d.passport; p.expiry = d.expiry; p.expiryTxt = X.isoToTyped(d.expiry); p.sex = d.sex; p.dob = d.dob; p.dobTxt = X.isoToTyped(d.dob);
                    if (ty) { p.type = ty; }
                });
                self.draw();
                var read = list.length - skipped;
                X.info(read > 1 ? read + ' passports read' : 'Passport read', 'The details were read from the passport' + (read > 1 ? 's, one passenger each,' : '') + ' and checked with their security digits. Type and gender were set from the passport. Please compare the names with the passport before reserving.' + (skipped ? ' ' + skipped + ' passport(s) were not added because no more seats are available.' : '') + (list.failed ? ' ' + list.failed + ' photo(s) could not be read.' : ''));
            }, function (err) {
                Espo.Ui.notify(false);
                X.info('Passport not read', err && err.message ? err.message : 'Could not read this image. Please try a clearer photo.');
            });
        },

        restart: function () { this.pax = [this.blank()]; this.agentId = ''; this.draw(); },

        reserve: function () {
            this.collect();
            var self = this, errs = [], today = new Date().toISOString().slice(0, 10), dep = '';
            try { var o = this.legs(this.group.outbound)[0]; dep = (o && o.depDate) ? String(o.depDate).slice(0, 10) : ''; } catch (x) {}
            if (!this.agentId) { errs.push({i: -1, field: 'agent', where: 'Travel Agent', msg: 'Select the travel agent.'}); }
            if (this.pax.length > this.avail) { errs.push({i: -1, field: 'seats', where: 'Seats', msg: 'Only ' + this.avail + ' seat(s) are available; remove passengers.'}); }
            errs = errs.concat(X.validate(this.pax, {departure: dep, today: today, refDate: this.ref()}));
            if (errs.length) {
                X.markErrors(this.$el, errs);
                X.errorPopup(errs, function () { X.markErrors(self.$el, errs); }, function () { self.restart(); });
                return;
            }
            var agent = this.agents.filter(function (a) { return a.id === this.agentId; }.bind(this))[0];
            Espo.Ui.notify('Reserving...');
            Espo.Ajax.postRequest('CGroupBooking', {
                agentId: this.agentId, agentName: agent ? agent.name : '', groupId: this.gid, groupName: this.group.name,
                passengers: JSON.stringify(this.pax.map(function (p) { return {type: p.type, name: p.name, givenName: p.givenName, surname: p.surname, passport: p.passport, passportExpiry: p.expiry, meal: p.meal, sex: p.sex, dob: p.dob}; })), seats: this.pax.length,
            }).then(function (b) {
                Espo.Ui.notify(false);
                Espo.Ui.success('Seats reserved. Booking ID ' + b.name);
                window.location.hash = '#CGroupBooking/receipt/id=' + b.id;
            }, function (xhr) {
                Espo.Ui.notify(false);
                var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : '';
                Espo.Ui.error(m || 'Could not reserve seats.');
            });
        },
    });
});
