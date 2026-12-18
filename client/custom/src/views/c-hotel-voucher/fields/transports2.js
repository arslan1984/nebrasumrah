define('custom:views/c-hotel-voucher/fields/transports2', ['views/fields/base'], (Dep) => {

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

    const AIRPORTS = ['Jeddah Airport', 'Madinah Airport'];
    const MAIN = 'Airport Transfer';

    /* the main route is a single leg: airport -> hotels -> airport. Ziarat is a second leg with a tick for Makkah and / or Madinah. */
    class TransportsField extends Dep {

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

            /* hotel dates changed: the route, airports and date follow, unless they were chosen by hand */
            this.listenTo(this.model, 'change:accommodation', () => {
                if (this.mode === 'edit' && this.isRendered() && this.$el.find('.hk-tr .tc').length) {
                    this.applySuggestions(false);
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
            this.state = null;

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
                '.hk-tr .tc{background:#fff;border:1px solid #e3eaf4;border-radius:10px;margin-bottom:10px;overflow:hidden}' +
                '.hk-tr .tc .th{display:flex;align-items:center;gap:10px;padding:9px 12px;background:#f4f7fc;border-bottom:1px solid #e3eaf4}' +
                '.hk-tr .tc.off .th{border-bottom:0;padding:12px 14px}.hk-tr .tc.off .tb{display:none}' +
                '.hk-tr .tc .th label{margin:0;color:#0a2c55;font-size:14px;font-weight:700;cursor:pointer;letter-spacing:.3px}' +
                '.hk-tr .tc .th input[type=checkbox],.hk-tr .zi input[type=checkbox]{width:16px;height:16px;vertical-align:-3px;margin-right:8px;accent-color:#0a2c55}' +
                '.hk-tr .tc .th .hk-tr-del{margin-left:auto}' +
                '.hk-tr .tb{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;padding:8px 12px 12px}' +
                '.hk-tr .tb small{display:block;color:#4a5d72;font-size:12px;font-weight:600;margin-bottom:2px}' +
                '.hk-tr input,.hk-tr select{width:100%;min-width:0;height:36px;font-size:14px;padding:2px 6px;border:1px solid #c9d4e6;border-radius:6px;background:#fff}' +
                '.hk-tr input[type=checkbox]{width:16px;height:16px}' +
                '.hk-tr .itin{grid-column:1/-1;background:#f4f7fc;border:1px solid #e3eaf4;border-radius:8px;padding:8px 12px;font-size:13px;color:#35516b;font-weight:600}.hk-tr .itin b{color:#0a2c55}' +
                '.hk-tr .zi{display:flex;align-items:center;gap:8px;grid-column:1/-1;flex-wrap:wrap}.hk-tr .zi .zc{display:flex;align-items:center;gap:8px;border:1px solid #e3eaf4;border-radius:8px;padding:6px 12px;background:#fbfcfe;min-width:260px}.hk-tr .zi .zc label{margin:0;font-weight:700;color:#0a2c55;white-space:nowrap}.hk-tr .zi .zc input[type=date]{min-width:140px}' +
                '.hk-tr .zi .zc.off input[type=date]{display:none}' +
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

        /* route text, airports, date and itinerary worked out from the hotel stays */
        suggestMain(arr, dep) {
            const st = this.stays();
            const d = (v) => String(v || '').slice(0, 10);
            const code = (c) => c === 'Makkah' ? 'MAK' : c === 'Madinah' ? 'MED' : '';
            const arrive = arr || (st.length && st[0].city === 'Madinah' ? 'Madinah Airport' : 'Jeddah Airport');
            const depart = dep || (st.length && st[st.length - 1].city === 'Madinah' ? 'Madinah Airport' : 'Jeddah Airport');

            if (!st.length) {
                return {arr: arrive, dep: depart, route: '', date: '', itin: ''};
            }

            const ap = (a) => a === 'Madinah Airport' ? 'MED APT' : 'JED';
            const route = [ap(arrive)].concat(st.map(x => code(x.city)).filter(Boolean)).concat([ap(depart)]).join('-');
            const known = ROUTES.find(r => r.replace(/\s+/g, '').toLowerCase() === route.replace(/\s+/g, '').toLowerCase());
            const f = (v) => fmt(v).slice(0, 5);
            const itin = '<b>' + esc(arrive) + '</b> → ' + st.map(x => '<b>' + esc(x.city || x.hotelName) + '</b> (' + f(x.checkIn) + ' – ' + f(x.checkOut) + ')').join(' → ') + ' → <b>' + esc(depart) + '</b>';

            return {arr: arrive, dep: depart, route: known || route, date: d(st[0].checkIn), itin: itin};
        }

        suggestZiarat(city) {
            const c = this.stays().find(x => x.city === city);

            return c ? String(c.checkIn).slice(0, 10) : '';
        }

        /* saved rows -> main route leg, ziarat (Makkah / Madinah) and the rest */
        toState(rows) {
            const st = {main: null, zMk: null, zMd: null, extras: []};

            (rows || []).forEach(r => {
                if (isEmpty(r) && !r.id) {
                    return;
                }

                if (r.serviceType === MAIN && !st.main) {
                    st.main = Object.assign({}, r);
                } else if (r.serviceType === 'Ziarat Makkah' && !st.zMk) {
                    st.zMk = Object.assign({}, r);
                } else if (r.serviceType === 'Ziarat Madinah' && !st.zMd) {
                    st.zMd = Object.assign({}, r);
                } else {
                    st.extras.push(r);
                }
            });

            return st;
        }

        opts(list, val, blank) {
            return ((blank ? ['', ...list] : list).concat(val && !list.includes(val) ? [val] : []))
                .map(c => '<option value="' + esc(c) + '"' + (c === val ? ' selected' : '') + '>' + esc(c || blank || '') + '</option>').join('');
        }

        confirmedOf(v) {
            return v.confirmed || (v.status === 'Confirmed' || v.status === 'Completed' ? 'Yes' : 'No');
        }

        mainCard() {
            const m = this.state.main || this.blankRow();
            const sg = this.suggestMain(this.airportOf(m.pickupLocation), this.airportOf(m.dropoffLocation));
            const route = m.route || sg.route;
            const date = String(m.travelDate || sg.date || '').slice(0, 10);

            return '<div class="tc" data-kind="main" data-id="' + esc(m.id) + '" data-auto-route="' + esc(m.route ? '' : sg.route) + '" data-auto-date="' + esc(m.travelDate ? '' : sg.date) + '">' +
                '<div class="th"><label><i class="fas fa-route"></i>&nbsp; MAIN ROUTE — one leg for the whole trip</label></div>' +
                '<div class="tb">' +
                '<div class="itin" data-itin>' + (sg.itin || 'Add the hotels above and the full route is worked out here.') + '</div>' +
                '<div><small>Transporter</small><select data-f="supplierName">' + this.opts(SUPPLIERS, m.supplierName, '— Transporter —') + '</select></div>' +
                '<div><small>Transport Type</small><select data-f="vehicleType">' + this.opts(VEHICLES, m.vehicleType, '— Type —') + '</select></div>' +
                '<div><small>Arrives at</small><select data-f="arrAirport">' + this.opts(AIRPORTS, this.airportOf(m.pickupLocation) || sg.arr) + '</select></div>' +
                '<div><small>Departs from</small><select data-f="depAirport">' + this.opts(AIRPORTS, this.airportOf(m.dropoffLocation) || sg.dep) + '</select></div>' +
                '<div><small>Complete Route</small><select data-f="route">' + this.opts(ROUTES, route, '— Route —') + '</select></div>' +
                '<div><small>Start Date *</small><input data-f="travelDate" type="date" value="' + esc(date) + '"></div>' +
                '<div><small>Confirmed</small><select data-f="confirmed">' + this.opts(CONFIRM, this.confirmedOf(m)) + '</select></div>' +
                '</div></div>';
        }

        airportOf(v) {
            const t = String(v || '').toLowerCase();

            return !t ? '' : /med/.test(t) ? 'Madinah Airport' : 'Jeddah Airport';
        }

        ziaratCard() {
            const z = this.state;
            const base = z.zMk || z.zMd || this.blankRow();
            const mkOn = !!z.zMk;
            const mdOn = !!z.zMd;
            const mkDate = String((z.zMk && z.zMk.travelDate) || '').slice(0, 10) || this.suggestZiarat('Makkah');
            const mdDate = String((z.zMd && z.zMd.travelDate) || '').slice(0, 10) || this.suggestZiarat('Madinah');

            return '<div class="tc" data-kind="ziarat" data-id-mk="' + esc((z.zMk || {}).id || '') + '" data-id-md="' + esc((z.zMd || {}).id || '') + '">' +
                '<div class="th"><label><i class="fas fa-kaaba"></i>&nbsp; ZIARAT — Makkah, Madinah or both</label></div>' +
                '<div class="tb"><div class="zi">' +
                '<div class="zc' + (mkOn ? '' : ' off') + '"><label><input type="checkbox" data-z="mk"' + (mkOn ? ' checked' : '') + '>Makkah Ziarat</label><input data-f="zMkDate" type="date" value="' + esc(mkDate) + '"></div>' +
                '<div class="zc' + (mdOn ? '' : ' off') + '"><label><input type="checkbox" data-z="md"' + (mdOn ? ' checked' : '') + '>Madinah Ziarat</label><input data-f="zMdDate" type="date" value="' + esc(mdDate) + '"></div>' +
                '</div>' +
                '<div><small>Transporter</small><select data-f="zSupplier">' + this.opts(SUPPLIERS, base.supplierName, '— Transporter —') + '</select></div>' +
                '<div><small>Transport Type</small><select data-f="zVehicle">' + this.opts(VEHICLES, base.vehicleType, '— Type —') + '</select></div>' +
                '<div><small>Confirmed</small><select data-f="zConfirmed">' + this.opts(CONFIRM, this.confirmedOf(base)) + '</select></div>' +
                '</div></div>';
        }

        extraCard(r, k) {
            const v = r || this.blankRow();

            return '<div class="tc" data-kind="extra" data-i="' + k + '" data-id="' + esc(v.id) + '">' +
                '<div class="th"><label>OTHER TRANSPORT</label><button type="button" class="hk-tr-del" title="Remove">✕</button></div>' +
                '<div class="tb">' +
                '<div><small>Transporter</small><select data-f="supplierName">' + this.opts(SUPPLIERS, v.supplierName, '— Transporter —') + '</select></div>' +
                '<div><small>Travel Date *</small><input data-f="travelDate" type="date" value="' + esc(String(v.travelDate || '').slice(0, 10)) + '"></div>' +
                '<div><small>Transport Route</small><select data-f="route">' + this.opts(ROUTES, v.route, '— Route —') + '</select></div>' +
                '<div><small>Transport Type</small><select data-f="vehicleType">' + this.opts(VEHICLES, v.vehicleType, '— Type —') + '</select></div>' +
                '<div><small>Confirmed</small><select data-f="confirmed">' + this.opts(CONFIRM, this.confirmedOf(v)) + '</select></div>' +
                '<div><small>Service</small><select data-f="serviceType">' + this.opts(SERVICES, v.serviceType, '— Service —') + '</select></div>' +
                '</div></div>';
        }

        drawEdit(host) {
            if (!this.state) {
                this.state = this.toState(this.rows);
            }

            let html = this.styles() + '<div class="hk-tr">' + this.mainCard() + this.ziaratCard();

            (this.state.extras || []).forEach((r, k) => { html += this.extraCard(r, k); });

            html += '<button type="button" class="btn btn-default hk-tr-add"><span class="fas fa-plus"></span> Add other transport (extra transfer ...)</button></div>';

            host.html(html);
            host.off('.hktr');

            host.on('change.hktr', '[data-z]', (e) => {
                $(e.target).closest('.zc').toggleClass('off', !e.target.checked);

                const which = e.target.getAttribute('data-z');
                const inp = host.find('[data-f="' + (which === 'mk' ? 'zMkDate' : 'zMdDate') + '"]');

                if (e.target.checked && !inp.val()) {
                    inp.val(this.suggestZiarat(which === 'mk' ? 'Makkah' : 'Madinah'));
                }

                this.collect();
            });

            host.on('change.hktr', '[data-f="arrAirport"],[data-f="depAirport"]', () => {
                const card = host.find('.tc[data-kind="main"]');

                this.applySuggestions(true);
                this.collect();
                card.find('[data-f="route"]').trigger('hk:auto');
            });

            host.on('input.hktr change.hktr', 'input[data-f],select[data-f]', (e) => {
                const f = e.target.getAttribute('data-f');
                const card = $(e.target).closest('.tc');

                /* a route or date chosen by hand is no longer replaced by the suggestion */
                if (card.attr('data-kind') === 'main' && (f === 'route' || f === 'travelDate')) {
                    card.attr(f === 'route' ? 'data-auto-route' : 'data-auto-date', '');
                }

                this.collect();
            });

            host.on('click.hktr', '.hk-tr-add', () => {
                this.collect();
                this.state.extras.push(this.blankRow());
                this.save();
                this.drawEdit(host);
            });

            host.on('click.hktr', '.hk-tr-del', (e) => {
                this.collect();
                this.state.extras.splice(parseInt($(e.currentTarget).closest('.tc').attr('data-i'), 10), 1);
                this.save();
                this.drawEdit(host);
            });
        }

        /* refresh the suggested route / date / itinerary; fields chosen by hand are kept unless "force" is for the airports */
        applySuggestions(airportsChanged) {
            const card = this.$el.find('.tc[data-kind="main"]');

            if (!card.length) {
                return;
            }

            const arrSel = card.find('[data-f="arrAirport"]');
            const depSel = card.find('[data-f="depAirport"]');
            const st = this.stays();
            const sg = this.suggestMain(airportsChanged ? arrSel.val() : '', airportsChanged ? depSel.val() : '');

            if (!airportsChanged) {
                arrSel.val(sg.arr);
                depSel.val(sg.dep);
            }

            const route = card.find('[data-f="route"]');
            const date = card.find('[data-f="travelDate"]');
            const autoRoute = card.attr('data-auto-route');
            const autoDate = card.attr('data-auto-date');

            if (sg.route && (!route.val() || route.val() === autoRoute || airportsChanged && autoRoute !== '')) {
                if (route.find('option[value="' + sg.route.replace(/"/g, '\\"') + '"]').length === 0) {
                    route.append('<option value="' + esc(sg.route) + '">' + esc(sg.route) + '</option>');
                }

                route.val(sg.route);
                card.attr('data-auto-route', sg.route);
            }

            if (sg.date && (!date.val() || date.val() === autoDate)) {
                date.val(sg.date);
                card.attr('data-auto-date', sg.date);
            }

            card.find('[data-itin]').html(sg.itin || 'Add the hotels above and the full route is worked out here.');

            ['mk', 'md'].forEach(w => {
                const inp = this.$el.find('[data-f="' + (w === 'mk' ? 'zMkDate' : 'zMdDate') + '"]');

                if (!inp.val() && st.length) {
                    inp.val(this.suggestZiarat(w === 'mk' ? 'Makkah' : 'Madinah'));
                }
            });
        }

        collect() {
            const out = {main: null, zMk: null, zMd: null, extras: []};
            const $main = this.$el.find('.tc[data-kind="main"]');
            const $z = this.$el.find('.tc[data-kind="ziarat"]');

            if ($main.length) {
                const v = (f) => $main.find('[data-f="' + f + '"]').val() || '';
                const base = Object.assign({}, this.state.main || {}, {id: $main.attr('data-id') || ''});

                out.main = Object.assign(base, {
                    serviceType: MAIN, supplierName: v('supplierName'), vehicleType: v('vehicleType'), route: v('route'), travelDate: v('travelDate'),
                    confirmed: v('confirmed'), pickupLocation: v('arrAirport'), dropoffLocation: v('depAirport')
                });
            }

            if ($z.length) {
                const v = (f) => $z.find('[data-f="' + f + '"]').val() || '';

                const mk = (on, svc, route, date, idAttr, prev) => on ? Object.assign({}, prev || {}, {
                    id: $z.attr(idAttr) || '', serviceType: svc, route: route, travelDate: date, supplierName: v('zSupplier'),
                    vehicleType: v('zVehicle'), confirmed: v('zConfirmed')
                }) : null;

                out.zMk = mk($z.find('[data-z="mk"]').prop('checked'), 'Ziarat Makkah', 'Makkah (Ziarat)', v('zMkDate'), 'data-id-mk', this.state.zMk);
                out.zMd = mk($z.find('[data-z="md"]').prop('checked'), 'Ziarat Madinah', 'Madina (Ziarat)', v('zMdDate'), 'data-id-md', this.state.zMd);
            }

            this.$el.find('.tc[data-kind="extra"]').each((n, el) => {
                const $c = $(el);
                const r = Object.assign({}, (this.state.extras || [])[parseInt($c.attr('data-i'), 10)] || {}, {id: $c.attr('data-id') || ''});

                $c.find('[data-f]').each((j, input) => { r[input.getAttribute('data-f')] = input.value; });
                out.extras.push(r);
            });

            this.state = out;
            this.rows = [out.main, out.zMk, out.zMd].filter(Boolean).concat(out.extras);
            this.save();
        }

        clean() {
            return (this.rows || []).filter(r => r.id || (r.serviceType === MAIN ? !!(r.route || r.vehicleType || r.supplierName) : !isEmpty(r))).map(r => { const c = Object.assign({}, r); delete c.on; return c; });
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
