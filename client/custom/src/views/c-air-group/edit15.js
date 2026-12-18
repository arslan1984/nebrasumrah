define('custom:views/c-air-group/edit15', ['views/edit'], (Dep) => {

    /** "Add Group": full-width form, no side panel, Purchase Price shown with a PKR tag inside the box. */
    class GroupEdit extends Dep {

        setup() {
            super.setup();

            /* after a new group is saved, ask whether to open its seats */
            this.hkNew = this.model.isNew();

            this.listenTo(this.model, 'sync', () => {
                if (!this.hkNew || this.model.isNew() || !this.model.id) {
                    return;
                }

                this.hkNew = false;

                const id = this.model.id;
                const name = this.model.get('name');

                setTimeout(() => {
                    this.hkSeatsPopup(id, name);
                }, 500);
            });
        }

        hkSeatsPopup(id, name) {
            $('#hk-seat-pop').remove();
            if (!$('#hk-seat-css').length) {
                $('head').append('<style id="hk-seat-css">'
                + '#hk-seat-pop{position:fixed;inset:0;z-index:20000;display:flex;align-items:center;justify-content:center;background:rgba(8,20,48,.62);backdrop-filter:blur(3px);animation:hkf .25s}'
                + '#hk-seat-pop .bx{width:min(460px,92vw);background:#fff;border-radius:18px;overflow:hidden;text-align:center;box-shadow:0 25px 70px rgba(0,0,0,.45);border:2px solid #d9b25f;animation:hkp .35s cubic-bezier(.2,1.3,.4,1)}'
                + '#hk-seat-pop .top{background:linear-gradient(135deg,#0b2a5b,#16438c);padding:30px 20px 38px;position:relative}'
                + '#hk-seat-pop .top:after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;background:linear-gradient(90deg,#b8862d,#f3d98b,#b8862d)}'
                + '#hk-seat-pop .ic{width:78px;height:78px;border-radius:50%;margin:0 auto;background:linear-gradient(145deg,#f6e2a0,#d9b25f);color:#0b2a5b;font-size:38px;line-height:78px;box-shadow:0 0 0 6px rgba(217,178,95,.28),0 8px 20px rgba(0,0,0,.35)}'
                + '#hk-seat-pop h3{margin:0;padding:22px 20px 6px;color:#0b2a5b;font-size:22px;font-weight:700}'
                + '#hk-seat-pop .gn{display:inline-block;margin-top:4px;padding:3px 14px;border-radius:20px;background:#fbf3dc;color:#8a6410;font-weight:600;font-size:13px;border:1px solid #e6cf8f}'
                + '#hk-seat-pop p{margin:14px 30px 0;color:#4b5563;font-size:14px;line-height:1.55}'
                + '#hk-seat-pop .bt{display:flex;gap:12px;justify-content:center;padding:24px 20px 28px}'
                + '#hk-seat-pop button{border:0;border-radius:10px;padding:11px 28px;font-size:15px;font-weight:700;cursor:pointer;transition:.15s}'
                + '#hk-seat-pop .y{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;border:1px solid #d9b25f;box-shadow:0 6px 16px rgba(11,42,91,.4)}'
                + '#hk-seat-pop .y:hover{transform:translateY(-2px);filter:brightness(1.15)}'
                + '#hk-seat-pop .n{background:#fff;color:#0b2a5b;border:1.5px solid #c9a646}'
                + '#hk-seat-pop .n:hover{background:#fbf3dc}'
                + '@keyframes hkf{from{opacity:0}to{opacity:1}}@keyframes hkp{from{transform:scale(.7);opacity:0}to{transform:scale(1);opacity:1}}'
                + '</style>');
            }
            const $p = $('<div id="hk-seat-pop"><div class="bx">'
                + '<div class="top"><div class="ic">&#9992;</div></div>'
                + '<h3>Do you want to open Seats?</h3><span class="gn"></span>'
                + '<p>Click on \'Yes\' to open, otherwise click on \'Close\'.</p>'
                + '<div class="bt"><button class="y">Yes, Open</button><button class="n">Close</button></div>'
                + '</div></div>');
            $p.find('.gn').text(name || 'New Group');
            $p.on('click', '.n', () => $p.remove());
            $p.on('click', '.y', () => {
                $p.find('.y').prop('disabled', true).text('Opening...');
                Espo.Ajax.putRequest('CAirGroup/' + id, {status: 'Opened'}).then(() => {
                    $p.remove();
                    Espo.Ui.success((name || 'Group') + ': seats opened.');
                });
            });
            $('body').append($p);
        }

        afterRender() {
            super.afterRender();

            this.airlineDropdown();
            this.holdDropdown();
            this.bottomButtons();
            this.startMarks();
            this.$el.find('.record-grid').css({'grid-template-columns': 'minmax(0, 1fr)', 'display': 'grid'});
            this.$el.find('.record-grid > .side').hide();
            this.$el.find('.record-grid > .left').css({width: '100%', maxWidth: '100%'});

            $('#hk-grp-wide').remove();

            if (!document.getElementById('hk-grp-wide2')) {
                $('head').append('<style id="hk-grp-wide2">' +
                    '.record-grid{grid-template-columns:minmax(0,1fr)!important}' +
                    '.record-grid > .side{display:none!important}' +
                    '.record-grid > .left{width:100%!important;max-width:100%!important}' +
                    '.field[data-name="airline"] .input-group,.field[data-name="onHoldRule"] .input-group{display:none!important}' +
                    '.field[data-name="onHoldRule"] select.hk-hold{width:100%;height:36px;padding:2px 12px;border:1px solid #d5def0;border-radius:12px;background:#fff;font-family:inherit;font-size:14px}' +
                    '.field[data-name="airline"] .input-group > input.main-element{flex:1 1 auto!important;width:auto!important;min-width:0}' +
                    '.field[data-name="airline"] .input-group-btn{display:flex!important;position:static!important;width:auto!important;flex:0 0 auto;gap:4px;margin-left:4px}' +
                    '.field[data-name="airline"] select.hk-air{width:100%;height:36px;padding:2px 12px;border:1px solid #d5def0;border-radius:12px;background:#fff;font-family:inherit;font-size:14px}' +
                    '.hk-sec-host{flex:1 1 100%!important;width:100%!important}' +
                    '.field[data-name="purchasePrice"]{position:relative}' +
                    
                    '.detail .field[data-name="purchasePrice"]::after{content:"PKR";position:absolute;right:14px;top:50%;transform:translateY(-50%);font-weight:700;font-size:12px;color:#7a6a3a;pointer-events:none}' +
                    '.edit .field[data-name="purchasePrice"] input{padding-left:62px!important}' +
                    '.edit .field[data-name="purchasePrice"]::before{content:"PKR";position:absolute;left:0;top:0;bottom:0;width:52px;display:flex;align-items:center;justify-content:center;background:#e9edf2;border:1px solid #d5def0;border-radius:12px 0 0 12px;font-weight:700;font-size:13px;color:#33475f;z-index:2;pointer-events:none}' +
                    '.hk-words{margin-left:8px;font-size:11px;font-weight:700;color:#1d2a3d;text-transform:none;letter-spacing:0}' +
                    '.hk-ok{position:relative}' +
                    '.hk-ok input,.hk-ok select,.hk-ok .selectize-input{border:1px dashed #1e8e5a!important;background:#f7faf8!important}' +
                    '.hk-ok::after{content:"\\2714";position:absolute;right:12px;top:50%;transform:translateY(-50%);color:#1e8e5a;font-size:17px;line-height:1;pointer-events:none;z-index:3}' +
                    '.hk-ok.hk-sel::after{right:36px}' +
                    '.hk-sec .g > .hk-ok::after{top:auto;bottom:10px;transform:none}' +
                    '</style>');
            }
        }

        startMarks() {
            if (this.hkTimer) {
                clearInterval(this.hkTimer);
            }

            this.hkTimer = setInterval(() => this.markAll(), 400);
            this.$el.on('input change', () => this.markAll());
            this.markAll();
        }

        onRemove() {
            if (this.hkTimer) {
                clearInterval(this.hkTimer);
            }

            super.onRemove();
        }

        /** Indian-style amount in words: One Lakh Thirty Thousand. */
        words(n) {
            n = Math.floor(n);

            if (!n || n < 0) {
                return '';
            }

            const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
            const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
            const two = (x) => x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : '');
            const three = (x) => x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + two(x % 100) : '') : two(x);
            const out = [];
            const cr = Math.floor(n / 10000000);

            n %= 10000000;

            const lk = Math.floor(n / 100000);

            n %= 100000;

            const th = Math.floor(n / 1000);

            n %= 1000;

            if (cr) out.push(this.words(cr) + ' Crore');
            if (lk) out.push(two(lk) + ' Lakh');
            if (th) out.push(two(th) + ' Thousand');
            if (n) out.push(three(n));

            return out.join(' ');
        }

        /** Green dashed border + tick on every cell that is filled in correctly; amount in words next to Purchase Price. */
        markAll() {
            const root = this.$el;

            if (!root.length) {
                return;
            }

            ['airline', 'pnr', 'totalSeats', 'maxChildSeat', 'purchasePrice', 'groupType', 'meal', 'onHoldRule', 'remarks', 'status'].forEach((n) => {
                const f = root.find('.field[data-name="' + n + '"]').first();

                if (!f.length) {
                    return;
                }

                let v;

                if (n === 'airline') {
                    v = f.find('select.hk-air').val();
                } else if (n === 'onHoldRule') {
                    v = f.find('select.hk-hold').val();
                } else {
                    v = f.find('input:not([type="hidden"]), select, textarea').first().val();
                }

                v = String(v === undefined || v === null ? '' : v).trim();

                let ok = v !== '';
                const num = parseFloat(v.replace(/,/g, ''));

                if (n === 'purchasePrice') {
                    ok = num > 0;

                    const label = f.closest('.cell').find('label').first();
                    let w = label.find('.hk-words');

                    if (!w.length) {
                        w = $('<span class="hk-words"></span>').appendTo(label);
                    }

                    w.text(num > 0 ? this.words(num) : '');
                }

                if (n === 'totalSeats') {
                    ok = num > 0;
                }

                if (n === 'maxChildSeat') {
                    const t = parseInt(root.find('.field[data-name="totalSeats"] input').first().val(), 10);

                    ok = v !== '' && num >= 0 && (isNaN(t) || num <= t);
                }

                f.toggleClass('hk-ok', ok);
                f.toggleClass('hk-sel', !!f.find('select').length);
            });

            root.find('.hk-sec .sc').each((i, sc) => {
                const q = (k) => $(sc).find('[data-k="' + k + '"]');

                $(sc).find('[data-k]').each((j, el) => {
                    el = $(el);

                    if (el.is('[readonly]')) {
                        return;
                    }

                    const k = el.attr('data-k');
                    let ok = String(el.val() || '').trim() !== '';

                    if (ok && k === 'destId' && q('depId').val() && q('depId').val() === el.val()) {
                        ok = false;
                    }

                    if (ok && k === 'arrDate' && q('depDate').val() && el.val() < q('depDate').val()) {
                        ok = false;
                    }

                    el.closest('.g > div').toggleClass('hk-ok', ok).toggleClass('hk-sel', el.is('select') || el.is('[type="date"]') || el.is('[type="time"]'));
                });
            });
        }

        /** Save / Cancel sit at the bottom right of the form instead of floating over the General Entry header. */
        bottomButtons() {
            const top = this.$el.find('.detail-button-container').first();

            if (!top.length || this.$el.find('.hk-foot').length) {
                return;
            }

            const click = (action) => {
                const b = top.find('[data-action="' + action + '"]')[0];

                if (b) {
                    b.click();
                }
            };

            top.attr('style', 'display:none!important');

            const foot = $('<div class="hk-foot" style="display:flex;justify-content:flex-end;gap:10px;margin:18px 0 28px"></div>');

            foot.append($('<button type="button" class="btn btn-default" style="min-width:110px;height:40px;border-radius:10px">Cancel</button>').on('click', () => click('cancel')));
            foot.append($('<button type="button" class="btn btn-primary" style="min-width:130px;height:40px;border-radius:10px;font-weight:700">Save</button>').on('click', () => click('save')));

            this.$el.find('.record-grid').first().after(foot);
        }

        /** "Select On Hold Rules": plain dropdown of the active rules from Manage Groups > On Hold Settings. */
        holdDropdown() {
            const box = this.$el.find('.field[data-name="onHoldRule"]');

            if (!box.length || box.find('select.hk-hold').length) {
                return;
            }

            Espo.Ajax.getRequest('CHoldRule', {maxSize: 200, orderBy: 'name', orderDirection: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Active'}]}).then((r) => {
                const cur = this.model.get('onHoldRuleId') || '';
                const sel = $('<select class="hk-hold form-control"></select>');

                sel.append($('<option value="">').text('Select On Hold Rules'));
                r.list.forEach((x) => sel.append($('<option>').val(x.id).text(x.name).prop('selected', x.id === cur)));
                sel.on('change', () => {
                    box.find('input[data-name="onHoldRuleId"]').val(sel.val() || '');
                    box.find('input[data-name="onHoldRuleName"]').val(sel.val() ? sel.find('option:selected').text() : '');
                    this.model.set({onHoldRuleId: sel.val() || null, onHoldRuleName: sel.val() ? sel.find('option:selected').text() : null}, {ui: true});
                });

                box.find('.input-group').attr('style', 'display:none!important');
                box.append(sel);
            });
        }

        /** "Select Airline" in General Entry: a plain cell that lists every airline when clicked. */
        airlineDropdown() {
            const box = this.$el.find('.field[data-name="airline"]');

            if (!box.length || box.find('select.hk-air').length) {
                return;
            }

            Espo.Ajax.getRequest('CFlight', {maxSize: 200, orderBy: 'name', orderDirection: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Active'}, {type: 'isTrue', attribute: 'showInGroups'}]}).then((r) => {
                const cur = this.model.get('airlineId') || '';
                const sel = $('<select class="hk-air form-control"></select>');

                sel.append($('<option value="">').text('Select Airlines'));
                r.list.sort((a, b) => ((a.sortOrder === null ? 999 : a.sortOrder) - (b.sortOrder === null ? 999 : b.sortOrder)) || a.name.localeCompare(b.name)).forEach((x) => sel.append($('<option>').val(x.id).text(x.name).prop('selected', x.id === cur)));
                sel.on('change', () => {
                    const o = sel.find('option:selected');

                    box.find('input[data-name="airlineId"]').val(sel.val() || '');
                    box.find('input[data-name="airlineName"]').val(sel.val() ? o.text() : '');
                    this.model.set({airlineId: sel.val() || null, airlineName: sel.val() ? o.text() : null}, {ui: true});

                    /* sectors that have no airline yet (or still carry the previous one) follow the main airline */
                    const apply = (tries) => {
                        let pending = false;

                        $('.hk-sec .sc select[data-k="airlineId"]').each(function () {
                            const el = $(this);

                            if (el.val() && el.val() !== (sel.data('prev') || '')) {
                                return;
                            }

                            if (el.find('option[value="' + sel.val() + '"]').length) {
                                el.val(sel.val()).trigger('change');
                            } else {
                                pending = true;
                            }
                        });

                        if (pending && tries > 0) {
                            setTimeout(() => apply(tries - 1), 250);
                        } else {
                            sel.data('prev', sel.val() || '');
                        }
                    };

                    if (sel.val()) {
                        setTimeout(() => apply(12), 500);
                    } else {
                        sel.data('prev', '');
                    }
                    
                });

                box.find('.input-group').attr('style', 'display:none!important');
                box.append(sel);
            });
        }
    }

    return GroupEdit;
});
