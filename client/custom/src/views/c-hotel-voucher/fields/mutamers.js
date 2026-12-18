define('custom:views/c-hotel-voucher/fields/mutamers', ['views/fields/base'], (Dep) => {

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

            return {groupNo: last ? (last.groupNo || '') : '', passport: '', name: '', gender: '', paxType: 'Adult', bed: 'Yes'};
        }

        styles() {
            return '<style>' +
                '.hk-mut{width:100%;overflow:visible}' +
                '.hk-mut table{width:100%;table-layout:auto;border-collapse:collapse;font-size:12.5px}' +
                '.hk-mut th{background:#0a2c55;color:#fff;padding:6px 7px;text-align:left;font-weight:600}' +
                '.hk-mut td{padding:4px 5px;border-bottom:1px solid #e3e9f3;vertical-align:middle}' +
                '.hk-mut input,.hk-mut select{width:100%;height:30px;padding:2px 6px;border:1px solid #c9d4e6;border-radius:6px;background:#fff}' +
                '.hk-mut td.n{text-align:center;font-weight:700;width:40px}' +
                '.hk-mut .hk-mut-add{margin-top:8px}' +
                '.hk-mut .hk-mut-del{border:0;background:none;color:#c62828;font-size:16px;cursor:pointer}' +
                '</style>';
        }

        drawView(host) {
            if (!this.rows.length) {
                host.html('<span class="none-value">No mutamers yet</span>');

                return;
            }

            let html = this.styles() + '<div class="hk-mut"><table><thead><tr><th>#</th><th>Group No</th><th>Passport</th><th>Mutamer name <a class="hk-fixn" title="Fix mutamer names" style="cursor:pointer;margin-left:6px;padding:1px 7px;border-radius:10px;background:#d9b25f;color:#0b2a5b;font-size:11px"><i class="fas fa-user-edit"></i></a></th><th>G</th><th>Type</th><th>Bed</th></tr></thead><tbody>';

            this.rows.forEach((r, i) => {
                html += '<tr><td class="n">' + (i + 1) + '</td><td>' + esc(r.groupNo) + '</td><td>' + esc(r.passport) + '</td><td><b>' + esc(r.name) + '</b></td><td>' +
                    esc((r.gender || '').charAt(0)) + '</td><td>' + esc(r.paxType) + '</td><td>' + esc(r.bed) + '</td></tr>';
            });

            host.html(html + '</tbody></table></div>');
        }

        drawEdit(host) {
            const opts = (list, v) => list.map(c => '<option value="' + c + '"' + (c === v ? ' selected' : '') + '>' + (c || '—') + '</option>').join('');

            let html = this.styles() + '<div class="hk-mut"><table><thead><tr><th>#</th><th>Group No</th><th>Passport</th><th>Mutamer name <a class="hk-fixn" title="Fix mutamer names" style="cursor:pointer;margin-left:6px;padding:1px 7px;border-radius:10px;background:#d9b25f;color:#0b2a5b;font-size:11px"><i class="fas fa-user-edit"></i></a></th><th>Gender</th><th>Type</th><th>Bed</th><th></th></tr></thead><tbody>';

            this.rows.forEach((r, i) => {
                html += '<tr><td class="n">' + (i + 1) + '</td>' +
                    '<td><input data-f="groupNo" value="' + esc(r.groupNo) + '" placeholder="Group no."></td>' +
                    '<td><input data-f="passport" value="' + esc(r.passport) + '" placeholder="Passport no."></td>' +
                    '<td><input data-f="name" value="' + esc(r.name) + '" placeholder="Name"></td>' +
                    '<td><select data-f="gender">' + opts(GENDERS, r.gender) + '</select></td>' +
                    '<td><select data-f="paxType">' + opts(TYPES, r.paxType) + '</select></td>' +
                    '<td><select data-f="bed">' + opts(BEDS, r.bed) + '</select></td>' +
                    '<td><button type="button" class="hk-mut-del" data-del="' + i + '" title="Remove">✕</button></td></tr>';
            });

            html += '</tbody></table><button type="button" class="btn btn-default hk-mut-add"><span class="fas fa-plus"></span> Add Mutamer</button></div>';

            host.html(html);
            host.off('.hkmut');

            host.on('input.hkmut change.hkmut', 'input,select', () => this.collect());

            host.on('click.hkmut', '.hk-mut-add', () => {
                this.collect();
                this.rows.push(this.blankRow());
                this.save();
                this.drawEdit(host);
            });

            host.on('click.hkmut', '.hk-mut-del', (e) => {
                this.collect();
                this.rows.splice(parseInt(e.currentTarget.getAttribute('data-del'), 10), 1);
                this.save();
                this.drawEdit(host);
            });
        }

        collect() {
            const rows = [];

            this.$el.find('.hk-mut tbody tr').each((i, tr) => {
                const r = {};

                $(tr).find('[data-f]').each((j, input) => {
                    r[input.getAttribute('data-f')] = input.value;
                });

                rows.push(r);
            });

            this.rows = rows;
            this.save();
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
