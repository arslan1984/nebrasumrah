define('custom:views/c-guest/record/list', ['views/record/list'], function (Dep) {

    /** Guest list grouped by voucher: every voucher is a block with its own header (voucher, family head, bookings, number of guests). */
    return class extends Dep {

        setup() {
            super.setup();

            this.listenTo(this, 'after:show-more', () => this.groupRows());
            this.listenTo(this, 'after:build-rows', () => {
                this.groupRows();
                this.loadCheckedOut();
            });
        }

        afterRender() {
            super.afterRender();

            this.$el.addClass('hk-guest-list');
            this.groupRows();
            this.loadCheckedOut();
        }

        /** guests of a Checked Out booking are highlighted and show which voucher / booking they left from */
        loadCheckedOut() {
            if (!this.collection) {
                return;
            }

            const ids = this.collection.models.map(m => m.id).filter(Boolean);
            const sig = ids.slice().sort().join('|');

            if (!ids.length) {
                return;
            }

            if (sig === this.coSig && this.coInfo) {
                this.markCheckedOut();

                return;
            }

            this.coSig = sig;

            /* HKCO2: a guest is checked out when ANY checked-out booking lists them (booking guests link) */
            const fmt = b => 'Voucher: ' + (b.voucherNo || 'NOT SET') + (b.bookingNumber ? ' (' + b.bookingNumber + ')' : '');

            Espo.Ajax.getRequest('CBooking', {
                select: 'guestId,voucherNo,bookingNumber',
                maxSize: 200,
                where: [
                    {type: 'equals', attribute: 'bookingStatus', value: 'Checked Out'},
                    {type: 'or', value: [
                        {type: 'in', attribute: 'guestId', value: ids},
                        {type: 'linkedWith', attribute: 'guests', value: ids}
                    ]}
                ]
            }).then(res => {
                const info = {};
                const list = res.list || [];

                list.forEach(b => {
                    if (b.guestId) {
                        (info[b.guestId] = info[b.guestId] || []).push(fmt(b));
                    }
                });

                return Promise.all(list.map(b =>
                    Espo.Ajax.getRequest('CBooking/' + b.id + '/guests', {select: 'id', maxSize: 200}).then(g => {
                        (g.list || []).forEach(x => {
                            (info[x.id] = info[x.id] || []).push(fmt(b));
                        });
                    }).catch(() => {})
                )).then(() => {
                    this.coInfo = info;
                    this.markCheckedOut();
                });
            }).catch(xhr => {
                if (xhr) {
                    xhr.errorIsHandled = true;
                }
            });
        }

        markCheckedOut() {
            if (!this.coInfo || !this.collection) {
                return;
            }

            this.collection.models.forEach(m => {
                const row = this.$el.find(this.getRowSelector(m.id));
                const labels = this.coInfo[m.id] || [];

                row.toggleClass('hk-checked-out-guest-row', labels.length > 0);

                const cell = row.find('.cell[data-name="name"]');

                cell.find('.hk-guest-checkout-label').remove();

                if (labels.length) {
                    cell.append($('<span>').addClass('hk-guest-checkout-label').text('CHECKED OUT — ' + [...new Set(labels)].join(' | ')));
                }
            });
        }

        esc(v) {
            return String(v === null || v === undefined ? '' : v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
        }

        groupRows() {
            if (!this.collection || !this.$el || !this.$el.length) {
                return;
            }

            const tbody = this.$el.find('table.table > tbody').first();

            if (!tbody.length) {
                return;
            }

            tbody.find('tr.hk-gh').remove();

            const rows = tbody.find('> tr.list-row').toArray();

            if (!rows.length) {
                return;
            }

            const groups = new Map();

            rows.forEach(tr => {
                const m = this.collection.get(tr.getAttribute('data-id'));
                const key = (m && m.get('hotelVoucherId')) || '';

                if (!groups.has(key)) {
                    groups.set(key, {m: m, rows: []});
                }

                groups.get(key).rows.push({tr: tr, serial: m ? Number(m.get('serialNo')) || 0 : 0});
            });

            const cols = rows[0].children.length;

            groups.forEach((g, key) => {
                g.rows.sort((a, b) => a.serial - b.serial);

                const m = g.m;
                let head = '';

                if (key) {
                    const bookings = m.get('bookingNo');

                    head = '<span class="hk-gh-no" style="margin:0 24px 0 0!important"><span class="fas fa-file-invoice"></span> <a href="#CHotelVoucher/view/' + this.esc(m.get('hotelVoucherId')) + '">' + this.esc(m.get('hotelVoucherName') || m.get('voucherNo') || 'Voucher') + '</a></span>' +
                        '<span style="margin:0 24px 0 0!important">Family head: <b>' + this.esc(m.get('familyHead') || '–') + '</b></span>' +
                        '<span style="margin:0 24px 0 0!important">Agent: <b>' + this.esc(m.get('agentName') || '–') + '</b></span>' +
                        '<span style="margin:0 24px 0 0!important">Booking: <b>' + this.esc(bookings || 'not created') + '</b></span>';
                } else {
                    head = '<span class="hk-gh-no"><span class="fas fa-user-slash"></span> Not on any voucher</span>';
                }

                head += '<span class="hk-gh-count">' + g.rows.length + ' guest' + (g.rows.length === 1 ? '' : 's') + '</span>';

                const h = document.createElement('tr');

                h.className = 'hk-gh' + (key ? '' : ' none');
                h.innerHTML = '<td colspan="' + cols + '">' + head + '</td>';

                tbody.append(h);
                g.rows.forEach(r => tbody.append(r.tr));
            });

            if (!document.getElementById('hk-gh-style2')) {
                const st = document.createElement('style');

                st.id = 'hk-gh-style2';
                st.textContent = '.hk-guest-list table.table > tbody > tr.hk-gh > td{background:linear-gradient(90deg,#0a2c55,#0e3d73)!important;color:#fff!important;padding:9px 14px!important;border:0!important;white-space:normal!important;overflow:visible!important}' +
                    '.hk-guest-list table.table > tbody > tr.hk-gh > td > span{display:inline-block!important;margin:0 22px 0 0!important;font-size:12px!important;color:#fff!important;overflow:visible!important}' +
                    '.hk-guest-list table.table > tbody > tr.hk-gh a{color:#f1d9a0!important;font-weight:800!important;font-size:14px!important}' +
                    '.hk-guest-list table.table > tbody > tr.hk-gh .hk-gh-no{font-size:14px!important;font-weight:700!important}' +
                    '.hk-guest-list table.table > tbody > tr.hk-gh .hk-gh-count{float:right!important;margin:0!important;padding:1px 10px!important;border-radius:99px!important;background:rgba(255,255,255,.16)!important}' +
                    '.hk-guest-list table.table > tbody > tr.hk-gh.none > td{background:#6b7a90!important}';
                document.head.appendChild(st);
            }
        }
    };
});
