define('custom:views/c-package/panels/sales1', ['views/record/panels/side'], (Dep) => {

    const esc = (v) => String(v === null || v === undefined ? '' : v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const num = (v) => Number(v || 0).toLocaleString('en-US', {maximumFractionDigits: 0});

    /** Office view of a package / group: seats booked, held and left, money paid and due, and who holds the seats. */
    return class extends Dep {

        init() {
            this.templateContent = '<div class="hk-sales"></div>';
            super.init();
        }

        afterRender() {
            super.afterRender();

            if (this.getUser().isPortal()) {
                this.$el.closest('.panel').hide();
                return;
            }

            this.load();
            this.timer = setInterval(() => this.load(), 30000);
        }

        onRemove() {
            clearInterval(this.timer);
            super.onRemove();
        }

        load() {
            const isPkg = this.model.entityType === 'CPackage';
            const scope = isPkg ? 'CPackageBooking' : 'CGroupBooking';
            const key = isPkg ? 'packageId' : 'groupId';

            if (!this.model.id) {
                return;
            }

            Espo.Ajax.getRequest(scope, {maxSize: 200, orderBy: 'createdAt', order: 'desc', where: [{type: 'equals', attribute: key, value: this.model.id}]})
                .then(r => this.draw(r.list || []))
                .catch(x => { if (x) { x.errorIsHandled = true; } });
        }

        draw(list) {
            const now = Date.now();
            let booked = 0, held = 0, paid = 0, total = 0;
            const live = [];

            list.forEach(b => {
                const hold = b.status === 'On Hold';
                const expired = hold && b.holdExpiry && new Date(String(b.holdExpiry).replace(' ', 'T') + 'Z').getTime() < now;

                if ((b.status === 'Confirmed' || hold) && !expired) {
                    booked += +b.seats || 0;
                    held += hold ? (+b.seats || 0) : 0;
                    total += +b.totalAmount || 0;
                    paid += +b.paidAmount || 0;
                    live.push(b);
                }
            });

            const seats = parseInt(this.model.get('totalSeats'), 10) || 0;
            const cell = (l, v, c) => '<div class="c"><small>' + l + '</small><b' + (c ? ' style="color:' + c + '"' : '') + '>' + v + '</b></div>';
            const rows = live.map(b => {
                const hold = b.status === 'On Hold';
                let t = '';

                if (hold && b.holdExpiry) {
                    const left = Math.max(0, Math.floor((new Date(String(b.holdExpiry).replace(' ', 'T') + 'Z').getTime() - now) / 60000));
                    t = '<br><small style="color:#c2410c">' + Math.floor(left / 60) + 'h ' + (left % 60) + 'm left</small>';
                }

                return '<tr><td><a href="#' + (this.model.entityType === 'CPackage' ? 'CPackageBooking' : 'CGroupBooking') + '/view/' + b.id + '">' + esc(b.name) + '</a><br><small>' + esc(b.agentName) + '</small></td>' +
                    '<td>' + (b.seats || 0) + '</td><td style="color:' + (hold ? '#c2410c' : '#1b7a3a') + ';font-weight:700">' + esc(b.status) + t + '</td>' +
                    '<td>' + esc(b.paymentStatus || '') + '<br><small>' + num(b.paidAmount) + ' / ' + num(b.totalAmount) + '</small></td></tr>';
            }).join('');

            this.$el.find('.hk-sales').html(
                '<style>.hk-sales .g{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}.hk-sales .c{background:#f4f7fc;border:1px solid #e3eaf4;border-radius:10px;padding:8px 10px}' +
                '.hk-sales small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;color:#6b7f9b}.hk-sales .c b{font-size:18px;color:#0a2c55}' +
                '.hk-sales table{width:100%;margin-top:10px;font-size:12.5px}.hk-sales td{padding:6px 4px;border-top:1px solid #e3eaf4;vertical-align:top}.hk-sales th{font-size:10.5px;color:#6b7f9b;text-transform:uppercase;padding:4px}</style>' +
                '<div class="g">' + cell('Total seats', seats) + cell('Booked', booked, '#0a2c55') + cell('On hold', held, '#c2410c') + cell('Seats left', Math.max(seats - booked, 0), '#1b7a3a') +
                cell('Paid', num(paid), '#1b7a3a') + cell('Due', num(Math.max(total - paid, 0)), '#c62828') + '</div>' +
                (rows ? '<table><tr><th>Booking</th><th>Seats</th><th>Status</th><th>Payment</th></tr>' + rows + '</table>' : '<div style="margin-top:10px;color:#6b7f9b;font-size:12.5px">No bookings yet.</div>')
            );
        }
    };
});
