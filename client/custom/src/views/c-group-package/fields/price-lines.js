define('custom:views/c-group-package/fields/price-lines', ['views/fields/base'], (Dep) => {

    const BY = ['Per pax', 'Lump sum', 'Per room'];
    const esc = (v) => String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const num = (v) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
    const fmt = (n) => Math.round(n * 100) / 100 === Math.round(n) ? Math.round(n).toLocaleString('en-US') : (Math.round(n * 100) / 100).toLocaleString('en-US');

    const CSS = '.hk-gp table{width:100%;border-collapse:collapse;table-layout:fixed}.hk-gp select{text-transform:none!important;padding:5px 2px!important}.hk-gp td,.hk-gp th{padding-left:3px!important;padding-right:3px!important}.hk-gp th{font-size:11px;text-transform:uppercase;color:#6b7a90;text-align:left;padding:8px 6px;border-bottom:2px solid #e3e9f2;letter-spacing:.4px}' +
        '.hk-gp td{padding:6px;border-bottom:1px solid #e3e9f2;vertical-align:middle}.hk-gp .n{text-align:right}.hk-gp input,.hk-gp select{width:100%;padding:5px 7px;border:1px solid #e3e9f2;border-radius:8px;background:#fbfdff;text-transform:uppercase;font:inherit}.hk-gp input[type=number]{text-align:right;text-transform:none}' +
        '.hk-gp .add{margin-top:10px;background:none;border:1px dashed #0a2a5c;color:#0a2a5c;border-radius:10px;padding:6px 14px;cursor:pointer;font-weight:600}.hk-gp .x{color:#c0392b;cursor:pointer;font-weight:700;padding:0 6px}' +
        '.hk-gp .sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:14px}.hk-gp .t{background:#f1f5fb;border-radius:12px;padding:12px 14px}.hk-gp .t b{display:block;font-size:19px;color:#0a2a5c}.hk-gp .t span{font-size:11px;text-transform:uppercase;color:#6b7a90}.hk-gp .t.hi{background:#0a2a5c}.hk-gp .t.hi b,.hk-gp .t.hi span{color:#fff}.hk-gp .pos{color:#0a7d3b!important}.hk-gp .neg{color:#c0392b!important}.hk-gp .empty{color:#6b7a90;padding:10px 0}';

    /**
     * Price tab of a Group Package Booking: price lines (item, charged per pax / lump sum / per room, quantity,
     * cost each, sell each) with live totals. Lines are kept as JSON in the "priceLines" field; the server
     * recalculates and stores the totals when the booking is saved.
     */
    class PriceLinesField extends Dep {

        init() {
            this.detailTemplateContent = '<div class="hk-gp"></div>';
            this.editTemplateContent = '<div class="hk-gp"></div>';
            this.listTemplateContent = '<span></span>';

            super.init();
        }

        setup() {
            super.setup();

            this.rows = this.parse(this.model.get('priceLines'));

            this.listenTo(this.model, 'change:pax', () => {
                if (this.mode === 'edit') {
                    const pax = num(this.model.get('pax'));
                    this.rows.forEach((r) => { if (r.by === 'Per pax') { r.qty = pax; } });
                }
                this.paintIfReady();
            });
            this.listenTo(this.model, 'change:paidAmount', () => this.paintIfReady());
            this.listenTo(this.model, 'sync', () => { this.rows = this.parse(this.model.get('priceLines')); this.paintIfReady(); });
        }

        parse(v) {
            try {
                const a = JSON.parse(v || '[]');

                return Array.isArray(a) ? a : [];
            } catch (e) {
                return [];
            }
        }

        paintIfReady() {
            if (this.isRendered()) {
                this.paint();
            }
        }

        afterRender() {
            super.afterRender();

            if (!document.getElementById('hk-gp-css')) {
                const st = document.createElement('style');
                st.id = 'hk-gp-css';
                st.textContent = CSS;
                document.head.appendChild(st);
            }

            this.paint();
        }

        totals() {
            let cost = 0, sell = 0;

            this.rows.forEach((r) => { cost += num(r.qty) * num(r.cost); sell += num(r.qty) * num(r.sell); });

            const cur = 'PKR';
            const rate = 1;
            const pax = num(this.model.get('pax')) || 1;
            const pkr = sell * rate;

            return {cost, sell, profit: sell - cost, perPax: sell / pax, pkr, cur, balance: pkr - num(this.model.get('paidAmount'))};
        }

        rowHtml(r, k, edit) {
            const q = num(r.qty), c = num(r.cost), s = num(r.sell);

            if (!edit) {
                return '<tr><td>' + esc(r.item) + '</td><td>' + esc(r.by) + '</td><td class="n">' + fmt(q) + '</td><td class="n">' + fmt(c) +
                    '</td><td class="n">' + fmt(s) + '</td><td class="n">' + fmt(q * c) + '</td><td class="n">' + fmt(q * s) +
                    '</td><td class="n ' + (q * (s - c) < 0 ? 'neg' : 'pos') + '">' + fmt(q * (s - c)) + '</td><td></td></tr>';
            }

            return '<tr data-k="' + k + '"><td><input class="i-item" value="' + esc(r.item) + '"></td><td><select class="i-by">' +
                BY.map((o) => '<option' + (o === r.by ? ' selected' : '') + '>' + o + '</option>').join('') + '</select></td>' +
                '<td><input type="number" class="i-qty" value="' + esc(r.qty) + '"></td><td><input type="number" class="i-cost" value="' + esc(r.cost) + '"></td>' +
                '<td><input type="number" class="i-sell" value="' + esc(r.sell) + '"></td><td class="n tc">' + fmt(q * c) + '</td><td class="n ts">' + fmt(q * s) +
                '</td><td class="n pf ' + (q * (s - c) < 0 ? 'neg' : 'pos') + '">' + fmt(q * (s - c)) + '</td><td><span class="x" title="Remove">&times;</span></td></tr>';
        }

        summaryHtml() {
            const t = this.totals();

            return '<div class="sum"><div class="t"><span>Total cost</span><b class="s-cost">' + fmt(t.cost) + ' ' + t.cur + '</b></div>' +
                '<div class="t"><span>Total sell</span><b class="s-sell">' + fmt(t.sell) + ' ' + t.cur + '</b></div>' +
                '<div class="t"><span>Profit</span><b class="s-profit ' + (t.profit < 0 ? 'neg' : 'pos') + '">' + fmt(t.profit) + ' ' + t.cur + '</b></div>' +
                '<div class="t hi"><span>Price per pax</span><b class="s-pp">' + fmt(t.perPax) + ' ' + t.cur + '</b></div>' +
                '<div class="t"><span>Balance (PKR)</span><b class="s-bal">' + fmt(t.balance) + '</b></div></div>';
        }

        paint() {
            const host = this.$el.find('.hk-gp');
            const edit = this.mode === 'edit';

            if (!edit && !this.rows.length) {
                host.html('<div class="empty">No price lines yet. Click Edit and open the Price tab to add them.</div>');

                return;
            }

            host.html('<div style="overflow:auto"><table><colgroup><col style="width:21%"><col style="width:15%"><col style="width:8%"><col style="width:12%"><col style="width:12%"><col style="width:10%"><col style="width:10%"><col style="width:9%"><col style="width:3%"></colgroup><thead><tr><th>Item</th><th>Charged</th><th class="n">Qty</th><th class="n">Cost each</th><th class="n">Sell each</th>' +
                '<th class="n">Total cost</th><th class="n">Total sell</th><th class="n">Profit</th><th></th></tr></thead><tbody>' +
                this.rows.map((r, k) => this.rowHtml(r, k, edit)).join('') + '</tbody></table></div>' +
                (edit ? '<button type="button" class="add">+ Add price line</button>' : '') + '<div class="sumhost">' + this.summaryHtml() + '</div>');

            if (!edit) {
                return;
            }

            const refresh = (tr, r) => {
                const q = num(r.qty), c = num(r.cost), s = num(r.sell);

                tr.find('.tc').text(fmt(q * c));
                tr.find('.ts').text(fmt(q * s));
                tr.find('.pf').text(fmt(q * (s - c))).toggleClass('neg', q * (s - c) < 0).toggleClass('pos', q * (s - c) >= 0);
                host.find('.sumhost').html(this.summaryHtml());
            };

            host.find('tbody tr').each((i, el) => {
                const tr = $(el), r = this.rows[i];

                tr.find('.i-item').on('input', (ev) => { ev.target.value = ev.target.value.toUpperCase(); r.item = ev.target.value; });
                tr.find('.i-by').on('change', (ev) => {
                    r.by = ev.target.value;
                    r.qty = r.by === 'Per pax' ? num(this.model.get('pax')) : (r.by === 'Lump sum' ? 1 : r.qty);
                    tr.find('.i-qty').val(r.qty);
                    refresh(tr, r);
                });
                tr.find('.i-qty').on('input', (ev) => { r.qty = num(ev.target.value); refresh(tr, r); });
                tr.find('.i-cost').on('input', (ev) => { r.cost = num(ev.target.value); refresh(tr, r); });
                tr.find('.i-sell').on('input', (ev) => { r.sell = num(ev.target.value); refresh(tr, r); });
                tr.find('.x').on('click', () => { this.rows.splice(i, 1); this.paint(); });
            });

            host.find('.add').on('click', () => {
                this.rows.push({item: '', by: 'Per pax', qty: num(this.model.get('pax')), cost: 0, sell: 0});
                this.paint();
            });
        }

        fetch() {
            const rows = this.rows.filter((r) => r.item || num(r.cost) || num(r.sell));

            return {priceLines: JSON.stringify(rows)};
        }
    }

    return PriceLinesField;
});
