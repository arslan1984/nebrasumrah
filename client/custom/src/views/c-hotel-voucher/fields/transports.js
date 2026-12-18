define('custom:views/c-hotel-voucher/fields/transports', ['views/fields/base'], (Dep) => {

    const VEHICLES = ["AUDI CAR", "Economy By Bus", "Car (4 Pax)", "Private Coaster", "Private Car", "GMC (Private)", "H1- Hundai", "Hi-Ace (Private)", "Private Inova", "LUXURY TRANSPORT", "Private Mini Bus", "Self Transport", "Staria (7 Seater)", "VIP private Bus"];
    const ROUTES = ["JED APT - JED HOTEL", "JED APT - MED HOTEL", "Jed City - Jed Air Port", "JED APT - MAK HOTEL", "Masjid-E-Jirana", "Jed-Makkah-Madina-Jed", "Jed-Makkah-Madina-Madina Airport", "Jed-Makkah-Madina-Makkah-Jed", "Jed-Makkah-Madina-Makkah-Madina-Madina Airport", "Madinaa-Madinah-Makkah-Madina-Makkah-Jed", "Madina Apt - Madina H", "MAK HOTEL - MAK (TRAIN STATION)", "MAK HOTEL - JED APT", "MAK HOTEL - MED HOTEL", "MAK TO MED (BADAR ZIYARAT)", "MED APT - MED HOTEL", "MED HOTEL - JED APT", "MED HOTEL - MAK HOTEL", "MED HOTEL - MED (TRAIN STATION)", "MED HOTEL-MAK HOTEL -JED", "Masjid-E-Jhrana", "MED HOTEL - MED APT", "MAK-MED-MAK", "MAK Hotel -MED Hotel -MED Airport", "Makkah-Madina-Makkah-Jed", "Private Car For Umrah", "JED-MAK-MED-MAK-JED", "MED APT - MED HTL - MAK - JED", "Self", "Taif - Makkah Hotel", "Makkah (Ziarat)", "Madina (Ziarat)"];
    const SUPPLIERS = ['Self', 'NEBRAS AL FAWZ FOR UMRAH TRANSPORT'];
    const CONFIRM = ['No', 'Yes'];
    const LEG_ROUTES = ['JED APT - MAK HOTEL', 'MAK HOTEL - JED APT', 'Makkah (Ziarat)', 'Madina (Ziarat)'];
    const SERVICES = ['Airport Transfer', 'Hotel Transfer', 'Makkah → Madinah', 'Madinah → Makkah', 'Ziarat Makkah', 'Ziarat Madinah', 'Jeddah Airport', 'Other'];
    const STATUSES = ['Planned', 'Confirmed', 'Completed', 'Cancelled'];

    const esc = (v) => String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const fmt = (d) => {
        if (!d) {
            return '';
        }

        const p = String(d).slice(0, 10).split('-');

        return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0].slice(2) : d;
    };

    const isEmpty = (r) => !(r.vehicleType || r.serviceType || r.route || r.pickupLocation || r.dropoffLocation ||
        r.travelDate || r.pickupTime || r.supplierName || r.priceSelling || r.costBuying);

    /**
     * Transport table of a Travel Voucher: vehicle (car, SUV, bus ...), service, route, date, time, supplier,
     * selling price and supplier cost. Rows are kept as JSON in the "transportRows" field and the server turns
     * them into Transport records (own tab) when the voucher is saved.
     */
    class TransportsField extends Dep {

        /* Espo 9 declares these as instance fields (undefined), which hide prototype values: set them before init */
        init() {
            this.detailTemplateContent = '<div class="hk-tr-host"></div>';
            this.editTemplateContent = '<div class="hk-tr-host"></div>';
            this.listTemplateContent = '<span></span>';

            super.init();
        }

        setup() {
            super.setup();

            this.listenTo(this.model, 'change:sellCurrency change:buyCurrency', () => {
                if (this.isRendered() && this.mode === 'edit') {
                    this.collect();
                    this.reRender();
                }
            });

            /* hotel dates changed: the dates of ticked legs follow, unless a date was typed by hand */
            this.listenTo(this.model, 'change:accommodation', () => {
                if (this.mode === 'edit' && this.isRendered() && this.$el.find('.hk-tr .tc').length) {
                    this.$el.find('.tc[data-extra="0"]:not(.off)').each((k, el) => this.fillDefaults($(el), false));
                    this.collect();
                }
            });

            this.listenTo(this.model, 'change:transportRows', (m, v, o) => {
                if (o && o.ui) {
                    return;
                }

                if (this.isRendered()) {
                    this.reRender();
                }
            });
        }

        parse() {
            try {
                const rows = JSON.parse(this.model.get('transportRows') || '[]');

                return Array.isArray(rows) ? rows : [];
            } catch (e) {
                return [];
            }
        }

        afterRender() {
            const host = this.$el.find('.hk-tr-host');

            if (!host.length) {
                return;
            }

            this.rows = this.parse();
            this.legs = null;

            this.mode === 'edit' ? this.drawEdit(host) : this.drawView(host);
        }

        blankRow() {
            return {
                id: '', vehicleType: '', serviceType: '', pickupLocation: '', dropoffLocation: '', travelDate: '',
                pickupTime: '', supplierName: '', status: 'Planned', priceSelling: '', costBuying: ''
            };
        }

        styles() {
            return '<style>' +
                '.hk-tr{width:100%;overflow:visible}' +
                '.hk-tr table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px}' +
                '.hk-tr th{background:#0a2c55;color:#fff;padding:6px 5px;text-align:left;font-weight:600;line-height:1.15}' +
                '.hk-tr td{padding:4px 5px;border-bottom:1px solid #e3e9f3;vertical-align:middle}' +
                '.hk-tr .tc{margin-bottom:8px;border-radius:4px;overflow:hidden;background:#f4f8fb}' +
                '.hk-tr .tc .th{display:flex;align-items:center;gap:10px;padding:9px 12px;background:#cfe0f3}' +
                '.hk-tr .tc.off .th{background:#e9eef3}.hk-tr .tc.off .tb{display:none}' +
                '.hk-tr .tc .th label{margin:0;font-weight:700;color:#24415f;cursor:pointer;font-size:14px;letter-spacing:.4px}' +
                '.hk-tr .tc .th input[type=checkbox]{margin-right:6px}' +
                '.hk-tr .tc .th .hk-tr-del{margin-left:auto}' +
                '.hk-tr .tb{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding:8px 12px 12px}' +
                '.hk-tr .tb small{display:block;color:#4a5d72;font-size:12px;font-weight:600;margin-bottom:2px}' +
                '.hk-tr input,.hk-tr select{width:100%;min-width:0;height:36px;font-size:14px;padding:2px 6px;border:1px solid #c9d4e6;border-radius:6px;background:#fff}' +
                '.hk-tr input[type=checkbox]{width:auto;height:auto}' +
                '.hk-tr .tc{background:#fff;border:1px solid #e3eaf4;border-radius:10px;margin-bottom:10px}' +
                '.hk-tr .tc .th,.hk-tr .tc.off .th{background:#f4f7fc;border-bottom:1px solid #e3eaf4}' +
                '.hk-tr .tc.off .th{border-bottom:0;padding:12px 14px}' +
                '.hk-tr .tc .th label{color:#0a2c55;font-size:14px;font-weight:700}' +
                '.hk-tr .tc .th input[type=checkbox]{width:16px;height:16px;vertical-align:-3px;margin-right:8px;accent-color:#0a2c55}' +
                '.hk-tr .hk-tr-add{margin-top:4px}' +
                '.hk-tr .hk-tr-del{border:0;background:none;color:#c62828;font-size:16px;cursor:pointer}' +
                '</style>';
        }

        drawView(host) {
            const rows = this.rows.filter(r => !isEmpty(r));

            if (!rows.length) {
                host.html('<span class="none-value">No transport</span>');

                return;
            }

            let html = this.styles() + '<div class="hk-tr"><table><thead><tr><th>Date</th><th>Route</th><th>Type</th><th>Transporter</th><th>Confirmed</th></tr></thead><tbody>';

            rows.forEach(r => {
                const route = r.route || (r.pickupLocation + (r.dropoffLocation ? ' → ' + r.dropoffLocation : ''));

                html += '<tr><td>' + fmt(r.travelDate) + '</td><td><b>' + esc(route) + '</b></td><td>' + esc(r.vehicleType) +
                    '</td><td>' + esc(r.supplierName) + '</td><td>' + esc(r.confirmed || (r.status === 'Confirmed' || r.status === 'Completed' ? 'Yes' : 'No')) + '</td></tr>';
            });

            host.html(html + '</tbody></table></div>');
        }

        legList() {
            return [
                {key: 'Airport Transfer', label: 'ARRIVAL — Airport → Makkah hotel'},
                {key: 'Jeddah Airport', label: 'DEPARTURE — Makkah hotel → Airport'},
                {key: 'Ziarat Makkah', label: 'ZIARAT MAKKAH'},
                {key: 'Ziarat Madinah', label: 'ZIARAT MADINAH'}
            ];
        }

        /* the hotel stays of the voucher in date order, to suggest dates and places */
        stays() {
            try {
                const rows = JSON.parse(this.model.get('accommodation') || '[]');

                return (Array.isArray(rows) ? rows : [])
                    .filter(r => r && r.hotelName && r.checkIn && r.checkOut && r.on !== false)
                    .sort((a, b) => String(a.checkIn).localeCompare(String(b.checkIn)));
            } catch (e) {
                return [];
            }
        }

        /* suggested date / from / to of a standard leg, taken from the hotel stays */
        suggest(i) {
            const st = this.stays();
            const d = (v) => String(v || '').slice(0, 10);

            if (i >= 2) {
                /* Ziarat: the date is chosen by hand, inside the stay in that city */
                const c = st.find(x => x.city === (i === 2 ? 'Makkah' : 'Madinah'));

                return {date: c ? d(c.checkIn) : '', from: '', to: ''};
            }

            if (!st.length) {
                return {date: '', from: '', to: ''};
            }

            return i === 0 ? {date: d(st[0].checkIn), from: '', to: ''} : {date: d(st[st.length - 1].checkOut), from: '', to: ''};
        }

        /* saved rows -> the four standard legs; everything else is an "other" transport */
        toLegs(rows) {
            const keys = this.legList().map(l => l.key);
            const legs = this.legList().map(() => null);
            const extras = [];

            (rows || []).forEach(r => {
                if (isEmpty(r) && !r.id) {
                    return;
                }

                const idx = keys.indexOf(r.serviceType);

                if (idx >= 0 && !legs[idx]) {
                    legs[idx] = Object.assign({}, r, {on: true});
                } else {
                    extras.push(r);
                }
            });

            return {legs, extras};
        }

        card(r, i, label, extra) {
            const on = extra ? true : !!(r && r.on);
            const v = r || this.blankRow();
            const opts = (list, val, blank) => ((blank ? ['', ...list] : list).concat(val && !list.includes(val) ? [val] : []))
                .map(c => '<option value="' + esc(c) + '"' + (c === val ? ' selected' : '') + '>' + esc(c || blank || '') + '</option>').join('');
            const sell = this.model.get('sellCurrency') || 'PKR';
            const buy = this.model.get('buyCurrency') || 'SAR';

            return '<div class="tc' + (on ? '' : ' off') + '" data-i="' + i + '" data-extra="' + (extra ? 1 : 0) + '" data-id="' + esc(v.id) + '" data-auto="' + esc(v.travelDate || '') + '">' +
                '<div class="th"><label>' + (extra ? '' : '<input type="checkbox" data-on' + (on ? ' checked' : '') + '> ') + esc(label) + '</label>' +
                (extra ? '<button type="button" class="hk-tr-del" title="Remove">✕</button>' : '') + '</div>' +
                '<div class="tb">' +
                '<div><small>Transporter</small><select data-f="supplierName">' + opts(SUPPLIERS, v.supplierName, '— Transporter —') + '</select></div>' +
                '<div><small>Travel Date *</small><input data-f="travelDate" type="date" value="' + esc(String(v.travelDate || '').slice(0, 10)) + '"></div>' +
                '<div><small>Transport Route</small><select data-f="route">' + opts(ROUTES, v.route, '— Route —') + '</select></div>' +
                '<div><small>Transport Type</small><select data-f="vehicleType">' + opts(VEHICLES, v.vehicleType, '— Type —') + '</select></div>' +
                '<div><small>Confirmed</small><select data-f="confirmed">' + opts(CONFIRM, v.confirmed || (v.status === 'Confirmed' || v.status === 'Completed' ? 'Yes' : 'No')) + '</select></div>' +
                (extra ? '<div><small>Service</small><select data-f="serviceType">' + opts(SERVICES, v.serviceType, '— Service —') + '</select></div>' : '') +
                '</div></div>';
        }

        drawEdit(host) {
            if (!this.legs) {
                const t = this.toLegs(this.rows);

                this.legs = t.legs;
                this.extras = t.extras;
            }

            let html = this.styles() + '<div class="hk-tr">';

            this.legList().forEach((leg, i) => {
                html += this.card(this.legs[i], i, leg.label, false);
            });

            (this.extras || []).forEach((r, k) => {
                html += this.card(r, k, 'OTHER TRANSPORT', true);
            });

            html += '<button type="button" class="btn btn-default hk-tr-add"><span class="fas fa-plus"></span> Add other transport (Ziarat, extra transfer ...)</button></div>';

            host.html(html);
            host.off('.hktr');

            host.on('change.hktr', '[data-on]', (e) => {
                const card = $(e.target).closest('.tc');

                card.toggleClass('off', !e.target.checked);

                if (e.target.checked) {
                    this.fillDefaults(card, true);
                }

                this.collect();
            });

            host.on('input.hktr change.hktr', 'input[data-f],select[data-f]', () => this.collect());

            host.on('click.hktr', '.hk-tr-add', () => {
                this.collect();
                this.extras.push(this.blankRow());
                this.save();
                this.drawEdit(host);
            });

            host.on('click.hktr', '.hk-tr-del', (e) => {
                this.collect();
                this.extras.splice(parseInt($(e.currentTarget).closest('.tc').attr('data-i'), 10), 1);
                this.save();
                this.drawEdit(host);
            });
        }

        /* put the suggested date / from / to into a ticked leg: all when "force" (just ticked), otherwise only what is empty or still automatic */
        fillDefaults(card, force) {
            const i = parseInt(card.attr('data-i'), 10);
            const sg = this.suggest(i);
            const date = card.find('[data-f="travelDate"]');
            const auto = card.attr('data-auto') || '';

            if (sg.date && (force ? !date.val() : (!date.val() || date.val() === auto))) {
                date.val(sg.date);
                card.attr('data-auto', sg.date);
            }

            const route = card.find('[data-f="route"]');

            if (LEG_ROUTES[i] && !route.val()) {
                route.val(LEG_ROUTES[i]);
            }

            if (!card.find('[data-f="vehicleType"]').val()) {
                card.find('[data-f="vehicleType"]').val('');
            }
        }

        collect() {
            const legs = [];
            const extras = [];
            const keys = this.legList().map(l => l.key);

            this.$el.find('.hk-tr .tc').each((n, el) => {
                const $c = $(el);
                const baseKey = $c.attr('data-extra') === '1' ? (this.extras || [])[parseInt($c.attr('data-i'), 10)] : (this.legs || [])[parseInt($c.attr('data-i'), 10)];
                const r = Object.assign({}, baseKey || {}, {id: $c.attr('data-id') || ''});

                $c.find('[data-f]').each((j, input) => {
                    r[input.getAttribute('data-f')] = input.value;
                });

                if ($c.attr('data-extra') === '1') {
                    extras.push(r);
                } else {
                    const i = parseInt($c.attr('data-i'), 10);

                    r.serviceType = keys[i];
                    r.on = $c.find('[data-on]').prop('checked');
                    legs[i] = r;
                }
            });

            this.legs = legs;
            this.extras = extras;
            this.rows = legs.filter(r => r && r.on).concat(extras);
            this.save();
        }

        clean() {
            return (this.rows || []).filter(r => r.id || !isEmpty(r)).map(r => { const c = Object.assign({}, r); delete c.on; return c; });
        }

        save() {
            const rows = this.clean();

            this.model.set('transportRows', rows.length ? JSON.stringify(rows) : '', {ui: true});
        }

        fetch() {
            if (this.mode === 'edit' && this.$el.find('.hk-tr .tc').length) {
                this.collect();
            }

            const rows = this.clean();

            return {transportRows: rows.length ? JSON.stringify(rows) : ''};
        }
    }

    TransportsField.prototype.detailTemplateContent = '<div class="hk-tr-host"></div>';
    TransportsField.prototype.editTemplateContent = '<div class="hk-tr-host"></div>';
    TransportsField.prototype.listTemplateContent = '<span></span>';

    return TransportsField;
});
