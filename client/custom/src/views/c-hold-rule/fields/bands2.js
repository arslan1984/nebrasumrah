define('custom:views/c-hold-rule/fields/bands2', ['views/fields/base'], (Dep) => {

    const esc = (v) => String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const num = (v) => { const n = parseInt(v, 10); return isNaN(n) || n < 0 ? 0 : n; };
    const label = (r) => (r.to === '' || r.to === null || r.to === undefined) ? 'Above ' + num(r.from) + ' Hours' : num(r.from) + ' to ' + num(r.to) + ' Hours';
    const hm = (h, m) => num(h) + ' Hours ' + num(m) + ' Mins';

    /** On Hold Settings of one rule: Flight Time Left bands, each with its On Hold Time and Admin Margin. */
    class BandsField extends Dep {

        init() {
            this.detailTemplateContent = '<div class="hk-hb"></div>';
            this.editTemplateContent = '<div class="hk-hb"></div>';
            this.listTemplateContent = '<span></span>';

            super.init();
        }

        parse() {
            try {
                const rows = JSON.parse(this.model.get('bands') || '[]');

                return Array.isArray(rows) ? rows : [];
            } catch (e) {
                return [];
            }
        }

        blank() {
            return {from: '', to: '', holdH: 0, holdM: 30, marH: 0, marM: 10};
        }

        styles() {
            return '<style>.hk-hb table{width:100%;border-collapse:collapse;font-size:14px}.hk-hb th{text-align:left;font-size:12px;text-transform:uppercase;color:#5f7391;padding:8px 10px;border-bottom:2px solid #1d2a3d}' +
                '.hk-hb td{padding:8px 10px;border-bottom:1px solid #e6ebf3}.hk-hb input{width:70px;height:36px;padding:2px 8px;border:1px solid #d5def0;border-radius:10px;font-family:inherit;font-size:14px}' +
                '.hk-hb .u{margin:0 6px 0 4px;color:#6a7b90;font-size:12px}.hk-hb .add{background:#0f1f3d;color:#fff;border:0;border-radius:5px;padding:9px 20px;font-weight:700;font-style:italic;cursor:pointer;margin-top:12px}' +
                '.hk-hb .del{background:#dc3545;color:#fff;border:0;border-radius:6px;width:34px;height:34px;cursor:pointer}</style>';
        }

        afterRender() {
            const host = this.$el.find('.hk-hb');
            const grid = this.$el.closest('.record-grid');

            /* use the full page width: no side column */
            grid.css({'grid-template-columns': 'minmax(0, 1fr)', 'display': 'grid'});
            grid.children('.side').hide();
            grid.children('.left').css({width: '100%', maxWidth: '100%'});
            host.closest('.field').css({display: 'block', width: '100%'});

            this.rows = this.parse();

            if (this.mode === 'edit') {
                if (!this.rows.length) {
                    this.rows = [this.blank()];
                }

                this.drawEdit(host);
            } else {
                host.html(this.styles() + '<table><tr><th>Flight Time Left</th><th>On Hold Time</th><th>Admin Margin</th></tr>' +
                    (this.rows.map((r) => '<tr><td>' + esc(label(r)) + '</td><td>' + esc(hm(r.holdH, r.holdM)) + '</td><td>' + esc(hm(r.marH, r.marM)) + '</td></tr>').join('') ||
                        '<tr><td colspan="3">No bands</td></tr>') + '</table>');
            }
        }

        drawEdit(host) {
            const inp = (k, v, ph) => '<input data-k="' + k + '" type="number" min="0" value="' + esc(v) + '" placeholder="' + ph + '">';

            host.html(this.styles() + '<table><tr><th>Flight Time Left (hours)</th><th>On Hold Time</th><th>Admin Margin</th><th></th></tr>' +
                this.rows.map((r, i) => '<tr data-i="' + i + '"><td>' + inp('from', r.from, 'From') + '<span class="u">to</span>' + inp('to', r.to, 'Above') + '<span class="u">hrs (empty = Above)</span></td>' +
                    '<td>' + inp('holdH', r.holdH, '0') + '<span class="u">Hours</span>' + inp('holdM', r.holdM, '0') + '<span class="u">Mins</span></td>' +
                    '<td>' + inp('marH', r.marH, '0') + '<span class="u">Hours</span>' + inp('marM', r.marM, '0') + '<span class="u">Mins</span></td>' +
                    '<td><button type="button" class="del" data-del="' + i + '">&times;</button></td></tr>').join('') +
                '</table><button type="button" class="add">+ Add Row</button>');

            host.find('input').on('input change', () => this.collect());
            host.find('.add').on('click', () => {
                this.collect();
                this.rows.push(this.blank());
                this.model.set('bands', JSON.stringify(this.rows), {ui: true});
                this.drawEdit(host);
            });
            host.find('[data-del]').on('click', (e) => {
                this.collect();
                this.rows.splice(parseInt($(e.currentTarget).attr('data-del'), 10), 1);
                this.model.set('bands', JSON.stringify(this.rows), {ui: true});
                this.drawEdit(host);
            });
        }

        collect() {
            const rows = [];

            this.$el.find('.hk-hb tr[data-i]').each((i, tr) => {
                const r = {};

                $(tr).find('input[data-k]').each((j, el) => {
                    r[$(el).attr('data-k')] = $(el).val();
                });

                rows.push(r);
            });

            if (rows.length) {
                this.rows = rows;
                this.model.set('bands', JSON.stringify(rows), {ui: true});
            }
        }

        fetch() {
            this.collect();

            return {bands: JSON.stringify(this.rows || [])};
        }

        validate() {
            this.collect();

            if (!this.rows || !this.rows.length) {
                Espo.Ui.error('Add at least one row.');

                return true;
            }

            for (let i = 0; i < this.rows.length; i++) {
                const r = this.rows[i];

                if (String(r.from).trim() === '') {
                    Espo.Ui.error('Row ' + (i + 1) + ': enter the starting hours of Flight Time Left.');

                    return true;
                }

                if (String(r.to).trim() !== '' && num(r.to) <= num(r.from)) {
                    Espo.Ui.error('Row ' + (i + 1) + ': the "to" hours must be greater than the "from" hours.');

                    return true;
                }
            }

            return false;
        }
    }

    return BandsField;
});
