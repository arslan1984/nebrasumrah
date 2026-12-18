define('custom:views/c-hotel-voucher/fields/mutamers-list', ['views/fields/base'], (Dep) => {

    /* small button in the Mutamer name heading: opens the name fixer for this voucher */
    $(document).off('click.hkfixn').on('click.hkfixn', 'a.hk-fixn', function (ev) {
        ev.preventDefault();
        var m = String(window.location.hash).match(/CHotelVoucher\/(?:view|edit)\/([A-Za-z0-9]+)/);
        if (!m) { return; }
        var id = m[1];
        require(['custom:views/c-hotel-voucher/fix-names'], function (open) {
            open(id, '', function () { Backbone.history.loadUrl(); 
            });
        });
    });

    const esc = (v) => String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const GENDERS = ['', 'Male', 'Female'];
    const TYPES = ['Adult', 'Child', 'Infant'];
    const BEDS = ['Yes', 'No'];

    /** Mutamers (passengers) of a Travel Voucher: serial, passport number, name, gender, type, bed.
     *  Kept as JSON in the "mutamers" field. */
    class MutamersField extends Dep {

        /* Espo 9 declares these as instance fields (undefined), which hide prototype values: set them before init */
        init() {
            this.detailTemplateContent = '<div class="hk-mut-host"></div>';
            this.editTemplateContent = '<div class="hk-mut-host"></div>';
            this.listTemplateContent = '<span></span>';

            super.init();
        }

        setup() {
            super.setup();

            this.listenTo(this.model, 'change:mutamers', (m, v, o) => {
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
                const rows = JSON.parse(this.model.get('mutamers') || '[]');

                return Array.isArray(rows) ? rows : [];
            } catch (e) {
                return [];
            }
        }

        afterRender() {
            const host = this.$el.find('.hk-mut-host');

            if (!host.length) {
                return;
            }

            this.rows = this.parse();

            if (this.mode === 'edit' && !this.rows.length) {
                this.rows.push(this.blankRow());
            }

            this.mode === 'edit' ? this.drawEdit(host) : this.drawView(host);
        }

        blankRow() {
            const last = (this.rows || []).slice(-1)[0];

            return {groupNo: last ? (last.groupNo || '') : '', passport: '', name: '', gender: '', paxType: 'Adult', bed: 'Yes', head: ''};
        }

        styles() {
            return '<style>' +
                '.hk-mut{width:100%;overflow:visible}' +
                '.hk-mut table{width:100%;table-layout:auto;border-collapse:collapse;font-size:12.5px}' +
                '.hk-mut th{background:#0a2c55;color:#fff;padding:6px 7px;text-align:left;font-weight:600}' +
                '.hk-mut td{padding:4px 5px;border-bottom:1px solid #e3e9f3;vertical-align:middle}' +
                '.hk-mut input,.hk-mut select{width:100%;height:30px;padding:2px 6px;border:1px solid #c9d4e6;border-radius:6px;background:#fff}' +
                '.hk-mut select{min-width:78px}.hk-mut td.h{text-align:center}.hk-mut td.h input{width:auto;height:auto}' +
                '.hk-mut td.n{text-align:center;font-weight:700;width:40px}' +
                '.hk-mut .hk-mut-add{margin-top:8px}' +
                '.hk-mut .hk-mut-pp{display:flex;gap:4px;align-items:center;min-width:150px}.hk-mut .hk-mut-pp input{flex:1;min-width:100px}' +
                '.hk-mut .hk-mut-scan{flex:0 0 30px;height:30px;padding:0;border:1px solid #16438c;background:#fff;color:#16438c;border-radius:6px;cursor:pointer}' +
                '.hk-mut .hk-mut-scan:hover{background:#16438c;color:#fff}.hk-mut .hk-mut-scanall{margin:8px 0 0 8px}' +
                '.hk-mut .hk-mut-del{border:0;background:none;color:#c62828;font-size:16px;cursor:pointer}' +
                '</style>';
        }

        drawView(host) {
            if (!this.rows.length) {
                host.html('<span class="none-value">No mutamers yet</span>');

                return;
            }

            let html = this.styles() + '<div class="hk-mut"><table><thead><tr><th>#</th><th>Passport</th><th>Mutamer name <a class="hk-fixn" title="Fix mutamer names" style="cursor:pointer;margin-left:6px;padding:1px 7px;border-radius:10px;background:#d9b25f;color:#0b2a5b;font-size:11px"><i class="fas fa-user-edit"></i></a></th><th>G</th><th>Type</th><th>Bed</th><th>Group No</th><th>Head</th></tr></thead><tbody>';

            this.rows.forEach((r, i) => {
                html += '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(r.passport) + '</td><td><b>' + esc(r.name) + '</b></td><td>' +
                    esc((r.gender || '').charAt(0)) + '</td><td>' + esc(r.paxType) + '</td><td>' + esc(r.bed) + '</td><td>' + esc(r.groupNo) + '</td><td class="h">' + (r.head ? '★' : '') + '</td></tr>';
            });

            host.html(html + '</tbody></table></div>');
        }

        drawEdit(host) {
            const opts = (list, v) => list.map(c => '<option value="' + c + '"' + (c === v ? ' selected' : '') + '>' + (c || '—') + '</option>').join('');

            let html = this.styles() + '<div class="hk-mut"><table><thead><tr><th>#</th><th>Passport</th><th>Mutamer name <a class="hk-fixn" title="Fix mutamer names" style="cursor:pointer;margin-left:6px;padding:1px 7px;border-radius:10px;background:#d9b25f;color:#0b2a5b;font-size:11px"><i class="fas fa-user-edit"></i></a></th><th>Gender</th><th>Type</th><th>Bed</th><th>Group No</th><th>Head</th><th></th></tr></thead><tbody>';

            this.rows.forEach((r, i) => {
                html += '<tr><td class="n">' + (i + 1) + '</td>' +
                    '<td><div class="hk-mut-pp"><input data-f="passport" value="' + esc(r.passport) + '" placeholder="Passport no."><button type="button" class="hk-mut-scan" data-scan="' + i + '" title="Scan passport photo"><i class="fas fa-camera"></i></button></div></td>' +
                    '<td><input data-f="name" value="' + esc(r.name) + '" placeholder="Name"></td>' +
                    '<td><select data-f="gender">' + opts(GENDERS, r.gender) + '</select></td>' +
                    '<td><select data-f="paxType">' + opts(TYPES, r.paxType) + '</select></td>' +
                    '<td><select data-f="bed">' + opts(BEDS, r.bed) + '</select></td>' +
                    '<td><input data-f="groupNo" value="' + esc(r.groupNo) + '" placeholder="Group no."></td>' +
                    '<td class="h"><input type="checkbox" data-head="1" title="Family head"' + (r.head ? ' checked' : '') + '></td>' +
                    '<td><button type="button" class="hk-mut-del" data-del="' + i + '" title="Remove">✕</button></td></tr>';
            });

            html += '</tbody></table><button type="button" class="btn btn-default hk-mut-add"><span class="fas fa-plus"></span> Add Mutamer</button>' +
                '<button type="button" class="btn btn-default hk-mut-scanall" title="Choose one or several passport photos"><span class="fas fa-camera"></span> Scan Multiple Passports</button>' +
                '<input type="file" class="hk-mut-file" accept="image/*" multiple style="display:none"></div>';

            host.html(html);
            host.off('.hkmut');

            host.on('input.hkmut change.hkmut', 'input,select', (e) => {
                if (e.currentTarget.hasAttribute('data-head') && e.currentTarget.checked) {
                    host.find('[data-head]').not(e.currentTarget).prop('checked', false);
                }

                this.collect();
            });

            host.on('click.hkmut', '.hk-mut-add', () => {
                this.collect();
                this.rows.push(this.blankRow());
                this.save();
                this.drawEdit(host);
            });

            host.on('click.hkmut', '.hk-mut-scan', (e) => {
                this.scanAt = parseInt(e.currentTarget.getAttribute('data-scan'), 10);
                host.find('.hk-mut-file').trigger('click');
            });

            host.on('click.hkmut', '.hk-mut-scanall', () => {
                this.scanAt = 'auto';
                host.find('.hk-mut-file').trigger('click');
            });

            host.on('change.hkmut', '.hk-mut-file', (e) => {
                const f = e.currentTarget.files && e.currentTarget.files.length ? Array.prototype.slice.call(e.currentTarget.files) : null;

                e.currentTarget.value = '';

                if (f) {
                    this.scanFiles(f, this.scanAt, host);
                }
            });

            host.on('click.hkmut', '.hk-mut-del', (e) => {
                this.collect();
                this.rows.splice(parseInt(e.currentTarget.getAttribute('data-del'), 10), 1);
                this.save();
                this.drawEdit(host);
            });
        }

        /* passport photo(s) -> rows (passport no., name, gender, adult / child / infant), read with the shared passport reader */
        scanFiles(files, at, host) {
            this.collect();

            let i = at;

            if (i === 'auto') {
                i = this.rows.findIndex(r => !(r.passport || '').trim() && !(r.name || '').trim());

                if (i < 0) {
                    i = this.rows.length;
                }
            }

            Espo.Ui.notify('Reading ' + files.length + ' passport photo' + (files.length > 1 ? 's' : '') + '…');

            require(['custom:hk-pax3'], (X) => {
                X.scan(files).then((list) => {
                    Espo.Ui.notify(false);

                    const ref = String(this.model.get('travelDate') || this.model.get('departureDate') || new Date().toISOString()).slice(0, 10);

                    list.forEach((d, n) => {
                        while (this.rows.length <= i + n) {
                            this.rows.push(this.blankRow());
                        }

                        const r = this.rows[i + n];
                        const ty = X.typeFromDob(d.dob, ref);

                        r.passport = d.passport;
                        r.name = ((d.givenName || '') + ' ' + (d.surname || '')).trim().toUpperCase();
                        r.gender = d.sex === 'M' ? 'Male' : (d.sex === 'F' ? 'Female' : r.gender);

                        if (ty) {
                            r.paxType = ty;
                        }
                    });

                    this.drawEdit(host);
                    this.collect();

                    X.info(list.length > 1 ? list.length + ' passports read' : 'Passport read',
                        'Passport number, name, gender and type were filled from the passport and checked with its security digits. Please compare the name with the passport before saving.' + (list.failed ? ' ' + list.failed + ' photo(s) could not be read.' : ''));
                }, (err) => {
                    Espo.Ui.notify(false);
                    X.info('Passport not read', err && err.message ? err.message : 'Could not read this image. Please try a clearer photo.');
                });
            }, () => {
                Espo.Ui.notify(false);
                Espo.Ui.error('The passport reader could not be loaded.');
            });
        }

        collect() {
            const rows = [];

            this.$el.find('.hk-mut tbody tr').each((i, tr) => {
                const r = {};

                $(tr).find('[data-f]').each((j, input) => {
                    r[input.getAttribute('data-f')] = input.value;
                });

                r.head = $(tr).find('[data-head]').is(':checked') ? '1' : '';

                rows.push(r);
            });

            this.rows = rows;
            this.syncHead();
            this.save();
        }

        /* the list drives the voucher: family head (ticked, else first), passport, adults / children / infants, PAX, beds */
        syncHead() {
            const rows = (this.rows || []).filter(r => (r.name || '').trim() || (r.passport || '').trim());

            if (!rows.length) {
                return;
            }

            const h = rows.find(r => r.head) || rows[0];
            const count = {Adult: 0, Child: 0, Infant: 0};
            let beds = 0;

            rows.forEach(r => {
                count[count[r.paxType] === undefined ? 'Adult' : r.paxType]++;
                beds += r.bed === 'No' ? 0 : 1;
            });

            this.model.set({
                familyHead: (h.name || '').trim(), passportNo: (h.passport || '').trim(),
                adults: count.Adult, children: count.Child, infants: count.Infant, pax: rows.length, beds: beds
            }, {ui: true});
        }

        clean() {
            return (this.rows || []).filter(r => (r.name || '').trim() || (r.passport || '').trim() || (r.groupNo || '').trim());
        }

        save() {
            const rows = this.clean();

            this.model.set('mutamers', rows.length ? JSON.stringify(rows) : '', {ui: true});
        }

        fetch() {
            if (this.mode === 'edit' && this.$el.find('.hk-mut tbody tr').length) {
                this.collect();
            }

            const rows = this.clean();

            return {mutamers: rows.length ? JSON.stringify(rows) : ''};
        }
    }

    MutamersField.prototype.detailTemplateContent = '<div class="hk-mut-host"></div>';
    MutamersField.prototype.editTemplateContent = '<div class="hk-mut-host"></div>';
    MutamersField.prototype.listTemplateContent = '<span></span>';

    return MutamersField;
});
