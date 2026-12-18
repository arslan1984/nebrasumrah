define('custom:views/c-guest/detail', ['views/detail'], function (Dep) {

    /** Banner on top of a guest: which voucher and booking this person belongs to. */
    return class extends Dep {

        setup() {
            super.setup();

            this.listenTo(this.model, 'sync', () => this.drawBanner());
        }

        afterRender() {
            super.afterRender();

            this.drawBanner();
        }

        esc(v) {
            return String(v === null || v === undefined ? '' : v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
        }

        drawBanner() {
            if (!this.$el || !this.$el.length) {
                return;
            }

            const m = this.model;
            const vId = m.get('hotelVoucherId');
            const bookings = String(m.get('bookingNo') || '').split(',').map(x => x.trim()).filter(Boolean);

            const body = vId
                ? '<div><small>Voucher</small><b><a href="#CHotelVoucher/view/' + this.esc(vId) + '">' + this.esc(m.get('voucherNo') || m.get('hotelVoucherName')) + '</a></b></div>' +
                  '<div><small>Booking</small><b>' + (bookings.length ? bookings.map(b => '<span class="hk-gb-pill">' + this.esc(b) + '</span>').join('') : '–') + '</b></div>' +
                  '<div><small>Family head</small><b>' + this.esc(m.get('familyHead') || '–') + (m.get('isHead') ? ' <span class="hk-gb-star">★ this guest</span>' : '') + '</b></div>' +
                  '<div><small>Group No</small><b>' + this.esc(m.get('groupNo') || '–') + '</b></div>' +
                  '<div><small>Agent</small><b>' + this.esc(m.get('agentName') || '–') + '</b></div>'
                : '<div><b>This guest is not on any voucher yet.</b></div>';

            const html = '<div class="hk-gb">' + body + '</div><style>' +
                '.hk-gb{display:flex;flex-wrap:wrap;gap:6px 26px;align-items:center;margin:0 0 12px;padding:12px 16px;background:#fff;border:1px solid #e3eaf4;border-left:5px solid #d9b25f;border-radius:12px}' +
                '.hk-gb small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#6b7f9b}' +
                '.hk-gb b{display:block;font-size:14px;color:#0a2c55}.hk-gb a{font-weight:800}' +
                '.hk-gb-pill{display:inline-block;margin-right:5px;padding:1px 9px;border-radius:99px;background:#e8eef7;color:#0a2c55;font-size:12px}' +
                '.hk-gb-star{color:#b8893a;font-size:11px}</style>';

            this.$el.find('.hk-gb + style').remove();
            this.$el.find('.hk-gb').remove();

            const anchor = this.$el.find('.record').first();

            if (anchor.length) {
                anchor.before(html);
            }
        }
    };
});
