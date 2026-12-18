define('custom:views/c-hotel-voucher/panels/price-breakdown', ['views/record/panels/side'], (Dep) => {

    const esc = (v) => String(v === null || v === undefined ? '' : v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
    const num = (v) => Number(v || 0).toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 2});

    /**
     * Live price breakdown on the right of the voucher: visa (guests x rate), hotels, transport, other services, subtotal.
     * While the voucher is being made the prices come from the accounts rate lists; a saved voucher shows the prices it was locked with.
     */
    return class extends Dep {

        init() {
            this.templateContent = '<div class="hk-pb"></div>';
            super.init();
        }

        setup() {
            super.setup();

            this.timer = null;
            this.listenTo(this.model, 'change:accommodation change:transportRows change:pax change:mutamers change:agentName change:sellCurrency change:buyCurrency change:packageName change:longStayVisa change:voucherDate sync change:status change:amountPaid', () => this.later());
        }

        afterRender() {
            super.afterRender();
            this.draw(null, true);
            this.later(0);
        }

        later(ms) {
            clearTimeout(this.timer);
            this.timer = setTimeout(() => this.load(), ms === undefined ? 600 : ms);
        }

        load() {
            if (!this.isRendered()) {
                return;
            }

            const m = this.model;
            const saved = this.mode !== 'edit' && !!m.id;
            const showIn = this.showIn || '';
            const data = saved ? {saved: true, id: m.id, showIn: showIn} : {
                showIn: showIn,
                id: m.id || '', agentName: m.get('agentName') || '', sellCurrency: m.get('sellCurrency') || 'PKR', buyCurrency: m.get('buyCurrency') || 'SAR',
                packageName: m.get('packageName') || '', longStayVisa: !!m.get('longStayVisa'), pax: m.get('pax') || 0, mutamers: m.get('mutamers') || '', voucherDate: m.get('voucherDate') || '',
                accommodation: m.get('accommodation') || '', transportRows: m.get('transportRows') || ''
            };

            Espo.Ajax.postRequest('HotelKurki/VoucherQuote', data)
                .then(r => this.draw(r))
                .catch(x => { if (x) { x.errorIsHandled = true; } });
        }

        group(title, icon, color, list, emptyText) {
            let h = '<div class="pb-g"><div class="pb-t" style="color:' + color + '"><i class="fas ' + icon + '"></i> ' + title + '</div>';

            if (!list.length) {
                return h + '<div class="pb-e">' + emptyText + '</div></div>';
            }

            list.forEach(l => {
                h += '<div class="pb-l' + (l.missing ? ' miss' : '') + '"><div class="pb-n"><b>' + esc(l.label) + '</b>' +
                    (l.detail ? '<small>' + esc(l.detail) + '</small>' : '') + (l.note ? '<small class="warn">' + esc(l.note) + '</small>' : '') + '</div>' +
                    '<div class="pb-a">' + (l.missing && !l.amount ? '–' : num(l.amount)) + '</div></div>';
            });

            return h + '</div>';
        }

        /* a hotel on the form with no rate for its dates (or its rate period ended): centred pop-up + notice to the admin, once per case */
        rateAlert(q) {
            if (q.saved || this.mode !== 'edit') {
                return;
            }

            const miss = (q.hotel || []).filter(l => l.missing && /^No rate/i.test(l.note || ''));
            let rows = [];

            try { rows = JSON.parse(this.model.get('accommodation') || '[]') || []; } catch (e) {}

            const MON = ['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
            const dt = s => { const p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? (+p[2]) + ' ' + MON[+p[1] - 1] + ' ' + p[0] : ''; };
            const items = miss.map(l => {
                const r = rows.filter(x => x && x.hotelName && String(l.label).toUpperCase().indexOf(String(x.hotelName).toUpperCase()) === 0)[0];

                return String(r ? r.hotelName : l.label).toUpperCase() + (r ? ' · ' + dt(r.checkIn) + ' TO ' + dt(r.checkOut) : '');
            });
            const key = items.join('|');

            if (!key) {
                this.lastRateKey = '';

                return;
            }

            if (key === this.lastRateKey) {
                return;
            }

            this.lastRateKey = key;

            Espo.Ajax.postRequest('HotelKurki/RateAlert', {text: items.join('; ')}).catch(x => { if (x) { x.errorIsHandled = true; } });

            const old = $('.hk-rate-ov');

            old.remove();

            const adm = !!(this.getUser() && this.getUser().isAdmin());
            const ov = $('<div class="hk-rate-ov" style="position:fixed;inset:0;background:rgba(6,20,45,.55);z-index:3000;display:flex;align-items:center;justify-content:center">' +
                '<div style="background:#fff;border-radius:16px;border:1px solid #d9b25f;width:min(460px,92vw);overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35)">' +
                '<div style="background:linear-gradient(135deg,#7a1018,#b3202c);color:#f3d98b;font-weight:800;text-align:center;padding:12px;border-bottom:3px solid #d9b25f"><span class="fas fa-triangle-exclamation"></span> RATE NOT AVAILABLE</div>' +
                '<div style="padding:16px 20px;color:#0a2c55;font-size:13px"><div style="font-weight:700;margin-bottom:8px">The rate is not available yet for:</div>' +
                items.map(i => '<div style="background:#fff3e0;border:1px solid #f0c27a;border-radius:8px;padding:6px 10px;margin-bottom:5px;font-weight:700">' + esc(i) + '</div>').join('') +
                '<div style="margin-top:8px;color:#44546f">Please contact the admin to confirm the price for these dates. The admin has been notified.' +
                (adm ? ' <b>Admin:</b> add the rate in Price Lists → Hotel Rates.' : '') + '</div><div class="hk-rate-msg" style="margin-top:6px;color:#1b8a5a;font-weight:700"></div></div>' +
                '<div style="display:flex;justify-content:center;gap:10px;padding:0 20px 16px">' +
                (adm ? '' : '<button class="hk-rate-ask" style="border:1px solid #d9b25f;border-radius:99px;padding:8px 20px;background:#fff;color:#0a2c55;font-weight:800;cursor:pointer"><span class="fas fa-paper-plane"></span> Contact Admin</button>') +
                '<button class="hk-rate-ok" style="border:0;border-radius:99px;padding:8px 26px;background:linear-gradient(135deg,#f3d98b,#d9b25f);color:#0a2c55;font-weight:800;cursor:pointer">OK</button></div></div></div>').appendTo('body');

            ov.find('.hk-rate-ask').on('click', e => {
                $(e.currentTarget).prop('disabled', true);
                Espo.Ajax.postRequest('HotelKurki/RateAlert', {text: items.join('; '), ask: true})
                    .then(() => ov.find('.hk-rate-msg').text('Message sent to the admin.'), () => ov.find('.hk-rate-msg').css('color', '#c0392b').text('Could not send. Please tell the admin directly.'));
            });
            ov.find('.hk-rate-ok').on('click', () => ov.remove());
        }

        draw(q, first) {
            const host = this.$el.find('.hk-pb');

            if (!host.length) {
                return;
            }

            const css = '<style>.hk-pb{font-size:12.5px}.pb-g{padding:9px 0;border-bottom:1px dashed #dbe4f0}.pb-t{font-size:10.5px;font-weight:800;letter-spacing:.08em;margin-bottom:6px}' +
                '.pb-e{background:#f4f7fb;border-radius:8px;padding:12px;text-align:center;color:#8a9bb0}.pb-l{display:flex;justify-content:space-between;gap:8px;padding:4px 0}' +
                '.pb-n{min-width:0}.pb-n b{display:block;color:#13233b;font-weight:600}.pb-n small{display:block;color:#7b8ca3}.pb-n small.warn{color:#c25a00}' +
                '.pb-a{font-weight:700;white-space:nowrap;color:#0a2c55}.pb-l.miss .pb-a{color:#c25a00}' +
                '.pb-s{margin-top:10px;padding:12px;border-radius:10px;background:#eaf2ff;border:1px solid #c5d9f7}.pb-s .r{display:flex;justify-content:space-between;padding:2px 0;color:#35516b}' +
                '.pb-s .tot{display:flex;justify-content:space-between;align-items:baseline;font-weight:800;color:#0a2c55;font-size:11px;letter-spacing:.06em}.pb-s .tot span{font-size:20px}' +
                '.pb-btn{margin-top:10px;width:100%}.pb-c{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.pb-c label{margin:0;font-size:11px;color:#6b7f9b;text-transform:uppercase;letter-spacing:.06em}.pb-c select{padding:3px 8px;border:1px solid #c9d4e6;border-radius:4px}</style>';

            if (!q) {
                host.html(css + '<div class="pb-e">Add the guests and hotels, the price appears here.</div>');

                return;
            }

            const cur = q.currency || '';
            const pick = this.showIn || (this.baseCurrency || cur);

            this.baseCurrency = this.baseCurrency || cur;
            let h = css + '<div class="pb-c"><label>Show prices in</label><select data-cur><option value="PKR"' + (cur === 'PKR' ? ' selected' : '') + '>PKR</option><option value="SAR"' + (cur === 'SAR' ? ' selected' : '') + '>SAR</option></select></div>' +
                (q.noRate ? '<div class="pb-e" style="margin-bottom:6px;color:#c25a00">No PKR ⇄ SAR exchange rate yet — add it in Administration → Currency, then amounts convert.</div>' : '') +
                this.group('Visa', 'fa-passport', '#7b4fb3', q.visa || [], q.pax ? 'No visa rate in the price list' : 'Add guests to price the visa') +
                this.group('Hotel', 'fa-hotel', '#1b8a5a', q.hotel || [], 'Add hotel rooms') +
                this.group('Transport', 'fa-bus', '#c25a00', q.transport || [], 'Transport not added yet');

            if ((q.other || []).length) {
                h += this.group('Services', 'fa-concierge-bell', '#0a6a99', q.other, '');
            }

            h += '<div class="pb-s">' +
                (q.saved ? '<div class="r"><span>Received</span><b>' + cur + ' ' + num(q.paid) + '</b></div><div class="r"><span>Balance</span><b>' + cur + ' ' + num(q.balance) + '</b></div>' : '') +
                '<div class="tot">SUBTOTAL<span>' + esc(cur) + ' ' + num(q.subtotal) + '</span></div></div>' +
                (q.missing ? '<div class="pb-e" style="margin-top:8px;color:#c25a00">' + q.missing + ' line(s) have no rate yet. Accounts sets rates in the Rate Sheets / Service Price List / Transport Rates.</div>' : '');

            if (q.saved && q.status === 'Approved') {
                h += '<button class="btn btn-primary pb-btn" data-receipt><i class="fas fa-receipt"></i> Print Receipt</button>';
            }

            host.html(h);
            this.rateAlert(q);
            host.find('[data-cur]').off('change').on('change', (e) => { this.showIn = e.target.value; this.load(); });
            host.find('[data-receipt]').off('click').on('click', () => window.open('?entryPoint=hotelReceipt&id=' + encodeURIComponent(this.model.id), '_blank'));
        }
    };
});
