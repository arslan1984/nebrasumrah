define('custom:views/c-air-group/fields/sectors9', ['views/fields/base'], (Dep) => {

    const cache = {};

    const load = (entity) => {
        if (!cache[entity]) {
            const where = [{type: 'equals', attribute: 'status', value: 'Active'}];

            /* only airlines / cities ticked "Show in Groups"; add more in Transport & Flights */
            where.push({type: 'isTrue', attribute: 'showInGroups'});

            cache[entity] = Espo.Ajax.getRequest(entity, {maxSize: 200, orderBy: 'name', orderDirection: 'asc', where: where})
                .then((r) => {
                    const list = r.list.map((x) => ({id: x.id, name: x.name, code: x.code || x.name || '', ord: x.sortOrder === undefined || x.sortOrder === null ? 999 : x.sortOrder}));

                    list.sort((p, q) => (p.ord - q.ord) || p.name.localeCompare(q.name));

                    return list;
                });
        }

        return cache[entity];
    };

    const esc = (v) => String(v === null || v === undefined ? '' : v)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const fmt = (d) => {
        const p = String(d || '').slice(0, 10).split('-');

        return p.length === 3 ? p[2] + '-' + p[1] + '-' + p[0].slice(2) : '';
    };

    /**
     * Out-Bound sectors of a Group: airline, flight code (from the airline), flight number, baggage (KG), departure and
     * destination, dates and times. Kept as JSON in the "outbound" field; "+ Out-Bound Sector" adds another sector.
     */
    class SectorsField extends Dep {

        init() {
            this.detailTemplateContent = '<div class="hk-sec-host"></div>';
            this.editTemplateContent = '<div class="hk-sec-host"></div>';
            this.listTemplateContent = '<span></span>';

            super.init();
        }

        setup() {
            super.setup();

            if (this.isInbound()) {
                /* choosing Return/Two way fills the first In-Bound leg with the reverse of the Out-Bound trip */
                this.listenTo(this.model, 'change:groupType change:outbound', () => this.autoFill());
            }

            this.listenTo(this.model, 'change:airlineId', () => {
                if (this.mode === 'edit' && this.isRendered() && this.rows) {
                    /* sectors that still use the previous airline follow the new one */
                    const prev = this.model.previous('airlineId');
                    const air = (this.air || []).find((a) => a.id === this.model.get('airlineId'));

                    this.collect();
                    this.rows.forEach((r) => {
                        if (air && (!r.airlineId || r.airlineId === prev)) {
                            r.airlineId = air.id;
                            r.airlineName = air.name;
                            r.flightCode = air.code;
                        }
                    });
                    this.reRender();
                }
            });
        }

        /** First In-Bound leg follows the Out-Bound trip (reverse) until the user picks other cities. */
        autoFill() {
            if (!this.isInbound() || this.mode !== 'edit' || !this.isRendered() || !this.isReturn() || !this.rows || !this.rows.length) {
                return;
            }

            const leg = this.returnLeg();
            let changed = false;

            this.collect();

            const r = this.rows[0];

            [['depId', 'depName', 'depCode', 'autoDep'], ['destId', 'destName', 'destCode', 'autoDest']].forEach(([id, name, code, auto]) => {
                if (leg[id] && (!r[id] || r[id] === this[auto])) {
                    if (r[id] !== leg[id]) {
                        r[id] = leg[id];
                        r[name] = leg[name];
                        r[code] = leg[code];
                        changed = true;
                    }

                    this[auto] = leg[id];
                }
            });

            if (changed) {
                this.save();
                this.reRender();
            }
        }

        isInbound() {
            return this.name === 'inbound';
        }

        isReturn() {
            return this.model.get('groupType') === 'Return/Two way';
        }

        dirLabel() {
            return this.isInbound() ? 'In-Bound' : 'Out-Bound';
        }

        /** The return trip starts where the out-bound trip ended and ends where it started. */
        returnLeg() {
            let out = [];

            try {
                out = JSON.parse(this.model.get('outbound') || '[]') || [];
            } catch (e) {
                out = [];
            }

            const first = out[0] || {};
            const last = out[out.length - 1] || {};
            const leg = this.blank();

            leg.depId = last.destId || '';
            leg.depName = last.destName || '';
            leg.depCode = last.destCode || '';
            leg.destId = first.depId || '';
            leg.destName = first.depName || '';
            leg.destCode = first.depCode || '';

            return leg;
        }

        parse() {
            try {
                const rows = JSON.parse(this.model.get(this.name) || '[]');

                return Array.isArray(rows) ? rows : [];
            } catch (e) {
                return [];
            }
        }

        blank() {
            const air = (this.air || []).find((a) => a.id === this.model.get('airlineId'));

            return {
                airlineId: air ? air.id : '', airlineName: air ? air.name : '', flightCode: air ? air.code : '', flightNo: '', baggage: '',
                depId: '', depName: '', depCode: '', destId: '', destName: '', destCode: '',
                depDate: '', arrDate: '', depTime: '', arrTime: ''
            };
        }

        afterRender() {
            const host = this.$el.find('.hk-sec-host');

            if (!host.length) {
                return;
            }

            Promise.all([load('CFlight'), load('CSector')]).then(([air, sec]) => {
                this.air = air;
                this.sec = sec;
                this.rows = this.parse();

                if (this.mode === 'edit' && !this.rows.length) {
                    this.rows = [this.isInbound() ? this.returnLeg() : this.blank()];
                }

                this.mode === 'edit' ? this.drawEdit(host) : this.drawView(host);
            });
        }

        optHtml(list, value, placeholder) {
            return '<option value="">' + esc(placeholder) + '</option>' +
                list.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === value ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('');
        }

        styles() {
            return '<style>' +
                '.hk-sec .sc{border:2px solid #b9c4d6;border-radius:12px;padding:14px 16px 16px;margin-bottom:14px;background:#fff}' +
                '.hk-sec .sc h5{margin:0 0 12px;font-size:17px;font-weight:700;color:#10243f;display:flex;align-items:center}' +
                '.hk-sec .sc h5 .del{margin-left:auto}' +
                '.hk-sec .g{display:grid;gap:14px 20px;margin-bottom:10px}' +
                '.hk-sec .g6{grid-template-columns:repeat(4,minmax(0,1fr))}.hk-sec .g4{grid-template-columns:repeat(4,minmax(0,1fr))}' +
                '.hk-sec .g4 > div{grid-column:span 1}' +
                '.hk-sec,.hk-sec input,.hk-sec select,.hk-sec button{font-family:inherit}.hk-sec label{display:block;font-size:13px;font-weight:600;color:#33475f;margin-bottom:4px}.hk-sec label i{color:#d32f2f;font-style:normal}' +
                '.hk-sec input,.hk-sec select{width:100%;min-width:0;height:38px;padding:2px 12px;font-size:14px;border:1px solid #d5def0;border-radius:12px;background:#fff}' +
                '.hk-sec input:focus,.hk-sec select:focus{outline:0;border-color:#2a5f8d;background:#fff}' +
                '.hk-sec input[readonly]{background:#e9edf2;color:#6a7b90}' +
                '.hk-sec .lk{display:flex;gap:4px}.hk-sec .lk .lk-name,.hk-sec input[readonly].lk-name{flex:1 1 auto;cursor:pointer;background:#fff;color:#1d2a3d}.hk-sec .lk-btn{flex:0 0 42px;height:38px;border:1px solid #d5def0;border-radius:12px;background:#fff;color:#6a7b90;cursor:pointer}' +
                '.hk-sec .kg{display:flex}.hk-sec .kg span{display:flex;align-items:center;padding:0 10px;background:#eef1f6;border:1px solid #d5def0;border-right:0;border-radius:10px 0 0 10px;font-weight:600;color:#33475f}.hk-sec .kg input{border-radius:0 10px 10px 0}' +
                '.hk-sec .add{background:#0f1f3d;color:#fff;border:0;border-radius:5px;padding:9px 20px;font-weight:700;font-style:italic;cursor:pointer}' +
                '.hk-sec .del{background:#fff;color:#a21f1f;border:1px solid #e0b4ae;border-radius:6px;padding:3px 10px;font-size:12px;cursor:pointer}' +
                '.hk-sec.v table{width:100%;border-collapse:collapse;font-size:13px}.hk-sec.v th{background:#f4f7fc;color:#5f7391;font-size:11px;text-transform:uppercase;text-align:left;padding:7px 9px}.hk-sec.v td{padding:8px 9px;border-top:1px solid #edf1f7}' +
                '@media(max-width:1100px){.hk-sec .g6,.hk-sec .g4{grid-template-columns:repeat(3,minmax(0,1fr))}}@media(max-width:640px){.hk-sec .g6,.hk-sec .g4{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
                '</style>';
        }

        pick(key, entity, id, name, i) {
            const list = entity === 'CFlight' ? this.air : this.sec;
            const ph = key === 'airlineId' ? 'Select Airlines' : (key === 'depId' ? 'Select Departure' : 'Select Destination');

            return '<select data-k="' + key + '" data-i="' + i + '">' + this.optHtml(list || [], id, ph) + '</select>';
        }

        openPicker(box) {
            const entity = box.attr('data-entity');
            const key = box.attr('data-key');
            const hidden = box.find('input[type=hidden]');

            this.createView('pick' + Date.now(), 'views/modals/select-records', {
                entityType: entity,
                multiple: false,
                createButton: false
            }, (view) => {
                view.render();
                this.listenToOnce(view, 'select', (sel) => {
                    const m = Array.isArray(sel) ? sel[0] : sel;

                    if (!m) {
                        return;
                    }

                    hidden.val(m.id);
                    box.find('.lk-name').val(m.get('name') || '');
                    hidden.trigger('change');
                });
            });
            void key;
        }

        card(r, i, count) {
            const L = (t, req) => '<label>' + t + (req ? '<i>*</i>' : '') + '</label>';
            const f = (k) => 'data-k="' + k + '" data-i="' + i + '"';

            return '<div class="sc"><h5>Sector' + (count > 1 ? ' ' + (i + 1) : '') + (i > 0 ? '<button type="button" class="del" data-del="' + i + '">Remove</button>' : '') + '</h5>' +
                '<div class="g g6">' +
                '<div>' + L('Select Airline', 1) + this.pick('airlineId', 'CFlight', r.airlineId, r.airlineName, i) + '</div>' +
                '<div>' + L('Flight Code', 1) + '<input ' + f('flightCode') + ' value="' + esc(r.flightCode) + '" placeholder="Enter Flight Code" readonly></div>' +
                '<div>' + L('Flight #', 1) + '<input ' + f('flightNo') + ' value="' + esc(r.flightNo) + '" placeholder="Enter Flight Number"></div>' +
                '<div>' + L('Baggage', 1) + '<div class="kg"><span>KG</span><input type="number" min="0" ' + f('baggage') + ' value="' + esc(r.baggage) + '" placeholder="Add a Baggage"></div></div>' +
                '<div>' + L('Departure', 1) + this.pick('depId', 'CSector', r.depId, r.depName, i) + '</div>' +
                '<div>' + L('Destination', 1) + this.pick('destId', 'CSector', r.destId, r.destName, i) + '</div>' +
                
                '<div style="grid-column:span 1">' + L('Departure Date', 1) + '<input type="date" ' + f('depDate') + ' value="' + esc(r.depDate) + '"></div>' +
                '<div>' + L('Arrival Date', 1) + '<input type="date" ' + f('arrDate') + ' value="' + esc(r.arrDate) + '"></div>' +
                '<div>' + L('Departure Time', 1) + '<input type="time" ' + f('depTime') + ' value="' + esc(r.depTime) + '"></div>' +
                '<div>' + L('Arrival Time', 1) + '<input type="time" ' + f('arrTime') + ' value="' + esc(r.arrTime) + '"></div>' +
                '</div></div>';
        }

        drawEdit(host) {
            host.css({flex: '1 1 100%', width: '100%', maxWidth: '100%'});
            host.closest('.field').css({display: 'block', width: '100%'});
            host.html('<div class="hk-sec">' + this.styles() + this.rows.map((r, i) => this.card(r, i, this.rows.length)).join('') +
                '<button type="button" class="add">+ ' + this.dirLabel() + ' Sector</button></div>');

            host.find('select,input').on('change input', (e) => this.onChange($(e.currentTarget), e.type));
            host.find('.lk .lk-name, .lk .lk-open').on('click', (e) => this.openPicker($(e.currentTarget).closest('.lk')));
            host.find('.lk .lk-clear').on('click', (e) => {
                const box = $(e.currentTarget).closest('.lk');

                box.find('.lk-name').val('');
                box.find('input[type=hidden]').val('').trigger('change');
            });
            host.find('.add').on('click', () => {
                this.collect();

                const leg = this.blank();
                const last = this.rows[this.rows.length - 1];

                /* a connecting leg starts where the previous one ended */
                if (last && last.destId) {
                    leg.depId = last.destId;
                    leg.depName = last.destName;
                    leg.depCode = last.destCode;
                }

                this.rows.push(leg);
                this.save();
                this.reRender();
            });
            host.find('[data-del]').on('click', (e) => {
                this.collect();
                this.rows.splice(parseInt($(e.currentTarget).attr('data-del'), 10), 1);
                this.save();
                this.reRender();
            });
        }

        onChange(el, type) {
            const i = parseInt(el.attr('data-i'), 10);
            const k = el.attr('data-k');

            if (type === 'input' && el.is('select')) {
                return;
            }

            this.collect();

            if (k === 'airlineId') {
                const a = this.air.find((x) => x.id === el.val());

                this.rows[i].flightCode = a ? a.code : '';
                el.closest('.sc').find('[data-k="flightCode"]').val(this.rows[i].flightCode);
                this.collect();
            }

            if (k === 'depDate' && !this.rows[i].arrDate) {
                el.closest('.sc').find('[data-k="arrDate"]').val(el.val());
                this.collect();
            }
        }

        collect() {
            const host = this.$el.find('.hk-sec-host');

            if (!host.find('.sc').length) {
                return;
            }

            const rows = [];

            host.find('.sc').each((i, card) => {
                const r = Object.assign({}, this.rows[i] || this.blank());

                $(card).find('[data-k]').each((j, el) => {
                    r[$(el).attr('data-k')] = $(el).val();
                });

                const air = this.air.find((a) => a.id === r.airlineId);
                const dep = this.sec.find((s) => s.id === r.depId);
                const dest = this.sec.find((s) => s.id === r.destId);

                r.airlineName = air ? air.name : '';
                r.depName = dep ? dep.name : '';
                r.depCode = dep ? (dep.code || dep.name) : '';
                r.destName = dest ? dest.name : '';
                r.destCode = dest ? (dest.code || dest.name) : '';
                rows.push(r);
            });

            this.rows = rows;
            this.save();
        }

        save() {
            this.model.set(this.name, JSON.stringify(this.rows), {ui: true});
        }

        fetch() {
            this.collect();

            const data = {};

            data[this.name] = this.isInbound() && !this.isReturn() ? '' : JSON.stringify(this.rows);

            return data;
        }

        validate() {
            if (this.isInbound() && !this.isReturn()) {
                return false;
            }

            this.collect();

            const need = [['airlineId', 'airline'], ['flightNo', 'flight number'], ['baggage', 'baggage'], ['depId', 'departure'], ['destId', 'destination'],
                ['depDate', 'departure date'], ['arrDate', 'arrival date'], ['depTime', 'departure time'], ['arrTime', 'arrival time']];

            for (let i = 0; i < this.rows.length; i++) {
                for (const [k, label] of need) {
                    if (String(this.rows[i][k] === undefined ? '' : this.rows[i][k]).trim() === '') {
                        this.$el.find('.sc').eq(i).find('[data-k="' + k + '"]').css('border-color', '#d32f2f').focus();
                        Espo.Ui.error(this.dirLabel() + ' sector ' + (i + 1) + ': ' + label + ' is required.');

                        return true;
                    }
                }

                if (this.rows[i].depId && this.rows[i].depId === this.rows[i].destId) {
                    Espo.Ui.error(this.dirLabel() + ' sector ' + (i + 1) + ': departure and destination must be different.');

                    return true;
                }

                if (this.rows[i].depDate && this.rows[i].arrDate && this.rows[i].arrDate < this.rows[i].depDate) {
                    Espo.Ui.error(this.dirLabel() + ' sector ' + (i + 1) + ': arrival date is before the departure date.');

                    return true;
                }
            }

            return false;
        }

        drawView(host) {
            if (!this.rows.length) {
                host.html('<span class="text-muted">No sectors</span>');

                return;
            }

            host.html('<div class="hk-sec v">' + this.styles() + '<table><tr><th>Airline</th><th>Flight</th><th>Sector</th><th>Departure</th><th>Arrival</th><th>Baggage</th></tr>' +
                this.rows.map((r) => '<tr><td>' + esc(r.airlineName) + '</td><td>' + esc((r.flightNo || '').indexOf(r.flightCode || '\u0000') === 0 ? r.flightNo : ((r.flightCode || '') + ' ' + (r.flightNo || '')).trim()) + '</td><td><b>' + esc(r.depCode) + ' &rarr; ' + esc(r.destCode) + '</b><br><small>' + esc(r.depName) + ' &rarr; ' + esc(r.destName) + '</small></td><td>' +
                    esc(fmt(r.depDate)) + ' ' + esc(r.depTime) + '</td><td>' + esc(fmt(r.arrDate)) + ' ' + esc(r.arrTime) + '</td><td>' + (r.baggage ? esc(r.baggage) + ' KG' : '') + '</td></tr>').join('') + '</table></div>');
        }
    }

    return SectorsField;
});
