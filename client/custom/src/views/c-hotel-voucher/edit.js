define('custom:views/c-hotel-voucher/edit', ['views/edit'], (Dep) => {

    /* Fills the voucher form the moment a reservation (booking) is picked. The server repeats the same
       logic when the voucher is saved, so the saved voucher is always complete. */
    return class extends Dep {

        setup() {
            super.setup();

            this.listenTo(this.model, 'change:bookingId', () => this.fillFromBooking());
            this.listenTo(this.model, 'change:mutamers', () => this.hkMirror());
            this.listenTo(this.model, 'change:bookingId', () => setTimeout(() => this.hkLockBooking(), 400));

            if (this.model.get('bookingId') && this.model.isNew()) {
                this.fillFromBooking();
            }
        }

        /* every word starts with a capital letter, even when typed small (names, notes, hotel names) */
        afterRender() {
            super.afterRender();

            this.hkMoveButtonsToBottom();
            this.hkLockAuto();
            this.hkCompact();
            this.hkDmyDates();
            this.hkFlightToHotel();

            const sel = 'input[data-name="familyHead"],textarea[data-name="guestNames"],textarea[data-name="specialInstructions"],' +
                'input[data-f="name"],input[data-f="hotelNote"],input[data-f="selfName"]';

            this.$el.off('input.hkcap').on('input.hkcap', sel, (e) => {
                const el = e.currentTarget;
                const v = el.value;
                const up = v.replace(/(^|[\s(\/\-.,])(\p{Ll})/gu, (m, a, b) => a + b.toUpperCase());

                if (up !== v) {
                    const pos = el.selectionStart;

                    el.value = up;

                    try {
                        el.setSelectionRange(pos, pos);
                    } catch (err) {
                        // not a text input
                    }

                    $(el).trigger('change');
                }
            });
        }


        /* Everything in Voucher Detail except Customer and IATA is filled by the system: the Guests list gives family head, passport,
           adults / childs / infants, pax and beds, and the voucher date is the day it is made. They are shown as locked text, and the
           numbers update live as guests are added (the server works out the same values when the voucher is saved). */
        hkMirror() {
            window.__hkMirror = (window.__hkMirror || 0) + 1;
            window.__hkModel = this.model;
            let rows = [];

            try {
                rows = JSON.parse(this.model.get('mutamers') || '[]');
            } catch (e) {
                rows = [];
            }

            rows = (Array.isArray(rows) ? rows : []).filter((r) => r && ((r.name || '').trim() !== '' || (r.passport || '').trim() !== ''));

            if (!rows.length) {
                return;
            }

            const head = rows.find((r) => r.head) || rows[0];

            const c = {Adult: 0, Child: 0, Infant: 0};
            let beds = 0;

            rows.forEach((r) => {
                const t = r.paxType || 'Adult';

                c[c[t] === undefined ? 'Adult' : t]++;
                beds += r.bed === 'No' ? 0 : 1;
            });

            this.model.set({
                familyHead: ((head.name || '').trim()) || this.model.get('familyHead') || '',
                passportNo: ((head.passport || '').trim()) || this.model.get('passportNo') || '',
                adults: c.Adult, children: c.Child, infants: c.Infant, pax: rows.length, beds: beds
            });

            const rv = this.getRecordView ? this.getRecordView() : null;

            if (rv && rv.getFieldView) {
                ['familyHead', 'passportNo', 'adults', 'children', 'infants', 'pax', 'beds'].forEach((f) => {
                    const v = rv.getFieldView(f);

                    if (v && v.reRender && v.isRendered && v.isRendered()) {
                        v.reRender();
                    }
                });
            }
        }

        hkLockBooking() {
            this.hkMirror();
        }

        hkPax() {
            this.hkMirror();
        }

        hkLockAuto() {
            if (this.model.isNew()) {
                const d = new Date(), p = (x) => String(x).padStart(2, '0');

                this.model.set('voucherDate', d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()));
            }

            this.hkMirror();

            const rv = this.getRecordView ? this.getRecordView() : null;

            if (!rv || !rv.setFieldReadOnly) {
                return;
            }

            ['booking', 'voucherDate', 'familyHead', 'passportNo', 'adults', 'children', 'infants', 'pax', 'beds'].forEach((f) => {
                try {
                    rv.setFieldReadOnly(f);
                } catch (e) { /* field not on this layout */ }
            });
        }

        /* hotel and transport dates are shown and typed as DD-MM-YYYY, exactly like the flight dates (the value kept inside stays YYYY-MM-DD) */
        hkDmyDates() {
            const host = this.$el.get(0);

            if (!host || this.hkDmyOn) {
                return;
            }

            this.hkDmyOn = true;

            const nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
            const toText = (iso) => {
                const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));

                return m ? m[3] + '-' + m[2] + '-' + m[1] : '';
            };
            const toIso = (txt) => {
                const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(txt || ''));

                if (!m) {
                    return '';
                }

                const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1]));

                return d.getUTCFullYear() === +m[3] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[1] ? m[3] + '-' + m[2] + '-' + m[1] : '';
            };

            const css = '.hk-dw{position:relative;display:block}.hk-dw>input[type=text]{padding-right:32px!important}' +
                '.hk-dw .hk-dcal{position:absolute;right:1px;top:1px;bottom:1px;width:30px;border:0;background:transparent;color:#0a2c55;cursor:pointer;padding:0;font-size:14px;line-height:1}' +
                '.hk-dw .hk-dcal:hover{color:#b8902f}.hk-dw .hk-dpick{position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:0;pointer-events:none;border:0;padding:0}';

            if (!document.getElementById('hk-dmy-css')) {
                const st = document.createElement('style');

                st.id = 'hk-dmy-css';
                st.textContent = css;
                document.head.appendChild(st);
            }

            const convert = (old) => {
                const iso = old.value || '';
                const t = document.createElement('input');

                t.type = 'text';
                t.className = old.className;
                t.setAttribute('data-f', old.getAttribute('data-f'));
                t.setAttribute('placeholder', 'DD-MM-YYYY');
                t.setAttribute('maxlength', '10');
                t.setAttribute('inputmode', 'numeric');
                t.setAttribute('autocomplete', 'off');
                t.setAttribute('data-hkd', '1');

                /* jQuery .val() and the existing code keep reading and writing YYYY-MM-DD */
                Object.defineProperty(t, 'value', {
                    configurable: true,
                    get() { return toIso(nativeValue.get.call(t)); },
                    set(v) { nativeValue.set.call(t, toText(v)); }
                });
                nativeValue.set.call(t, toText(iso));

                const wrap = document.createElement('span');
                const btn = document.createElement('button');
                const pick = document.createElement('input');

                wrap.className = 'hk-dw';
                btn.type = 'button';
                btn.className = 'hk-dcal';
                btn.tabIndex = -1;
                btn.title = 'Pick a date';
                btn.innerHTML = '<i class="far fa-calendar-alt"></i>';
                pick.type = 'date';
                pick.className = 'hk-dpick';
                pick.tabIndex = -1;
                pick.min = '2000-01-01';
                pick.max = '2100-12-31';

                btn.addEventListener('click', () => {
                    pick.value = t.value || '';

                    try { pick.showPicker(); } catch (e) { pick.focus(); pick.click(); }
                });
                pick.addEventListener('change', () => {
                    if (pick.value) {
                        t.value = pick.value;
                        t.dispatchEvent(new Event('input', {bubbles: true}));
                        t.dispatchEvent(new Event('change', {bubbles: true}));
                    }
                });
                t.addEventListener('input', () => {
                    /* typing 28102026 becomes 28-10-2026 */
                    const raw = nativeValue.get.call(t);
                    const digits = raw.replace(/\D/g, '').slice(0, 8);
                    let out = digits;

                    if (digits.length > 4) { out = digits.slice(0, 2) + '-' + digits.slice(2, 4) + '-' + digits.slice(4); }
                    else if (digits.length > 2) { out = digits.slice(0, 2) + '-' + digits.slice(2); }

                    if (out !== raw) {
                        nativeValue.set.call(t, out);
                    }
                });

                wrap.appendChild(t);
                wrap.appendChild(btn);
                wrap.appendChild(pick);
                old.parentNode.replaceChild(wrap, old);
            };

            let busy = false;
            const run = () => {
                if (busy) { return; }
                busy = true;
                host.querySelectorAll('.hk-acc input[type=date][data-f],.hk-tr input[type=date][data-f]').forEach(convert);
                busy = false;
            };

            run();

            if (window.MutationObserver) {
                this.hkDmyObs = new MutationObserver(() => run());
                this.hkDmyObs.observe(host, {childList: true, subtree: true});
            }
        }

        /* the flight date is offered as the first hotel check-in (a date typed by hand in the hotel section is never replaced) */
        hkFlightToHotel() {
            if (this.hkFlightOn) {
                return;
            }

            this.hkFlightOn = true;

            const flightDate = () => {
                const read = (n) => {
                    const el = this.$el.find('input[data-name="' + n + '"]').get(0);
                    const m = el ? /^(\d{2})-(\d{2})-(\d{4})/.exec(el.value) : null;

                    return m ? m[3] + '-' + m[2] + '-' + m[1] : '';
                };

                return read('depArrivalAt') || read('depDepartureAt');
            };

            const apply = () => {
                const iso = flightDate();
                const blk = this.$el.find('.hk-acc .hk-blk:not(.off)').first();

                if (!iso || !blk.length) {
                    return;
                }

                const inp = blk.find('[data-f="checkIn"]').get(0);

                if (!inp || (inp.value && inp.value !== this.hkAutoIn)) {
                    return;
                }

                this.hkAutoIn = iso;
                inp.value = iso;
                inp.dispatchEvent(new Event('input', {bubbles: true}));
                inp.dispatchEvent(new Event('change', {bubbles: true}));
            };

            this.hkApplyFlightDate = apply;
            this.$el.off('change.hkfl').on('change.hkfl', 'input[data-name="depDepartureAt"],input[data-name="depArrivalAt"]', () => setTimeout(apply, 50));
        }

        /* Save / Cancel / actions sit at the end of the form, not at the top */
        hkMoveButtonsToBottom() {
            /* the form itself is drawn a moment after this view, and again after some saves: keep watching */
            if (this.hkObserver) {
                this.hkObserver.disconnect();
            }

            const host = this.$el.get(0);

            if (host && window.MutationObserver) {
                this.hkObserver = new MutationObserver(() => {
                    this.hkObserver.disconnect();
                    this.hkPlaceButtons();
                    this.hkObserver.observe(host, {childList: true, subtree: true});
                });

                this.hkObserver.observe(host, {childList: true, subtree: true});
            }

            this.hkPlaceButtons();
        }

        onRemove() {
            if (this.hkObserver) {
                this.hkObserver.disconnect();
            }

            super.onRemove();
        }

        hkPlaceButtons() {
            const root = this.$el.get(0);
            const record = root && root.querySelector('.record');

            if (!record) {
                return;
            }

            const bars = Array.from(record.querySelectorAll('.detail-button-container'));

            bars.forEach(bar => {
                bar.classList.add('hk-bottom-actions');

                if (bar.parentElement !== record) {
                    record.appendChild(bar);
                }
            });

            const css = '.hk-bottom-actions{position:static!important;clear:both;display:block;' +
                'background:#fff;border:1px solid #e3eaf4;border-top:3px solid #d9b25f;padding:12px 16px!important;margin:16px 0 8px!important;width:auto!important;' +
                'box-shadow:0 4px 14px rgba(10,44,85,.08);border-radius:12px}' +
                '.hk-bottom-actions.hidden{display:none!important}' +
                '.hk-bottom-actions .sub-container{position:static!important;width:auto!important;padding:0!important;background:transparent!important}' +
                '.hk-bottom-actions .actions-btn-group{display:flex!important;flex-wrap:wrap;gap:8px;align-items:center;float:none!important}' +
                '.hk-bottom-actions .dropdown-toggle{display:none!important}' +
                '.hk-bottom-actions .dropdown-menu{display:contents!important;position:static!important;float:none!important;border:0!important;box-shadow:none!important;background:transparent!important;margin:0!important;padding:0!important;min-width:0!important}' +
                '.hk-bottom-actions .dropdown-menu>li{display:block!important;list-style:none;margin:0!important;padding:0!important}' +
                '.hk-bottom-actions .dropdown-menu>li.divider{display:none!important}' +
                '.hk-bottom-actions .dropdown-menu>li>a,.hk-bottom-actions .btn{display:inline-block;padding:8px 16px!important;border-radius:10px!important;border:1px solid #cfd9ea!important;' +
                'background:#f4f7fc!important;color:#0a2c55!important;font-weight:700;font-size:13px;text-decoration:none!important;cursor:pointer;min-width:0}' +
                '.hk-bottom-actions .btn-primary,.hk-bottom-actions [data-action=save]{background:#0a2c55!important;color:#fff!important;border-color:#0a2c55!important}' +
                '.hk-bottom-actions .btn-danger,.hk-bottom-actions [data-action=remove]{color:#c2272d!important}' +
                '.hk-bottom-actions .dropdown-menu>li>a:hover,.hk-bottom-actions .btn:hover{border-color:#d9b25f!important;background:#fff!important}' +
                '';
            let st = document.getElementById('hk-bottom-actions-css');

            if (!st) {
                st = document.createElement('style');
                st.id = 'hk-bottom-actions-css';
                document.head.appendChild(st);
            }

            if (st.textContent !== css) {
                st.textContent = css;
            }
        }

        /* compact form: tighter spacing, and a new voucher does not show empty read-only booking / totals fields */
        hkCompact() {
            this.$el.addClass('hk-vf');

            const css = '.hk-vf .panel-body{padding:10px 16px 6px!important}' +
                '.hk-vf .panel-heading{padding:7px 14px!important;min-height:0!important}' +
                '.hk-vf .row>.cell{margin-bottom:4px!important}' +
                '.hk-vf .form-group{margin-bottom:6px!important}' +
                '.hk-vf .cell>label.control-label,.hk-vf .cell .control-label{font-size:10.5px!important;margin-bottom:2px!important;line-height:1.3}' +
                '.hk-vf .form-control,.hk-vf .selectize-input,.hk-vf .input-group .btn{min-height:32px;height:32px;padding-top:4px;padding-bottom:4px}' +
                '.hk-vf textarea.form-control{height:auto;min-height:60px}' +
                '.hk-vf .panel{margin-bottom:10px!important}' +
                /* one look for flights, accommodation and transport: same labels, same boxes, same cards */
                '.hk-vf .cell>label.control-label,.hk-vf .cell .control-label,.hk-vf .hk-tr .tb label,.hk-vf .hk-tr .tb small,.hk-vf .hk-acc .bd label,.hk-vf .hk-acc .bd small{' +
                'display:block;font-size:10.5px!important;font-weight:600!important;letter-spacing:.05em;text-transform:uppercase;color:#5f7391!important;margin:0 0 3px!important}' +
                '.hk-vf .form-control,.hk-vf .selectize-input,.hk-vf .hk-tr select,.hk-vf .hk-tr input:not([type=checkbox]),.hk-vf .hk-acc select,.hk-vf .hk-acc input:not([type=checkbox]){' +
                'height:34px!important;min-height:34px!important;border:1px solid #cfd9e8!important;border-radius:8px!important;background:#fff!important;font-size:13px!important;color:#10243f!important;box-shadow:none!important}' +
                '.hk-vf .hk-tr select,.hk-vf .hk-tr input:not([type=checkbox]),.hk-vf .hk-acc select,.hk-vf .hk-acc input:not([type=checkbox]){padding:0 10px!important;width:100%}' +
                '.hk-vf .hk-acc .hk-blk,.hk-vf .hk-tr .tc{background:#f7f9fd!important;border:1px solid #e3eaf4!important;border-radius:10px!important;margin:0 0 8px!important;overflow:hidden}' +
                '.hk-vf .hk-acc .hd,.hk-vf .hk-tr .th{padding:8px 12px!important;background:#eef3fb!important;border-bottom:1px solid #e3eaf4!important;font-size:12px!important;font-weight:800!important;letter-spacing:.06em;text-transform:uppercase;color:#0a2c55!important}' +
                '.hk-vf .hk-acc .hd label,.hk-vf .hk-tr .th label{font-size:12px!important;font-weight:800!important;letter-spacing:.06em;text-transform:uppercase;color:#0a2c55!important;margin:0!important;display:inline-flex;align-items:center;gap:8px}' +
                '.hk-vf .hk-acc .bd,.hk-vf .hk-tr .tb{padding:10px 12px!important}';
            let st = document.getElementById('hk-vf-css');

            if (!st) {
                st = document.createElement('style');
                st.id = 'hk-vf-css';
                document.head.appendChild(st);
            }

            if (st.textContent !== css) {
                st.textContent = css;
            }

            if (!this.model.isNew()) {
                return;
            }

            const rv = this.getRecordView && this.getRecordView();

            ['hkConfirmation', 'hkRooms', 'hkStatus', 'posted', 'adminOverride', 'hkMessage', 'totalSelling', 'totalBuying', 'profit',
                'balance', 'paymentStatus', 'profitPkr', 'profitSar', 'balancePkr', 'balanceSar'].forEach(f => {
                if (rv && rv.hideField) { rv.hideField(f); }
            });

            this.$el.find('.panel').each(function () {
                const t = (this.querySelector('.panel-title') || {}).textContent || '';

                if (/Hotel Kurki Booking/i.test(t)) { this.style.display = 'none'; }
            });
        }

        line(notes, label) {
            const match = new RegExp('^\\s*' + label + '\\s*[:=]\\s*(.+?)\\s*$', 'mi').exec(notes || '');

            return match ? match[1].trim() : '';
        }

        /* every hotel row of the scanned voucher ("## ACCOMMODATION" in the booking notes) */
        accommodationFromNotes(notes, beds) {
            const months = {jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12};
            const pad = (n) => String(n).padStart(2, '0');
            const date = (t) => {
                t = (t || '').trim();

                let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(t);

                if (m) {
                    return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
                }

                m = /^(\d{1,2})[-\/. ](\d{1,2})[-\/. ](\d{4}|\d{2})(?![\d:])/.exec(t);

                if (m) {
                    return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad(m[2]) + '-' + pad(m[1]);
                }

                m = /(\d{1,2})[-\/. ]*([A-Za-z]{3})[a-z]*(?:[-\/., ]\s*(\d{4}|\d{2})(?![\d:]))?/.exec(t);

                if (m && months[m[2].toLowerCase()]) {
                    let year = m[3] ? (m[3].length === 2 ? 2000 + parseInt(m[3], 10) : parseInt(m[3], 10)) : new Date().getFullYear();
                    const month = months[m[2].toLowerCase()];

                    /* no year written ("26-Nov"): the next such date, up to two months back */
                    if (!m[3] && new Date(year, month - 1, parseInt(m[1], 10)) < new Date(Date.now() - 60 * 86400000)) {
                        year++;
                    }

                    return year + '-' + pad(month) + '-' + pad(m[1]);
                }

                return '';
            };
            const cityOf = (t) => /madin|medin|hamoud|nebras|burj\s*hak/i.test(t) ? 'Madinah' : /makk|mecca|masarat|wedam|white\s*lion|nada\s*hijra|khalil/i.test(t) ? 'Makkah' : '';
            const names = {1: 'Single', 2: 'Double', 3: 'Triple', 4: 'Quad', 5: 'Quint'};
            const rows = [];
            let inside = false;

            (notes || '').split(/\r?\n/).forEach(raw => {
                const line = raw.trim();
                let m = /^##\s*(.*)$/.exec(line);

                if (m) {
                    inside = /accommodation|hotel/i.test(m[1]);

                    return;
                }

                m = /^\d+\s*\|\s*(.+)$/.exec(line);

                if (!inside || !m) {
                    return;
                }

                const row = {};

                m[1].split(' | ').forEach(part => {
                    const i = part.indexOf(':');

                    if (i > 0) {
                        row[part.slice(0, i).toLowerCase().replace(/[^a-z]/g, '')] = part.slice(i + 1).trim();
                    }
                });

                const name = row.hotelname || row.hotel || '';
                const checkIn = date(row.checkin);
                let checkOut = date(row.checkout);

                if (checkIn && checkOut && checkOut <= checkIn && !/\d{4}/.test(row.checkout || '')) {
                    checkOut = (parseInt(checkOut.slice(0, 4), 10) + 1) + checkOut.slice(4);
                }

                const year = new Date().getFullYear();
                const sane = (d) => d && parseInt(d.slice(0, 4), 10) >= year - 1 && parseInt(d.slice(0, 4), 10) <= year + 3;

                if (!name || !sane(checkIn) || !sane(checkOut) || checkOut <= checkIn) {
                    return;
                }

                const meal = (row.mealplan || row.meal || '').toLowerCase();

                rows.push({
                    id: '', hotelId: '', hotelName: name, city: cityOf(name), hotelNote: '',
                    view: row.viewtype || 'No View',
                    meal: /b\/b|breakfast/.test(meal) ? 'BB' : /h\/b|half/.test(meal) ? 'HB' : /f\/b|full/.test(meal) ? 'FB' : 'RO',
                    confirmationNo: row.confirmno || row.confirm || row.brn || '',
                    roomType: row.roomtype || ((names[beds] || (beds + '-bed')) + ' Bed'), rooms: 1,
                    checkIn: checkIn, checkOut: checkOut, rateSelling: '', rateBuying: ''
                });
            });

            /* a hotel with no known city is the other city of a Makkah / Madinah trip */
            rows.forEach((r, i) => {
                if (!r.city) {
                    const others = rows.filter((x, k) => k !== i && x.city).map(x => x.city);

                    r.city = others.includes('Madinah') && !others.includes('Makkah') ? 'Makkah'
                        : others.includes('Makkah') && !others.includes('Madinah') ? 'Madinah' : '';
                }
            });

            return rows;
        }

        async fillFromBooking() {
            const id = this.model.get('bookingId');

            if (!id) {
                return;
            }

            let booking;

            try {
                booking = await Espo.Ajax.getRequest('CBooking/' + id);
            } catch (e) {
                return;
            }

            const notes = booking.notes || '';
            const paxLine = this.line(notes, 'PAX');
            const num = (re) => { const m = re.exec(paxLine); return m ? parseInt(m[1], 10) : 0; };

            let adults = num(/\bA\s*:\s*(\d+)/i);
            const children = num(/\bC\s*:\s*(\d+)/i);
            const infants = num(/\bI\s*:\s*(\d+)/i);
            let pax = adults + children + infants;

            if (!pax) {
                pax = booking.pax || 0;
                adults = pax;
            }

            const beds = num(/Beds\s*=\s*(\d+)/i) || pax;

            const attributes = {
                voucherDate: this.model.get('voucherDate') || new Date().toISOString().slice(0, 10),
                agentName: this.line(notes, 'Company') || this.line(notes, 'Agent') || this.line(notes, 'Customer'),
                familyHead: this.line(notes, 'Family Head') || booking.guestName || '',
                manualNo: booking.voucherNo || '',
                adults: adults, children: children, infants: infants, pax: pax, beds: beds,
                departureFlight: booking.departureFlight || '',
                returnFlight: booking.returnFlight || '',
                transporterName: booking.transporterName || '',
                transportDescription: booking.transportDescription || '',
            };

            try {
                const list = await Espo.Ajax.getRequest('CBooking/' + id + '/guests', {maxSize: 50, orderBy: 'serialNo', order: 'asc'});
                const names = (list.list || []).map(g => g.name).filter(Boolean);

                if (names.length) {
                    attributes.guestNames = names.join('\n');
                }

                const mutamers = (list.list || []).map(g => ({
                    passport: g.passportNumber || '', name: g.name || '', gender: g.gender || '',
                    paxType: g.paxType || 'Adult', bed: g.bed || 'Yes'
                }));

                if (mutamers.length) {
                    attributes.mutamers = JSON.stringify(mutamers);
                    attributes.passportNo = mutamers[0].passport || '';
                }
            } catch (e) {
                // guests link not available
            }

            const listed = this.accommodationFromNotes(notes, beds);

            if (!this.model.get('accommodation') && listed.length) {
                attributes.accommodation = JSON.stringify(listed);
            } else if (!this.model.get('accommodation') && booking.checkIn && booking.checkOut) {
                const text = ((booking.hotelName || '') + '').toLowerCase();
                const names = {1: 'Single', 2: 'Double', 3: 'Triple', 4: 'Quad', 5: 'Quint'};

                attributes.accommodation = JSON.stringify([{
                    id: '', hotelId: booking.hotelId || '', hotelName: booking.hotelName || '',
                    city: /madin|medin/.test(text) ? 'Madinah' : /makk|mecca/.test(text) ? 'Makkah' : /jedd|jidd/.test(text) ? 'Jeddah' : '',
                    view: 'Standard', meal: 'RO', confirmationNo: booking.confirmationNumber || '',
                    roomType: (names[beds] || (beds + '-bed')) + ' Bed', rooms: 1,
                    checkIn: booking.checkIn, checkOut: booking.checkOut,
                    rateSelling: booking.rateSelling || '', rateBuying: booking.rateBuying || ''
                }]);
            }

            /* the transporter scanned from the reservation becomes the first row of the Transport table */
            if (!this.model.get('transportRows') && (booking.transporterName || booking.transporterType || booking.transportDescription)) {
                const t = ((booking.transporterType || '') + '').toLowerCase();
                const desc = ((booking.transportDescription || '') + '').toLowerCase();
                const vehicle = /suv/.test(t) ? 'SUV' : /bus/.test(t) ? (/economy/.test(t) ? 'Economy Bus' : /vip/.test(t) ? 'VIP Bus' : 'Bus')
                    : /gmc/.test(t) ? 'GMC' : /coaster/.test(t) ? 'Coaster' : /van|hiace/.test(t) ? 'Van (Hiace)' : /car/.test(t) ? 'Car' : 'Other';

                attributes.transportRows = JSON.stringify([{
                    id: '', vehicleType: vehicle,
                    serviceType: /ziarat/.test(desc) ? (/madin/.test(desc) ? 'Ziarat Madinah' : 'Ziarat Makkah') : 'Other',
                    pickupLocation: '', dropoffLocation: '', travelDate: booking.checkIn || '', pickupTime: '',
                    supplierName: booking.transporterName || '', status: 'Confirmed', priceSelling: '', costBuying: ''
                }]);
            }

            Object.keys(attributes).forEach(key => {
                if (attributes[key] === '' || attributes[key] === undefined) {
                    delete attributes[key];
                }
            });

            this.model.set(attributes);
        }
    };
});
