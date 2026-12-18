define('custom:views/c-package-booking/detail4', ['views/detail'], function (Dep) {

    return Dep.extend({

        SCOPE: 'CPackageBooking',

        setup: function () {
            Dep.prototype.setup.call(this);
            var self = this, id = this.model.id, portal = this.getUser().isPortal();

            this.addMenuItem('buttons', {name: 'receipt', label: 'Invoice', style: 'primary', onClick: function () { window.location.hash = '#CPackageBooking/receipt/id=' + id; }});

            if (!portal) {
                this.addMenuItem('buttons', {name: 'reviewUb', label: 'Review (UB)', style: 'primary', onClick: function () { window.location.hash = '#CPackageBooking/review/id=' + id; }});
            }

            if (!portal) {
                this.addMenuItem('buttons', {name: 'confirmPay', label: 'Payment Received - Confirm', style: 'success', onClick: function () { self.confirmBooking(true); }});
                this.addMenuItem('buttons', {name: 'confirmAcc', label: 'Confirm on Account', style: 'default', onClick: function () { self.confirmBooking(false); }});
            }

            this.addMenuItem('buttons', {name: 'cancelBk', label: 'Cancel Booking (release seats)', style: 'danger', onClick: function () {
                self.confirm('Cancel this booking and release its seats?', function () {
                    var done = function () { Espo.Ui.success('Booking cancelled. Seats released.'); self.model.fetch(); };

                    if (portal) {
                        Espo.Ajax.postRequest('AgentPortal/CancelBooking', {scope: self.SCOPE, id: id}).then(done);
                    } else {
                        self.model.save({status: 'Cancelled'}, {patch: true}).then(done);
                    }
                });
            }});

            this.listenTo(this.model, 'sync change:status change:stage change:paidAmount change:holdExpiry', function () { self.updateActions(); self.drawBanner(); });
        },

        confirmBooking: function (paid) {
            var m = this.model, self = this;

            if (m.get('status') === 'Cancelled' || m.get('status') === 'Expired') { Espo.Ui.warning('This booking is ' + m.get('status') + '. Create a new booking.'); return; }

            var data = {status: 'Confirmed', holdExpiry: null};

            if (paid) {
                data.paidAmount = m.get('totalAmount');
                if (!m.get('paymentMethod') || m.get('paymentMethod') === 'On Account') { data.paymentMethod = 'Bank Transfer'; }
            } else {
                data.paymentMethod = 'On Account';
                data.paidAmount = 0;
            }

            m.save(data, {patch: true}).then(function () { Espo.Ui.success(paid ? 'Payment recorded. Booking confirmed.' : 'Booking confirmed on the agent account.'); self.model.fetch(); });
        },

        updateActions: function () {
            var st = this.model.get('status'), portal = this.getUser().isPortal();
            var open = st === 'On Hold' || st === 'Confirmed';

            if (!portal) {
                /* HKREV182: a reservation (UR) or booking (UB) is confirmed only through the review screen, never with these two buttons */
                var flow = this.model.get('stage') === 'UR' || this.model.get('stage') === 'UB';
                (st === 'On Hold' && !flow) ? this.showHeaderActionItem('confirmPay') : this.hideHeaderActionItem('confirmPay');
                (st === 'On Hold' && !flow) ? this.showHeaderActionItem('confirmAcc') : this.hideHeaderActionItem('confirmAcc');
                (this.model.get('stage') === 'UB' && st === 'On Hold') ? this.showHeaderActionItem('reviewUb') : this.hideHeaderActionItem('reviewUb');
            }

            /* HKSW198: a UR / UB / UV moves only through its own screens, so the old Edit, Remove and Cancel buttons are hidden for agents and office staff (admin keeps them) */
            var inFlow = ['UR', 'UB', 'TV'].indexOf(this.model.get('stage')) >= 0, admin = this.getUser().isAdmin();

            if (inFlow && !admin) {
                ['edit', 'delete', 'remove'].forEach(function (n) { try { this.hideHeaderActionItem(n); } catch (e) {} }.bind(this));
            }

            /* an agent may cancel only while the seats are held; the office can cancel any live booking */
            var can = portal ? st === 'On Hold' : open;

            if (inFlow && portal) { can = false; }

            can ? this.showHeaderActionItem('cancelBk') : this.hideHeaderActionItem('cancelBk');
        },

        afterRender: function () {
            Dep.prototype.afterRender.call(this);
            this.updateActions();
            this.drawBanner();
        },

        onRemove: function () {
            if (this.hkTimer) { clearInterval(this.hkTimer); }
            Dep.prototype.onRemove.call(this);
        },

        pad: function (n) { return (n < 10 ? '0' : '') + n; },

        drawBanner: function () {
            var self = this, m = this.model, st = m.get('status'), pay = m.get('paymentStatus');
            var host = this.$el.find('.hk-hold');

            if (this.hkTimer) { clearInterval(this.hkTimer); this.hkTimer = null; }

            if (!host.length) {
                var rec = this.$el.find('.record').first();
                if (!rec.length) { return; }
                rec.before('<div class="hk-hold"></div>');
                host = this.$el.find('.hk-hold');
            }

            var css = '<style>.hk-hold{margin:0 0 12px}.hk-hold .hb{display:flex;align-items:center;gap:16px;flex-wrap:wrap;padding:14px 18px;border-radius:12px;border:1px solid;border-left-width:6px}' +
                '.hk-hold .hb b{font-size:15px}.hk-hold .hb small{display:block;margin-top:2px;opacity:.85}' +
                '.hk-hold .tm{margin-left:auto;font-size:26px;font-weight:800;letter-spacing:1px;font-variant-numeric:tabular-nums}' +
                '.hk-hold .w{background:#fff7e6;border-color:#d98a00;color:#8a5a00}.hk-hold .g{background:#eaf7ef;border-color:#1b8a5a;color:#14663f}.hk-hold .r{background:#fde8e8;border-color:#c62828;color:#8e1b1b}</style>';

            if (st === 'On Hold' && m.get('holdExpiry')) {
                var end = new Date(String(m.get('holdExpiry')).replace(' ', 'T') + 'Z').getTime();
                var local = new Date(end).toLocaleString('en-GB', {timeZone: 'Asia/Karachi', hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short'});

                host.html(css + '<div class="hb w"><span class="fas fa-hourglass-half" style="font-size:22px"></span><div><b>Seats are on hold - payment pending</b>' +
                    '<small>Pay before ' + local + ' or the seats are released automatically and anyone else can book them.</small></div><div class="tm" data-tm>--:--:--</div></div>');

                var tick = function () {
                    var left = Math.max(0, Math.floor((end - Date.now()) / 1000));
                    var h = Math.floor(left / 3600), mi = Math.floor(left % 3600 / 60), s = left % 60;

                    host.find('[data-tm]').text(self.pad(h) + ':' + self.pad(mi) + ':' + self.pad(s));

                    if (left <= 0) {
                        clearInterval(self.hkTimer);
                        self.hkTimer = null;
                        $.getJSON('?entryPoint=runJobs').always(function () { self.model.fetch(); });
                    }
                };

                tick();
                this.hkTimer = setInterval(tick, 1000);
            } else if (st === 'Expired') {
                host.html(css + '<div class="hb r"><span class="fas fa-ban" style="font-size:22px"></span><div><b>Hold expired - seats released</b><small>The payment was not received in time. Create a new booking if seats are still available.</small></div></div>');
            } else if (st === 'Confirmed') {
                host.html(css + '<div class="hb g"><span class="fas fa-check-circle" style="font-size:22px"></span><div><b>Booking confirmed' + (pay ? ' - ' + pay : '') + '</b></div></div>');
            } else if (st === 'Cancelled') {
                host.html(css + '<div class="hb r"><span class="fas fa-times-circle" style="font-size:22px"></span><div><b>Booking cancelled</b><small>The seats were released.</small></div></div>');
            } else {
                host.empty();
            }
        },
    });
});
