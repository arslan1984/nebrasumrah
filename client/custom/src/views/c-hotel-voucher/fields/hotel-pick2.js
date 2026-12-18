define('custom:views/c-hotel-voucher/fields/hotel-pick2', ['views/fields/base'], (Dep) => {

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

        /* Espo 9 declares these as instance fields (undefined), which hide prototype values: set them before init */
        init() {
            this.detailTemplateContent = '<div class="hk-acc-host"></div>';
            this.editTemplateContent = '<div class="hk-acc-host"></div>';
            this.listTemplateContent = '<span></span>';

            super.init();
        }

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
            this.slots = null;
            this.extra = [];

            this.mode === 'edit' ? this.drawEdit(host) : this.drawView(host);
        }

        blankRow(previous, index) {
            /* the usual Umrah sector: Makkah, then Madinah, then Makkah again */
            const sectors = ['Makkah', 'Madinah', 'Makkah'];

            return {
                id: '', hotelId: '', city: sectors[index] || '', hotelName: '', hotelNote: '', view: 'No View', meal: 'RO',
                confirmationNo: '', roomType: '', rooms: 1, sharing: 'Private (Whole Room)', beds: '',
                checkIn: previous ? previous.checkOut : '', checkOut: '', rateSelling: '', rateBuying: ''
            };
        }

        styles() {
            return '<style>' +
                '.hk-acc{width:100%}' +
                '.hk-acc{box-sizing:border-box;max-width:100%;padding:0 2px}.hk-acc table{width:100%;max-width:100%;min-width:0;table-layout:auto;border-collapse:collapse;font-size:12.5px}' +
                '.hk-acc table th,.hk-acc table td{padding-left:8px;padding-right:8px}.hk-acc table td:nth-child(7),.hk-acc table td:nth-child(8){white-space:nowrap}' +
                '.hk-acc th{background:#0a2c55;color:#fff;padding:6px 7px;text-align:left;font-weight:600;white-space:nowrap}' +
                '.hk-acc td{padding:4px 5px;border-bottom:1px solid #e3e9f3;vertical-align:middle}' +
                '.hk-acc td.n{text-align:center;font-weight:700}' +
                '.hk-blk{margin-bottom:8px;border-radius:4px;overflow:hidden;background:#f4f8fb}' +
                '.hk-blk .hd{display:grid;grid-template-columns:260px 3fr 1.2fr .8fr auto;gap:8px;align-items:center;padding:9px 10px;background:#8fd0f7}' +
                '.hk-blk.mk .hd{background:#bfe3d0}.hk-blk.md .hd{background:#efd9b4}.hk-blk.off .hd{background:#e9eef3;grid-template-columns:1fr}.hk-blk.off .hd .hsel,.hk-blk.off .hd>input{display:none}.hk-blk .hd label{font-size:14px;letter-spacing:.5px}' +
                '.hk-blk .hsel{display:flex;gap:6px;flex-wrap:wrap}.hk-blk .hsel select{flex:1.4;min-width:170px}.hk-blk .hsel select.mk{border-left:4px solid #0b5d3b}.hk-blk .hsel select.md{border-left:4px solid #7a4b00}.hk-blk .hsel .selfn{flex:1;display:none}.hk-blk .hsel.self .selfn{display:block}' +
                '.hk-acc .sum{margin-top:8px;padding:10px 14px;border-radius:6px;background:#eaf5fd;border:1px solid #b9defa;font-weight:600;color:#0a2c55}.hk-acc .sum b{color:#0a6a4f}' +
                '.hk-blk .hd label{margin:0;font-weight:700;color:#35516b;white-space:nowrap;cursor:pointer}' +
                '.hk-blk .bd{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;padding:6px 10px 10px}' +
                '.hk-blk.off .bd{display:none}' +
                '.hk-blk .bd small{display:block;color:#4a5d72;font-size:12px;font-weight:600;margin-bottom:2px;white-space:nowrap}' +
                '.hk-blk input,.hk-blk select{width:100%;min-width:0;height:36px;font-size:14px;padding:2px 6px;border:1px solid #c9d4e6;border-radius:4px;background:#fff}' +
                '.hk-blk input[type=checkbox]{width:auto;height:auto;margin-right:5px}' +
                '.hk-acc .tot{text-align:right;font-weight:700;padding:2px 4px}' +
                '.hk-blk .chkbtn{height:32px;padding:0 12px;border:1px solid #0a2c55;background:#0a2c55;color:#fff;border-radius:4px;font-weight:600;white-space:nowrap;cursor:pointer}.hk-blk .chkbtn:disabled{opacity:.6}' +
                '.hk-blk .chk{display:none;padding:7px 12px;font-weight:600;font-size:12.5px;border-top:1px solid #fff}.hk-blk .chk.ok{display:block;background:#dff3e8;color:#14693f}.hk-blk .chk.warn{display:block;background:#fff0c9;color:#7a5200}.hk-blk .chk.full{display:block;background:#fde0e0;color:#a31d1d}.hk-blk .chk.info{display:block;background:#e6eef9;color:#35516b}.hk-blk .chk small{font-weight:400;display:block;color:inherit;opacity:.8;margin:2px 0 0}' +
                '.hk-blk.off .hd .chkbtn{display:none}' +
                '.hk-blk,.hk-blk.mk,.hk-blk.md{background:#fff;border:1px solid #e3eaf4;border-radius:10px;margin-bottom:10px}' +
                '.hk-blk .hd,.hk-blk.mk .hd,.hk-blk.md .hd,.hk-blk.off .hd{background:#f4f7fc;border-bottom:1px solid #e3eaf4}' +
                '.hk-blk.off .hd{border-bottom:0;padding:12px 14px}' +
                '.hk-blk .hd label,.hk-blk.mk .hd label,.hk-blk.md .hd label{color:#0a2c55;font-size:14px;font-weight:700}' +
                '.hk-acc .sum{background:#f4f7fc;border:1px solid #e3eaf4;color:#35516b;font-weight:600}.hk-acc .sum b{color:inherit}' +
                '.hk-blk .hsel select.mk,.hk-blk .hsel select.md{border-left:1px solid #c9d4e6}' +
                '.hk-add-leg,.hk-add-leg:focus{height:36px;padding:0 16px;border:1px solid #dbe4f0;background:#fff;color:#0e3d73;border-radius:10px;font-weight:600;font-size:14px;cursor:pointer;box-shadow:none}.hk-add-leg:hover{background:#f4f7fc;border-color:#d9b25f;color:#0e3d73}.hk-add-leg .fas{margin-right:6px}' +
                '.hk-blk .chkbtn{background:#fff;color:#0a2c55;border:1px solid #cfd9ea}.hk-blk .chkbtn:hover{background:#f4f7fc}' +
                '.hk-blk .hd label input[type=checkbox]{width:16px;height:16px;vertical-align:-3px;margin-right:8px;accent-color:#0a2c55}' +
                '@media(max-width:1100px){.hk-blk .hd{grid-template-columns:1fr 1fr}.hk-blk .bd{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}}' +
                '@media(max-width:700px){.hk-blk .hd{grid-template-columns:1fr}}' +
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
                    '</td><td>' + esc(r.confirmationNo) + '</td><td>' + esc(r.roomType) + (r.rooms > 1 ? ' × ' + esc(r.rooms) : '') + (r.sharing ? ' <small>(' + esc(r.sharing) + (r.beds ? ', ' + esc(r.beds) + ' bed' + (r.beds > 1 ? 's' : '') : '') + ')</small>' : '') +
                    '</td><td>' + fmt(r.checkIn) + '</td><td>' + fmt(r.checkOut) + '</td><td class="n">' + n + '</td></tr>';
            });

            host.html(html + '</tbody><tfoot><tr><td colspan="8" style="text-align:right">Total nights</td><td class="n">' + total + '</td></tr></tfoot></table></div>');
        }

        /* Makkah (first stay), Madinah, Makkah (second stay, after Madinah) */
        sectorList() {
            const list = [
                {city: 'Makkah', label: 'MAKKAH', cls: 'mk'},
                {city: 'Madinah', label: 'MADINAH', cls: 'md'},
                {city: 'Makkah', label: 'MAKKAH — second stay (after Madinah)', cls: 'mk'},
                {city: 'Madinah', label: 'MADINAH — second stay (after Makkah)', cls: 'md'}
            ];

            /* extra legs: any city, any hotel */
            for (let i = 4; i < (this.slots || []).length; i++) {
                list.push({city: '', label: 'EXTRA STAY ' + (i - 3), cls: 'mk', extra: true});
            }

            return list;
        }

        /* hotel lines (any order) -> the three sectors; whatever does not fit is kept in "extra" */
        toSlots(rows) {
            const slots = [null, null, null, null];
            const extra = [];

            (rows || []).filter(r => r && (r.hotelName || r.checkIn || r.checkOut)).forEach(r => {
                const c = r.city || cityOfHotel({name: r.hotelName, city: ''});
                let idx;

                if (c === 'Madinah') {
                    idx = !slots[1] ? 1 : 3;
                } else if (c === 'Makkah') {
                    idx = !slots[0] ? 0 : 2;
                } else {
                    idx = [0, 1, 2, 3].find(k => !slots[k]);
                }

                if (idx === undefined || slots[idx]) {
                    extra.push(r);
                } else {
                    slots[idx] = Object.assign({}, r, {on: true});
                }
            });

            return {slots, extra};
        }

        drawEdit(host) {
            const rooms = ['Sharing Bed', 'Double Bed', 'Triple Bed', 'Quad Bed', 'Quint Bed', 'Single Bed', 'Six Bed', 'Family Room', 'Suite'];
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

            if (!this.slots) {
                const t = this.toSlots(this.rows);

                /* hotel lines that do not fit Makkah / Madinah / Makkah become extra legs of their own */
                this.slots = t.slots.concat(t.extra.map(r => Object.assign({}, r, {on: true})));
                this.extra = [];
            }

            let html = this.styles() + '<div class="hk-acc">';

            this.sectorList().forEach((sec, i) => {
                const r = this.slots[i] || {};
                const on = r.on !== undefined ? !!r.on : false;

                html += '<div class="hk-blk ' + sec.cls + (on ? '' : ' off') + '" data-i="' + i + '" data-city="' + sec.city + '"' + (sec.extra ? ' data-extra="1"' : '') + ' data-id="' + esc(r.id) + '" data-hotel-id="' + esc(r.hotelId) + '">' +
                    '<div class="hd"><label><input type="checkbox" data-on' + (on ? ' checked' : '') + '> ' + sec.label + '</label>' +
                    '<div class="hsel' + (r.city === 'Self' ? ' self' : '') + '">' + this.hotelCell(r, sec.city) +
                    '<input class="selfn" data-f="selfName" value="' + esc(r.city === 'Self' ? r.hotelName : '') + '" placeholder="Own hotel name"></div>' +
                    '<input data-f="hotelNote" value="' + esc(r.hotelNote) + '" placeholder="Hotel Note">' +
                    '<input data-f="brn" value="' + esc(r.brn) + '" placeholder="BRN">' +
                    '<div style="display:flex;gap:6px;align-items:center"><button type="button" class="chkbtn" data-check><i class="fas fa-search"></i> Check availability</button>' +
                    (sec.extra ? '<button type="button" class="chkbtn" data-del-leg title="Remove this stay">✕ Remove</button>' : '') + '</div></div>' +
                    '<div class="chk" data-chk></div>' +
                    '<div class="bd">' +
                    '<div><small>Check-in *</small><input data-f="checkIn" type="date" min="2000-01-01" max="2100-12-31" value="' + esc(String(r.checkIn || '').slice(0, 10)) + '"></div>' +
                    '<div><small>Nights</small><input data-f="nights" type="number" min="1" value="' + (nightsOf(r.checkIn, r.checkOut) || '') + '"></div>' +
                    '<div><small>Check-out *</small><input data-f="checkOut" type="date" min="2000-01-01" max="2100-12-31" value="' + esc(String(r.checkOut || '').slice(0, 10)) + '"></div>' +
                    '<div><small>Room Type</small><select data-f="roomType">' + opt(rooms, r.roomType, '— Select —') + '</select></div>' +
                    '<div><small>Qty</small><input data-f="rooms" type="number" min="1" value="' + esc(r.rooms || 1) + '"></div>' +
                    '<div><small>Sharing Type</small><select data-f="sharing">' + opt(['Private (Whole Room)', 'Family', 'Male Sharing', 'Female Sharing'], r.sharing || 'Private (Whole Room)') + '</select></div>' +
                    '<div><small>Beds</small><input data-f="beds" type="number" min="1" value="' + esc(r.beds || '') + '" placeholder="Beds"></div>' +
                    '<div class="hk-shwarn" data-shwarn style="grid-column:1/-1;font-size:12px;color:#b45309"></div>' +
                    '<div><small>Confirm No</small><input data-f="confirmationNo" value="' + esc(r.confirmationNo) + '"></div>' +
                    '<div><small>View Type</small><select data-f="view">' + opt(views, r.view || 'No View', '') + '</select></div>' +
                    '<div><small>Meal Plan</small><select data-f="meal">' + opt(meals, r.meal || 'RO', '') + '</select></div>' +
                    '</div></div>';
            });

            html += '<div style="margin:2px 0 10px"><button type="button" class="btn btn-default hk-add-leg" data-add-leg><span class="fas fa-plus"></span> Add another stay (more legs)</button></div>';

            html += '<div class="sum" data-sum></div></div>';

            host.html(html);
            host.find('.hk-blk').each((i, el) => { $(el).data('prevOut', $(el).find('[data-f="checkOut"]').val() || ''); });
            this.updateTotals();
            this.friAsked = this.friAsked || {};
            host.find('.hk-blk').each((i, el) => {
                ['checkIn', 'checkOut'].forEach(f => {
                    const v = $(el).find('[data-f="' + f + '"]').val();

                    if (v && this.isFriday(v)) {
                        this.friAsked[i + f + v] = true;
                    }
                });
            });
            host.off('.hkacc');

            host.on('click.hkacc', '[data-check]', (e) => this.checkAvailability($(e.currentTarget).closest('.hk-blk')));

            host.on('click.hkacc', '[data-add-leg]', () => {
                this.collect();

                const last = (this.slots || []).filter(r => r && r.on !== false && r.checkOut).pop();

                this.slots.push({
                    id: '', hotelId: '', city: '', hotelName: '', hotelNote: '', view: 'No View', meal: 'RO', confirmationNo: '',
                    roomType: '', rooms: 1, sharing: 'Private (Whole Room)', beds: '', checkIn: last ? last.checkOut : '', checkOut: '', on: true
                });
                this.drawEdit(host);
                host.find('.hk-blk').last().find('select[data-f="hotelPick"]').focus();
            });

            host.on('click.hkacc', '[data-del-leg]', (e) => {
                const i = parseInt($(e.currentTarget).closest('.hk-blk').attr('data-i'), 10);

                this.collect();
                this.slots.splice(i, 1);
                this.rows = this.slots.concat(this.extra || []);
                this.save();
                this.drawEdit(host);
            });

            host.on('change.hkacc', '[data-on]', (e) => {
                const blk = $(e.target).closest('.hk-blk');

                blk.toggleClass('off', !e.target.checked);

                if (e.target.checked) {
                    /* ask for the dates: the previous sector's check-out is offered as check-in */
                    const prev = blk.prevAll('.hk-blk:not(.off)').first();
                    const inp = blk.find('[data-f="checkIn"]');

                    if (!inp.val() && prev.length && prev.find('[data-f="checkOut"]').val()) {
                        inp.val(prev.find('[data-f="checkOut"]').val());
                    } else if (!inp.val() && !prev.length) {
                        const fl = (n) => { const el = document.querySelector('input[data-name="' + n + '"]'); const m = el ? /^(\d{2})-(\d{2})-(\d{4})/.exec(el.value) : null; return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; };
                        const iso = fl('depArrivalAt') || fl('depDepartureAt');

                        if (iso) { inp.val(iso); }
                    }

                    inp.focus();
                }

                this.collect();
                this.updateTotals();
            });

            host.on('input.hkacc change.hkacc', 'input[data-f],select[data-f]', (e) => {
                this.shareWarn && this.shareWarn($(e.currentTarget).closest('.hk-blk'));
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

                /* a finished stay hands its check-out to the next ticked sector as its check-in (and moves that stay along) */
                if (field === 'checkOut' || field === 'nights' || field === 'checkIn') {
                    this.cascade(blk);
                }

                this.collect();
                this.updateTotals();

                if (e.type === 'change' && (field === 'checkIn' || field === 'checkOut' || field === 'nights')) {
                    this.fridayCheck(host);
                }
            });
        }

        isFriday(v) {
            return !!v && validDate(v) && new Date(v + 'T00:00:00Z').getUTCDay() === 5;
        }

        /* a check-in / check-out on a Friday: ask once whether the voucher should still be made (there is no transport that day) */
        fridayCheck(host) {
            if (this.friBusy) {
                return;
            }

            this.friAsked = this.friAsked || {};

            let found = null;

            host.find('.hk-blk:not(.off)').each((i, el) => {
                ['checkIn', 'checkOut'].forEach(f => {
                    const inp = $(el).find('[data-f="' + f + '"]');
                    const v = inp.val();

                    if (!found && this.isFriday(v) && !this.friAsked[i + f + v]) {
                        found = {inp: inp, key: i + f + v, v: v, what: f === 'checkIn' ? 'Check-in' : 'Check-out', city: $(el).attr('data-city') || ''};
                    }
                });
            });

            if (!found) {
                return;
            }

            this.friBusy = true;

            const done = (yes) => {
                this.friBusy = false;
                $('.hk-fri-ov').remove();

                if (yes) {
                    this.friAsked[found.key] = true;
                } else {
                    found.inp.val('').trigger('change');
                }

                this.fridayCheck(host);
            };

            $('.hk-fri-ov').remove();
            $('body').append('<div class="hk-fri-ov" style="position:fixed;inset:0;z-index:20000;background:rgba(8,20,48,.55);display:flex;align-items:center;justify-content:center;padding:16px">' +
                '<div style="background:#fff;border-radius:14px;border-top:5px solid #d9b25f;max-width:420px;width:100%;padding:20px 22px;box-shadow:0 20px 60px rgba(0,0,0,.4);font-family:inherit">' +
                '<div style="font-size:17px;font-weight:800;color:#0a2c55;margin-bottom:8px"><i class="fas fa-triangle-exclamation" style="color:#d9a02f;margin-right:8px"></i>No transport on Friday</div>' +
                '<div style="color:#35516b;font-size:14px;line-height:1.5;margin-bottom:16px">' + esc(found.what) + ' ' + (found.city ? '(' + esc(found.city) + ') ' : '') + 'is on <b>Friday ' + esc(fmt(found.v)) + '</b>. There is no transport on Fridays.<br>Would you still like to create the voucher?</div>' +
                '<div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" data-no style="border:1px solid #cfd9ea;background:#fff;color:#0a2c55;border-radius:8px;padding:8px 22px;font-weight:700;cursor:pointer">No</button>' +
                '<button type="button" data-yes style="border:1px solid #d9b25f;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border-radius:8px;padding:8px 22px;font-weight:800;cursor:pointer">Yes</button></div></div></div>');
            $('.hk-fri-ov [data-yes]').on('click', () => done(true));
            $('.hk-fri-ov [data-no]').on('click', () => done(false));
        }

        cascade(blk) {
            const out = blk.find('[data-f="checkOut"]').val();
            const was = blk.data('prevOut') || '';

            blk.data('prevOut', out || '');

            if (!out) {
                return;
            }

            const next = blk.nextAll('.hk-blk:not(.off)').first();

            if (!next.length) {
                return;
            }

            const inp = next.find('[data-f="checkIn"]');

            /* only when the next check-in is empty or was still the old automatic one: a date typed by hand stays */
            if (inp.val() && inp.val() !== was && inp.val() !== out) {
                return;
            }

            inp.val(out);

            const n = parseInt(next.find('[data-f="nights"]').val(), 10);

            if (n > 0 && n <= 366) {
                next.find('[data-f="checkOut"]').val(addDays(out, n));
            } else {
                next.find('[data-f="nights"]').val(nightsOf(out, next.find('[data-f="checkOut"]').val()) || '');
            }

            this.cascade(next);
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
                checkIn: val('checkIn'), checkOut: val('checkOut'), roomType: val('roomType'), qty: val('rooms') || 1, sharing: val('sharing'), beds: val('beds'),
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

        shareWarn($b) {
            const sh = $b.find('[data-f="sharing"]').val() || '';
            const box = $b.find('[data-shwarn]');
            let rows = [];

            try { rows = JSON.parse(this.model.get('mutamers') || '[]') || []; } catch (e) { rows = []; }

            const g = x => String(x.gender || '').trim().toLowerCase();
            const males = rows.filter(x => g(x).charAt(0) === 'm').length;
            const females = rows.filter(x => g(x).charAt(0) === 'f').length;
            let msg = '';

            if (sh === 'Male Sharing' && females) {
                msg = 'Warning: this voucher has ' + females + ' female mutamer(s) - Male Sharing rooms must be men only.';
            } else if (sh === 'Female Sharing' && males) {
                msg = 'Warning: this voucher has ' + males + ' male mutamer(s) - Female Sharing rooms must be women only.';
            } else if (sh === 'Family' && (rows.length < 2)) {
                msg = 'Note: Family needs a whole empty room (no other guests in it).';
            } else if (sh === 'Male Sharing' || sh === 'Female Sharing') {
                msg = 'Bed sharing: only ' + (sh === 'Male Sharing' ? 'men' : 'women') + ' may share this room until all beds are released.';
            }

            box.text(msg);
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

        hotelCell(r, sector) {
            const list = this.hotels.filter(h => {
                const c = cityOfHotel(h);

                return sector === '' || c === sector || c === '';
            });

            if (r.city !== 'Self' && r.hotelName && !list.some(h => h.name === r.hotelName)) {
                list.push({id: r.hotelId || '', name: r.hotelName, city: sector || r.city || ''});
            }

            return '<select data-f="hotelPick"><option value="">— Hotel ' + (sector === 'Madinah' ? 'Madina' : sector === '' ? '(any city)' : 'Makkah') + ' —</option>' +
                list.map(h => '<option value="' + esc(h.name) + '" data-hid="' + esc(h.id) + '" data-city="' + (sector || cityOfHotel(h) || 'Makkah') + '"' +
                    (r.city !== 'Self' && h.name === r.hotelName ? ' selected' : '') + '>' + esc(h.name) + '</option>').join('') +
                '<option value="__self__" data-city="Self"' + (r.city === 'Self' ? ' selected' : '') + '>SELF — type own hotel</option></select>';
        }

        collect() {
            const slots = [];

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
                    r.city = chosen.attr('data-city') || $b.attr('data-city') || '';
                    r.hotelId = chosen.attr('data-hid') || '';
                }

                slots.push(r);
            });

            this.slots = slots;
            this.rows = slots.concat(this.extra || []);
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
            const byCity = {};

            this.$el.find('.hk-blk').each((i, el) => {
                const $b = $(el);

                if (!$b.find('[data-on]').prop('checked')) {
                    return;
                }

                const n = nightsOf($b.find('[data-f="checkIn"]').val(), $b.find('[data-f="checkOut"]').val());
                const city = $b.attr('data-city') || $b.find('[data-f="hotelPick"] option:selected').attr('data-city') || 'Stay';
                const picked = $b.find('[data-f="hotelPick"]').val() === '__self__' ? ($b.find('[data-f="selfName"]').val() || '').trim() : $b.find('[data-f="hotelPick"]').val();

                if (picked && n) {
                    parts.push(city + ' stay: <b>' + n + ' night' + (n === 1 ? '' : 's') + '</b>');
                    byCity[city] = (byCity[city] || 0) + n;
                    total += n;
                }
            });

            const cityText = Object.keys(byCity).map(c => c + ' <b>' + byCity[c] + '</b>').join(' + ');

            this.$el.find('[data-sum]').html(parts.length
                ? parts.join(' &nbsp;→&nbsp; ') + ' &nbsp;|&nbsp; Total: <b>' + total + ' nights</b>' + (Object.keys(byCity).length > 1 || parts.length > Object.keys(byCity).length ? ' (' + cityText + ')' : '')
                : 'Tick Makkah and / or Madinah, then choose the hotel and the check-in / check-out dates.');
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
