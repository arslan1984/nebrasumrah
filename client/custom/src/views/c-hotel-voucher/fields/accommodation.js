define('custom:views/c-hotel-voucher/fields/accommodation', ['views/fields/base'], (Dep) => {

    const CITIES = ['Makkah', 'Madinah', 'Self'];

    /* which city a CRM hotel belongs to: '' when its city is not filled in (then it is offered in both lists) */
    const cityOfHotel = (h) => {
        const t = ((h.city || '') + ' ' + (h.name || '')).toLowerCase();

        return /madin|medin|hamoud|nebras|burj\s*hak/.test(t) ? 'Madinah' : /makk|mecca|masarat|wedam|white\s*lion|nada\s*hijra|khalil/.test(t) ? 'Makkah' : '';
    };
    const STANDARD_HOTELS = [
        ['HAMOUDA AL MASI / SIMILAR', 'Madinah'],
        ['MASARAT GOLDEN', 'Makkah'],
        ['MASARAT KHALIL / NADA HIJRA', 'Makkah'],
        ['WEDAM SIX', 'Makkah'],
        ['WHITE LION', 'Makkah']
    ];
    const MEALS = ['RO', 'BB', 'HB', 'FB'];

    const esc = (v) => String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const nightsOf = (a, b) => {
        if (!a || !b) {
            return 0;
        }

        const n = Math.round((new Date(b) - new Date(a)) / 86400000);

        return n > 0 && n <= 366 ? n : 0;
    };

    /* typing a date year digit by digit passes through years like 0002 or 2006: only 2000-2100 is accepted */
    const validDate = (v) => {
        const y = parseInt(String(v || '').slice(0, 4), 10);

        return y >= 2000 && y <= 2100;
    };

    const addDays = (d, n) => {
        const t = new Date(d + 'T00:00:00Z');

        t.setUTCDate(t.getUTCDate() + n);

        return t.toISOString().slice(0, 10);
    };

    const fmt = (d) => {
        if (!d) {
            return '';
        }

        const p = String(d).slice(0, 10).split('-');

        return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0].slice(2) : d;
    };

    /**
     * Accommodation table of a Travel Voucher: city, hotel, view, meal, conf #, room type, rooms,
     * check-in, check-out, nights and rates. The rows are kept as JSON in the "accommodation" field and the
     * server turns them into hotel lines (CVoucherStay) when the voucher is saved.
     */
    class AccommodationField extends Dep {

        setup() {
            super.setup();

            this.hotels = [];

            (window.hkFetchAll || Espo.Ajax.getRequest.bind(Espo.Ajax))('CHotel', {maxSize: 200, select: 'name,city', orderBy: 'name', order: 'asc'})
                .then(r => {
                    this.hotels = (r.list || []).map(h => ({id: h.id, name: h.name, city: h.city || ''}));
                    this.refreshHotelList();

                    return this.ensureStandardHotels();
                })
                .catch(() => {});

            this.listenTo(this.model, 'change:sellCurrency change:buyCurrency', () => {
                if (this.isRendered()) {
                    this.collect && this.mode === 'edit' && this.$el.find('.hk-acc tbody tr').length && this.collect();
                    this.reRender();
                }
            });

            this.listenTo(this.model, 'change:accommodation', (m, v, o) => {
                if (o && o.ui) {
                    return;
                }

                if (this.isRendered()) {
                    this.reRender();
                }
            });
        }

        /* the standard hotels are added to the Hotel tab the first time the form needs them */
        ensureStandardHotels() {
            if (AccommodationField.seeding) {
                return Promise.resolve();
            }

            const missing = STANDARD_HOTELS.filter(s => !this.hotels.some(h => (h.name || '').trim().toLowerCase() === s[0].toLowerCase()));

            if (!missing.length) {
                return Promise.resolve();
            }

            AccommodationField.seeding = true;

            return Promise.all(missing.map(s => Espo.Ajax.postRequest('CHotel', {
                name: s[0], hotelName: s[0], city: s[1], location: s[1], country: 'Saudi Arabia',
                hotelType: 'Standard', hotelStatus: 'Active'
            }).then(h => {
                this.hotels.push({id: h.id, name: s[0], city: s[1]});
            }).catch(() => {}))).then(() => {
                AccommodationField.seeding = false;
                this.hotels.sort((x, y) => x.name.localeCompare(y.name));
                this.refreshHotelList();
            });
        }

        parse() {
            try {
                const rows = JSON.parse(this.model.get('accommodation') || '[]');

                return Array.isArray(rows) ? rows : [];
            } catch (e) {
                return [];
            }
        }

        afterRender() {
            const host = this.$el.find('.hk-acc-host');

            if (!host.length) {
                return;
            }

            this.rows = this.parse();

            if (this.mode === 'edit' && !this.rows.length) {
                this.rows.push(this.blankRow());
            }

            this.mode === 'edit' ? this.drawEdit(host) : this.drawView(host);
        }

        blankRow(previous, index) {
            /* the usual Umrah sector: Makkah, then Madinah, then Makkah again */
            const sectors = ['Makkah', 'Madinah', 'Makkah'];

            return {
                id: '', hotelId: '', city: sectors[index] || '', hotelName: '', hotelNote: '', view: 'No View', meal: 'RO',
                confirmationNo: '', roomType: '', rooms: 1,
                checkIn: previous ? previous.checkOut : '', checkOut: '', rateSelling: '', rateBuying: ''
            };
        }

        styles() {
            return '<style>' +
                '.hk-acc{width:100%}' +
                '.hk-acc table{width:100%;min-width:900px;border-collapse:collapse;font-size:12.5px}' +
                '.hk-acc th{background:#0a2c55;color:#fff;padding:6px 7px;text-align:left;font-weight:600;white-space:nowrap}' +
                '.hk-acc td{padding:4px 5px;border-bottom:1px solid #e3e9f3;vertical-align:middle}' +
                '.hk-acc td.n{text-align:center;font-weight:700}' +
                '.hk-blk{margin-bottom:8px;border-radius:4px;overflow:hidden;background:#f4f8fb}' +
                '.hk-blk .hd{display:grid;grid-template-columns:90px 2.2fr 1.4fr .9fr auto;gap:8px;align-items:center;padding:9px 10px;background:#8fd0f7}' +
                '.hk-blk.off .hd{background:#d9e6ef;opacity:.85}' +
                '.hk-blk .hsel{display:flex;gap:6px}.hk-blk .hsel select{flex:1.4}.hk-blk .hsel .selfn{flex:1;display:none}.hk-blk .hsel.self .selfn{display:block}' +
                '.hk-acc .sum{margin-top:8px;padding:10px 14px;border-radius:6px;background:#eaf5fd;border:1px solid #b9defa;font-weight:600;color:#0a2c55}.hk-acc .sum b{color:#0a6a4f}' +
                '.hk-blk .hd label{margin:0;font-weight:700;color:#35516b;white-space:nowrap;cursor:pointer}' +
                '.hk-blk .bd{display:grid;grid-template-columns:1.15fr .5fr 1fr .5fr 1fr 1fr 1.05fr .85fr .9fr .9fr;gap:8px;padding:6px 10px 10px}' +
                '.hk-blk.off .bd{display:none}' +
                '.hk-blk .bd small{display:block;color:#6d7f92;font-size:11px;margin-bottom:2px;white-space:nowrap}' +
                '.hk-blk input,.hk-blk select{width:100%;min-width:0;height:32px;padding:2px 6px;border:1px solid #c9d4e6;border-radius:4px;background:#fff}' +
                '.hk-blk input[type=checkbox]{width:auto;height:auto;margin-right:5px}' +
                '.hk-acc .tot{text-align:right;font-weight:700;padding:2px 4px}' +
                '.hk-blk .chkbtn{height:32px;padding:0 12px;border:1px solid #0a2c55;background:#0a2c55;color:#fff;border-radius:4px;font-weight:600;white-space:nowrap;cursor:pointer}.hk-blk .chkbtn:disabled{opacity:.6}' +
                '.hk-blk .chk{display:none;padding:7px 12px;font-weight:600;font-size:12.5px;border-top:1px solid #fff}.hk-blk .chk.ok{display:block;background:#dff3e8;color:#14693f}.hk-blk .chk.warn{display:block;background:#fff0c9;color:#7a5200}.hk-blk .chk.full{display:block;background:#fde0e0;color:#a31d1d}.hk-blk .chk.info{display:block;background:#e6eef9;color:#35516b}.hk-blk .chk small{font-weight:400;display:block;color:inherit;opacity:.8;margin:2px 0 0}' +
                '@media(max-width:1100px){.hk-blk .hd{grid-template-columns:1fr 1fr}.hk-blk .bd{grid-template-columns:repeat(3,1fr)}}' +
                '</style>';
        }

        drawView(host) {
            if (!this.rows.length) {
                host.html('<span class="none-value">No hotels yet</span>');

                return;
            }

            let total = 0;
            let html = this.styles() + '<div class="hk-acc"><table><thead><tr><th>City</th><th>Hotel</th><th>View</th><th>Meal</th><th>Conf #</th><th>Room type</th><th>Check-in</th><th>Check-out</th><th>Nights</th></tr></thead><tbody>';

            this.rows.forEach(r => {
                const n = nightsOf(r.checkIn, r.checkOut);

                total += n;

                html += '<tr><td>' + esc(r.city) + '</td><td><b>' + esc(r.hotelName) + '</b></td><td>' + esc(r.view) + '</td><td>' + esc(r.meal) +
                    '</td><td>' + esc(r.confirmationNo) + '</td><td>' + esc(r.roomType) + (r.rooms > 1 ? ' × ' + esc(r.rooms) : '') +
                    '</td><td>' + fmt(r.checkIn) + '</td><td>' + fmt(r.checkOut) + '</td><td class="n">' + n + '</td></tr>';
            });

            host.html(html + '</tbody><tfoot><tr><td colspan="8" style="text-align:right">Total nights</td><td class="n">' + total + '</td></tr></tfoot></table></div>');
        }

        drawEdit(host) {
            const TOTAL = 6;
            const rooms = ['Sharing Bed', 'Double Bed', 'Triple Bed', 'Quad Bed', 'Quint Bed', 'Single Bed', 'Six Bed', 'Separate Room', 'Family Room', 'Suite'];
            const views = ['No View', 'City View', 'Haram View', 'Kaaba View', 'Nabawi View', 'Standard'];
            const meals = [['RO', 'R/O'], ['BB', 'B/B'], ['HB', 'H/B'], ['FB', 'F/B']];

            const opt = (list, v, blank) => {
                const items = list.map(x => Array.isArray(x) ? x : [x, x]);

                if (v && !items.some(x => x[0] === v)) {
                    items.push([v, v]);
                }

                return (blank ? '<option value="">' + blank + '</option>' : '') +
                    items.map(x => '<option value="' + esc(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>').join('');
            };
            while (this.rows.length < TOTAL) {
                this.rows.push(this.blankRow(this.rows[this.rows.length - 1], this.rows.length));
            }

            const sell = this.model.get('sellCurrency') || 'PKR';
            const buy = this.model.get('buyCurrency') || 'SAR';
            let html = this.styles() + '<div class="hk-acc">';

            this.rows.slice(0, TOTAL).forEach((r, i) => {
                const on = r.on !== undefined ? r.on : (i < 3 || !!(r.hotelName || r.checkOut));

                html += '<div class="hk-blk' + (on ? '' : ' off') + '" data-i="' + i + '" data-id="' + esc(r.id) + '" data-hotel-id="' + esc(r.hotelId) + '">' +
                    '<div class="hd"><label><input type="checkbox" data-on' + (on ? ' checked' : '') + '> Hotel ' + (i + 1) + ':</label>' +
                    '<div class="hsel' + (r.city === 'Self' ? ' self' : '') + '">' + this.hotelCell(r) +
                    '<input class="selfn" data-f="selfName" value="' + esc(r.city === 'Self' ? r.hotelName : '') + '" placeholder="Own hotel name"></div>' +
                    '<input data-f="hotelNote" value="' + esc(r.hotelNote) + '" placeholder="Hotel Note">' +
                    '<input data-f="brn" value="' + esc(r.brn) + '" placeholder="BRN">' +
                    '<button type="button" class="chkbtn" data-check><i class="fas fa-search"></i> Check availability</button></div>' +
                    '<div class="chk" data-chk></div>' +
                    '<div class="bd">' +
                    '<div><small>Room Type</small><select data-f="roomType">' + opt(rooms, r.roomType, '— Select —') + '</select></div>' +
                    '<div><small>Qty</small><input data-f="rooms" type="number" min="1" value="' + esc(r.rooms || 1) + '"></div>' +
                    '<div><small>Checkin</small><input data-f="checkIn" type="date" min="2000-01-01" max="2100-12-31" value="' + esc(String(r.checkIn || '').slice(0, 10)) + '"></div>' +
                    '<div><small>Nights</small><input data-f="nights" type="number" min="1" value="' + (nightsOf(r.checkIn, r.checkOut) || '') + '"></div>' +
                    '<div><small>Checkout</small><input data-f="checkOut" type="date" min="2000-01-01" max="2100-12-31" value="' + esc(String(r.checkOut || '').slice(0, 10)) + '"></div>' +
                    '<div><small>Confirm No</small><input data-f="confirmationNo" value="' + esc(r.confirmationNo) + '"></div>' +
                    '<div><small>View Type</small><select data-f="view">' + opt(views, r.view || 'No View', '') + '</select></div>' +
                    '<div><small>Meal Plan</small><select data-f="meal">' + opt(meals, r.meal || 'RO', '') + '</select></div>' +
                    '<div><small>Sell rate (' + sell + ')</small><input data-f="rateSelling" type="number" min="0" step="any" placeholder="auto from rate sheet" value="' + esc(r.rateSelling) + '"></div>' +
                    '<div><small>Buy rate (' + buy + ')</small><input data-f="rateBuying" type="number" min="0" step="any" placeholder="auto from rate sheet" value="' + esc(r.rateBuying) + '"></div>' +
                    '</div></div>';
            });

            html += '<div class="sum" data-sum></div></div>';

            host.html(html);
            this.updateTotals();
            host.off('.hkacc');

            host.on('click.hkacc', '[data-check]', (e) => this.checkAvailability($(e.currentTarget).closest('.hk-blk')));

            host.on('change.hkacc', '[data-on]', (e) => {
                const blk = $(e.target).closest('.hk-blk');

                blk.toggleClass('off', !e.target.checked);
                this.collect();
                this.updateTotals();
            });

            host.on('input.hkacc change.hkacc', 'input[data-f],select[data-f]', (e) => {
                const field = e.target.getAttribute('data-f');

                if ((field === 'checkIn' || field === 'checkOut') && e.target.value && !validDate(e.target.value)) {
                    return;
                }

                const blk = $(e.target).closest('.hk-blk');
                const val = (f) => blk.find('[data-f="' + f + '"]').val();
                const set = (f, v) => blk.find('[data-f="' + f + '"]').val(v);

                if (field === 'hotelPick') {
                    blk.find('.hsel').toggleClass('self', e.target.value === '__self__');
                }

                if ((field === 'checkIn' || field === 'nights') && validDate(val('checkIn')) && parseInt(val('nights'), 10) > 0 && parseInt(val('nights'), 10) <= 366) {
                    set('checkOut', addDays(val('checkIn'), parseInt(val('nights'), 10)));
                } else if (field === 'checkOut') {
                    const n = nightsOf(val('checkIn'), val('checkOut'));

                    set('nights', n || '');
                }

                /* a finished stay hands its check-out to the next hotel as check-in */
                if ((field === 'checkOut' || field === 'nights' || field === 'checkIn') && val('checkOut')) {
                    const next = blk.next('.hk-blk');

                    if (next.length && !next.find('[data-f="checkIn"]').val()) {
                        next.find('[data-f="checkIn"]').val(val('checkOut'));
                    }
                }

                if ((field === 'hotelPick' && val('hotelPick')) || field === 'selfName') {
                    blk.removeClass('off').find('[data-on]').prop('checked', true);
                }

                this.collect();
                this.updateTotals();
            });
        }

        /* asks the server whether the hotel has enough free rooms / beds for every night of the stay */
        checkAvailability(blk) {
            const val = (f) => blk.find('[data-f="' + f + '"]').val();
            const box = blk.find('[data-chk]');
            const btn = blk.find('[data-check]');
            const pick = blk.find('[data-f="hotelPick"]');
            const chosen = pick.find('option:selected');

            if (!pick.val() || pick.val() === '__self__') {
                box.attr('class', 'chk info').text('Choose a hotel from the list first.');

                return;
            }

            const q = {
                entryPoint: 'hotelAvailability', hotel: pick.val(), hotelId: chosen.attr('data-hid') || '',
                checkIn: val('checkIn'), checkOut: val('checkOut'), roomType: val('roomType'), qty: val('rooms') || 1,
                voucher: this.model.get('name') || ''
            };

            btn.prop('disabled', true);
            box.attr('class', 'chk info').text('Checking…');

            $.getJSON('?' + $.param(q)).done(r => {
                const night = Object.keys(r.perNight || {}).map(d => fmt(d).slice(0, 5) + ': ' + r.perNight[d]).join(' · ');

                box.attr('class', 'chk ' + (r.status || 'info')).html(esc(r.message) +
                    (r.other ? '<small>' + esc(r.other) + '</small>' : '') + (night && r.nights > 1 ? '<small>Free ' + esc(r.unit) + ' per night — ' + esc(night) + '</small>' : ''));
            }).fail(() => {
                box.attr('class', 'chk info').text('Could not check availability now. Please try again.');
            }).always(() => btn.prop('disabled', false));
        }

        refreshHotelList() {
            if (this.mode !== 'edit' || !this.isRendered()) {
                return;
            }

            const host = this.$el.find('.hk-acc-host');

            if (host.length && this.$el.find('.hk-blk').length) {
                this.collect();
                this.drawEdit(host);
            }
        }

        hotelCell(r) {
            const groups = {Makkah: [], Madinah: [], Other: []};

            this.hotels.forEach(h => groups[cityOfHotel(h) || 'Other'].push(h));

            if (r.city !== 'Self' && r.hotelName && !this.hotels.some(h => h.name === r.hotelName)) {
                groups[r.city === 'Makkah' || r.city === 'Madinah' ? r.city : 'Other'].push({id: '', name: r.hotelName, city: r.city});
            }

            const group = (label, city, list) => list.length ? '<optgroup label="' + label + '">' + list.map(h =>
                '<option value="' + esc(h.name) + '" data-hid="' + esc(h.id) + '" data-city="' + esc(city || cityOfHotel(h) || r.city || '') + '"' +
                (r.city !== 'Self' && h.name === r.hotelName ? ' selected' : '') + '>' + esc(h.name) + '</option>').join('') + '</optgroup>' : '';

            return '<select data-f="hotelPick"><option value="">— Select hotel —</option>' +
                group('MAKKAH HOTELS', 'Makkah', groups.Makkah) + group('MADINAH HOTELS', 'Madinah', groups.Madinah) + group('OTHER HOTELS', '', groups.Other) +
                '<option value="__self__" data-city="Self"' + (r.city === 'Self' ? ' selected' : '') + '>SELF — type own hotel</option></select>';
        }

        collect() {
            const rows = [];

            this.$el.find('.hk-blk').each((i, el) => {
                const $b = $(el);
                const r = {id: $b.attr('data-id') || '', hotelId: $b.attr('data-hotel-id') || '', on: $b.find('[data-on]').prop('checked')};

                $b.find('[data-f]').each((j, input) => {
                    const key = input.getAttribute('data-f');

                    if (key !== 'hotelPick' && key !== 'selfName') {
                        r[key] = input.value;
                    }
                });

                const pick = $b.find('[data-f="hotelPick"]');
                const chosen = pick.find('option:selected');

                if (pick.val() === '__self__') {
                    r.city = 'Self';
                    r.hotelName = ($b.find('[data-f="selfName"]').val() || '').trim();
                    r.hotelId = '';
                } else {
                    r.hotelName = pick.val() || '';
                    r.city = chosen.attr('data-city') || '';
                    r.hotelId = chosen.attr('data-hid') || '';
                }

                rows.push(r);
            });

            this.rows = rows;
            this.save();
        }

        active() {
            return (this.rows || []).filter(r => r.on !== false && (r.hotelName || r.checkOut))
                .map(r => { const c = Object.assign({}, r); delete c.on; delete c.nights; return c; });
        }

        save() {
            const rows = this.active();

            this.model.set('accommodation', rows.length ? JSON.stringify(rows) : '', {ui: true});
        }

        updateTotals() {
            let total = 0;
            const parts = [];

            this.$el.find('.hk-blk').each((i, el) => {
                const $b = $(el);

                if (!$b.find('[data-on]').prop('checked')) {
                    return;
                }

                const n = nightsOf($b.find('[data-f="checkIn"]').val(), $b.find('[data-f="checkOut"]').val());
                const pick = $b.find('[data-f="hotelPick"]');
                const city = pick.val() === '__self__' ? 'Self' : (pick.find('option:selected').attr('data-city') || '');

                if (pick.val() && n) {
                    parts.push((city || 'Hotel') + ' stay: <b>' + n + ' night' + (n === 1 ? '' : 's') + '</b>');
                }

                total += n;
            });

            this.$el.find('[data-sum]').html(parts.length
                ? parts.join(' &nbsp;→&nbsp; ') + ' &nbsp;|&nbsp; Total: <b>' + total + ' nights</b>'
                : 'Choose the hotels and dates: the stay in each city is calculated here.');
        }

        fetch() {
            if (this.mode === 'edit' && this.$el.find('.hk-blk').length) {
                this.collect();
            }

            const rows = this.active();

            return {accommodation: rows.length ? JSON.stringify(rows) : ''};
        }

        validate() {
            if (this.mode !== 'edit') {
                return false;
            }

            const bad = this.active().find(r => (r.hotelName || r.checkIn || r.checkOut) &&
                (!r.hotelName || !r.checkIn || !r.checkOut || nightsOf(r.checkIn, r.checkOut) < 1));

            if (bad) {
                Espo.Ui.error('Each hotel needs a name, and a check-out date after the check-in date.');

                return true;
            }

            return false;
        }
    }

    AccommodationField.prototype.detailTemplateContent = '<div class="hk-acc-host"></div>';
    AccommodationField.prototype.editTemplateContent = '<div class="hk-acc-host"></div>';
    AccommodationField.prototype.listTemplateContent = '<span></span>';

    return AccommodationField;
});
