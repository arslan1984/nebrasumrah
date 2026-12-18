define('custom:views/c-package/popen1', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-os"></div>',

        setup: function () {
            this.gid = this.options.id;
            this.group = null;
            this.lots = [];
            this.file = null;
        },

        afterRender: function () {
            this.css();
            this.load();
        },

        css: function () {
            if ($('#hk-os-css').length) { return; }
            $('head').append('<style id="hk-os-css">' +
                '.hk-os{padding:6px 4px 40px;color:#1f2937}' +
                '.hk-os h4{margin:22px 0 10px;font-weight:700;color:#0b2a5b;font-size:19px;display:flex;align-items:center;gap:10px}' +
                '.hk-os h4:before{content:"";width:5px;height:22px;border-radius:3px;background:linear-gradient(#f3d98b,#b8862d)}' +
                '.hk-os table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(11,42,91,.1);border:1px solid #e6dcc0}' +
                '.hk-os th{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-size:12px;font-weight:600;padding:11px 10px;text-align:left;border-bottom:3px solid #d9b25f}' +
                '.hk-os td{padding:11px 10px;font-size:13px;border-bottom:1px solid #f0ead7;vertical-align:middle}' +
                '.hk-os tr:last-child td{border-bottom:0}' +
                '.hk-os .nd{padding:14px 10px;color:#6b7280}' +
                '.hk-os .card{background:#fff;border:1px solid #e6dcc0;border-radius:12px;padding:20px 24px 8px;box-shadow:0 2px 10px rgba(11,42,91,.08)}' +
                '.hk-os .fg{display:grid;grid-template-columns:1fr 1fr;gap:6px 28px}' +
                '.hk-os .fg label{display:block;margin:12px 0 5px;font-weight:600;color:#0b2a5b;font-size:13px}' +
                '.hk-os .fg input,.hk-os .fg select{width:100%;height:42px;border:1px dashed #c9a646;border-radius:8px;padding:0 12px;background:#fbfaf5;font-size:14px}' +
                '.hk-os .fg input:focus,.hk-os .fg select:focus{outline:0;border-style:solid;border-color:#16438c;background:#fff}' +
                '.hk-os .fg input[type=file]{padding:8px 10px;height:auto}' +
                '.hk-os .fg .rd{color:#c0392b;font-weight:400}' +
                '.hk-os h5{margin:22px 0 0;font-size:17px;font-weight:700;color:#0b2a5b;text-decoration:underline;text-decoration-color:#d9b25f;text-underline-offset:5px}' +
                '.hk-os .ft{display:flex;justify-content:flex-end;gap:12px;border-top:1px solid #efe6c8;margin-top:22px;padding:16px 0}' +
                '.hk-os .b{border:0;border-radius:8px;padding:10px 26px;font-weight:700;cursor:pointer}' +
                '.hk-os .bs{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f}' +
                '.hk-os .br{background:#f47b20;color:#fff;border:0}' +
                '.hk-os .bd{background:#fff;color:#b3261e;border:1px solid #e0b4b0;border-radius:6px;padding:3px 10px;font-size:12px;cursor:pointer}' +
                '.hk-os .fl{display:inline-block;padding:2px 10px;border-radius:12px;font-size:11px;font-weight:700}' +
                '.hk-os .fy{background:#fbf3dc;color:#8a6410;border:1px solid #e6cf8f}.hk-os .fn{background:#eef1f6;color:#4b5563}' +
                '.hk-os .ed{background:#fff;color:#0b2a5b;border:1px solid #c9d6ee;border-radius:6px;padding:3px 9px;font-size:12px;cursor:pointer;margin-right:4px}.hk-os .fr{background:#d64545;color:#fff}' +
                '.hk-os .bk{display:inline-block;margin-bottom:6px;color:#0b2a5b;cursor:pointer;font-weight:600}' +
                '</style>');
        },

        load: function () {
            Promise.all([
                Espo.Ajax.getRequest('CPackage/' + this.gid),
                Espo.Ajax.getRequest('CPackageLot', {maxSize: 200, orderBy: 'createdAt', order: 'asc', where: [{type: 'equals', attribute: 'packageId', value: this.gid}]}),
            ]).then(function (r) {
                this.group = r[0];
                this.lots = r[1].list || [];
                this.draw();
            }.bind(this));
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },

        legs: function (json) { try { return JSON.parse(json || '[]') || []; } catch (e) { return []; } },

        fmtDate: function (d, y) {
            if (!d) { return ''; }
            var p = d.split('-'); var m = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
            return p[2] + ' ' + m[parseInt(p[1], 10) - 1] + (y ? ' ' + p[0] : '');
        },

        draw: function () {
            var g = this.group, self = this, e = this.esc.bind(this);
            var all = this.legs(g.outbound).concat(g.groupType === 'Return/Two way' ? this.legs(g.inbound) : []);
            var sector = all.map(function (l) {
                return '<div>' + e(l.flightCode) + ' ' + e(l.flightNo) + ' &nbsp; ' + e(self.fmtDate(l.depDate)) + ' &nbsp; ' + e(l.depCode) + '-' + e(l.destCode) + ' &nbsp; ' + e(l.depTime) + '-' + e(l.arrTime) + '</div>';
            }).join('');
            var stay = [g.makkahNights ? 'Makkah ' + g.makkahNights + 'N' : '', g.madinahNights ? 'Madinah ' + g.madinahNights + 'N' : '', g.makkahNights2 ? 'Makkah ' + g.makkahNights2 + 'N' : ''].filter(Boolean).join(' / ');
            var bag = all.map(function (l) { return '<div>' + e(l.baggage) + '-KG</div>'; }).join('');
            var first = this.legs(g.outbound)[0] || {}, lastLeg = all[all.length - 1] || {};
            var total = parseInt(g.totalSeats, 10) || 0;
            var opened = this.lots.reduce(function (a, x) { return a + (parseInt(x.seatsOpened, 10) || 0); }, 0);
            var booked = 0;
            var unopened = total - opened;
            this.unopened = unopened;

            var pk = function (n) { return n === null || n === undefined || n === '' ? '' : '<b>PKR</b> ' + Number(n).toLocaleString('en-US'); };
            var rows = this.lots.length ? this.lots.map(function (x, i) {
                var n = String(x.seatsOpened).length < 2 ? '0' + x.seatsOpened : x.seatsOpened;
                return '<tr><td>' + (i + 1) + '</td><td>' + n + '</td><td>' + e(x.seatsOpened) + '</td><td>' + pk(x.adultSharing) + '</td><td>' + pk(x.adultQuad) + '</td><td>' + pk(x.adultTriple) + '</td><td>' + pk(x.adultDouble) + '</td><td><small>' + [x.childSharing, x.childQuad, x.childTriple, x.childDouble].map(function (v) { return v === null || v === undefined ? '-' : Number(v).toLocaleString('en-US'); }).join(' / ') + '</small></td><td>' + pk(x.infantPrice) + '</td>' +
                    '<td><span class="fl ' + (x.isFlashSale ? 'fy">Yes' : 'fr">No') + '</span></td><td><button class="ed" data-edit="' + x.id + '" title="Edit"><i class="fas fa-pen"></i></button><button class="bd" data-del="' + x.id + '" title="Delete"><i class="fas fa-trash"></i></button></td></tr>';
            }).join('') : '<tr><td class="nd" colspan="11">No Data Found</td></tr>';

            var h = '<span class="bk" data-act="back"><i class="fas fa-arrow-left"></i> Back to Packages</span>' +
                '<h4>Package Summary</h4>' +
                '<table><tr><th>Airline PNR</th><th>Stay</th><th>Sector Information</th><th>Baggage</th><th>Dep Date</th><th>Arrival Date</th><th>Total Seats</th><th>Total Opened Seats</th><th>Total Booked Seats</th><th>Un-Opened Seats</th><th>Un booked Seats</th></tr>' +
                '<tr><td><b>' + e(g.pnr) + '</b></td><td>' + stay + '</td><td>' + sector + '</td><td>' + bag + '</td><td>' + e(self.fmtDate(first.depDate, 1)) + '</td><td>' + e(self.fmtDate(lastLeg.arrDate, 1)) + '</td><td>' + total + '</td><td>' + opened + '</td><td>' + booked + '</td><td>' + unopened + '</td><td>' + (total - booked) + '</td></tr></table>' +
                '<h4>Opened Seats Detail</h4>' +
                '<table><tr><th>Sr#</th><th>Seats Opened</th><th>Bal Seats</th><th>Adult Sharing</th><th>Adult Quad</th><th>Adult Triple</th><th>Adult Double</th><th>Child (S / Q / T / D)</th><th>Infants Price</th><th>Is Flash Sale</th><th>Action</th></tr>' + rows + '</table>' +
                '<h4>' + (this.editId ? 'Edit Open Seats' : 'Enter Open Seats') + '</h4><div class="card"><div class="fg">' +
                '<div><label>No. of Seats</label><input type="number" min="0" data-f="seats" placeholder="Enter No. of Seats"></div>' +
                '<div><label>Adult Sharing Price</label><input type="number" min="0" data-f="aS" placeholder="Enter Adult Sharing Price"></div>' +
                '<div><label>Adult Quad Price</label><input type="number" min="0" data-f="aQ" placeholder="Enter Adult Quad Price"></div>' +
                '<div><label>Adult Quint Price</label><input type="number" min="0" data-f="aQn" placeholder="Enter Adult Quint Price (optional)"></div>' +
                '<div><label>Adult Triple Price</label><input type="number" min="0" data-f="aT" placeholder="Enter Adult Triple Price"></div>' +
                '<div><label>Adult Double Price</label><input type="number" min="0" data-f="aD" placeholder="Enter Adult Double Price"></div>' +
                '<div><label>Child Sharing Price</label><input type="number" min="0" data-f="cS" placeholder="Enter Child Sharing Price"></div>' +
                '<div><label>Child Quad Price</label><input type="number" min="0" data-f="cQ" placeholder="Enter Child Quad Price"></div>' +
                '<div><label>Child Quint Price</label><input type="number" min="0" data-f="cQn" placeholder="Enter Child Quint Price (optional)"></div>' +
                '<div><label>Child Triple Price</label><input type="number" min="0" data-f="cT" placeholder="Enter Child Triple Price"></div>' +
                '<div><label>Child Double Price</label><input type="number" min="0" data-f="cD" placeholder="Enter Child Double Price"></div>' +
                '<div><label>Infants Price</label><input type="number" min="0" data-f="infant" placeholder="Enter Infants Price"></div>' +
                '<div><label>Is Flash Sale</label><select data-f="flash"><option>No</option><option>Yes</option></select></div>' +
                '<div><label>Front Page Image: <span class="rd">( WidthXHeight 490X290 )</span></label><input type="file" accept="image/*" data-f="img"></div>' +
                '</div><h5>Child Policy:</h5><div class="fg">' +
                '<div><label>Minimum Adult Seat Required</label><input type="number" min="0" data-f="minAdult" placeholder="Enter Minimum Adult Seat Required"></div>' +
                '<div><label>Note</label><input data-f="note" placeholder="Enter Policy Note"></div></div>' +
                '<div class="ft"><button class="b br" data-act="reset">Reset</button><button class="b bs" data-act="save">Save</button></div></div>';

            this.$el.find('.hk-os').html(h);
            var $r = this.$el.find('.hk-os');
            if (!this.editId) { this.prefill(); }
            $r.find('[data-act="back"]').on('click', function () { window.location.hash = '#CPackage'; });
            $r.find('[data-act="reset"]').on('click', function () { self.editId = null; self.draw(); });
            $r.find('[data-act="save"]').on('click', function () { self.save(); });
            $r.find('[data-edit]').on('click', function () { self.startEdit($(this).data('edit')); });
            $r.find('[data-del]').on('click', function () { self.del($(this).data('del')); });
            $r.find('[data-f="img"]').on('change', function () { self.file = this.files && this.files[0] ? this.files[0] : null; });
        },

        prefill: function () {
            var g = this.group, f = function (k, v) { this.$el.find('[data-f="' + k + '"]').val(v ? Math.round(v) : ''); }.bind(this);
            f('aS', g.adultTotalSharing); f('aQ', g.adultTotalQuad); f('aQn', g.adultTotalQuint); f('aT', g.adultTotalTriple); f('aD', g.adultTotalDouble);
            f('cS', g.childTotalSharing); f('cQ', g.childTotalQuad); f('cQn', g.childTotalQuint); f('cT', g.childTotalTriple); f('cD', g.childTotalDouble);
            f('infant', (parseFloat(g.infantTicket) || 0) + (parseFloat(g.infantVisa) || 0));
        },

        startEdit: function (id) {
            var x = this.lots.filter(function (l) { return l.id === id; })[0];
            if (!x) { return; }
            this.editId = id; this.editImg = x.frontImageId || null;
            this.file = null;
            this.draw();
            var f = function (k, v) { this.$el.find('[data-f="' + k + '"]').val(v === null || v === undefined ? '' : v); }.bind(this);
            f('seats', x.seatsOpened); f('aS', x.adultSharing); f('aQ', x.adultQuad); f('aQn', x.adultQuint); f('cQn', x.childQuint); f('aT', x.adultTriple); f('aD', x.adultDouble); f('cS', x.childSharing); f('cQ', x.childQuad); f('cT', x.childTriple); f('cD', x.childDouble); f('infant', x.infantPrice);
            f('flash', x.isFlashSale ? 'Yes' : 'No'); f('minAdult', x.minAdultSeat); f('note', x.policyNote);
            window.scrollTo(0, document.body.scrollHeight);
        },

        v: function (k) { return (this.$el.find('[data-f="' + k + '"]').val() || '').trim(); },

        save: function () {
            var self = this, seats = parseInt(this.v('seats'), 10) || 0;
            if (seats < 1) { Espo.Ui.error('Enter No. of Seats'); return; }
            var own = 0; var cur = this.editId; if (cur) { var ol = this.lots.filter(function (l) { return l.id === cur; })[0]; own = ol ? (parseInt(ol.seatsOpened, 10) || 0) : 0; }
            if (seats > this.unopened + own) { Espo.Ui.error('Only ' + (this.unopened + own) + ' un-opened seat(s) left'); return; }
            if (!this.v('aS') || !this.v('aQ') || !this.v('aT') || !this.v('aD')) { Espo.Ui.error('Enter all four Adult prices'); return; }
            var data = {
                name: (this.group.name || 'Package') + ' - ' + seats + ' seats',
                packageId: this.gid, packageName: this.group.name,
                seatsOpened: seats,
                adultSharing: parseFloat(this.v('aS')) || 0, adultQuad: parseFloat(this.v('aQ')) || 0, adultQuint: this.v('aQn') ? parseFloat(this.v('aQn')) : null, childQuint: this.v('cQn') ? parseFloat(this.v('cQn')) : null, adultTriple: parseFloat(this.v('aT')) || 0, adultDouble: parseFloat(this.v('aD')) || 0,
                childSharing: this.v('cS') ? parseFloat(this.v('cS')) : null, childQuad: this.v('cQ') ? parseFloat(this.v('cQ')) : null, childTriple: this.v('cT') ? parseFloat(this.v('cT')) : null, childDouble: this.v('cD') ? parseFloat(this.v('cD')) : null,
                infantPrice: this.v('infant') ? parseFloat(this.v('infant')) : null,
                isFlashSale: this.v('flash') === 'Yes',
                minAdultSeat: this.v('minAdult') ? parseInt(this.v('minAdult'), 10) : null,
                policyNote: this.v('note') || null,
            };
            var upload = function () {
                if (!self.file) { return Promise.resolve(); }
                return new Promise(function (res, rej) {
                    var fr = new FileReader();
                    fr.onload = function () {
                        Espo.Ajax.postRequest('Attachment', {name: self.file.name, type: self.file.type, role: 'Attachment', relatedType: 'CPackageLot', field: 'frontImage', file: fr.result})
                            .then(function (a) { data.frontImageId = a.id; data.frontImageName = a.name; res(); }, rej);
                    };
                    fr.onerror = rej;
                    fr.readAsDataURL(self.file);
                });
            };
            Espo.Ui.notify('Saving...');
            upload().then(function () {
                return cur ? Espo.Ajax.putRequest('CPackageLot/' + cur, data) : Espo.Ajax.postRequest('CPackageLot', data);
            }).then(function () {
                return Espo.Ajax.putRequest('CPackage/' + self.gid, {status: 'Opened'});
            }).then(function () {
                self.file = null; self.editId = null;
                Espo.Ui.success(cur ? 'Seats updated.' : 'Seats opened.');
                self.load();
            }, function () { Espo.Ui.error('Could not save'); });
        },

        del: function (id) {
            var self = this;
            Espo.Ui.confirm('Delete this opened seats entry?', {confirmText: 'Delete', cancelText: 'Cancel'}, function () {
                Espo.Ajax.deleteRequest('CPackageLot/' + id).then(function () {
                    var left = self.lots.filter(function (x) { return x.id !== id; }).length;
                    var p = left ? Promise.resolve() : Espo.Ajax.putRequest('CPackage/' + self.gid, {status: 'Unopened'});
                    p.then(function () { Espo.Ui.success('Deleted'); self.load(); });
                });
            });
        },
    });
});
