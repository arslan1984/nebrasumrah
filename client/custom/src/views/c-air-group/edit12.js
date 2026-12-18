define('custom:views/c-air-group/edit12', ['views/edit'], (Dep) => {

    /** "Add Group": full-width form, no side panel, Purchase Price shown with a PKR tag inside the box. */
    class GroupEdit extends Dep {

        afterRender() {
            super.afterRender();

            this.airlineDropdown();
            this.holdDropdown();
            this.bottomButtons();
            this.$el.find('.record-grid').css({'grid-template-columns': 'minmax(0, 1fr)', 'display': 'grid'});
            this.$el.find('.record-grid > .side').hide();
            this.$el.find('.record-grid > .left').css({width: '100%', maxWidth: '100%'});

            if (!document.getElementById('hk-grp-wide')) {
                $('head').append('<style id="hk-grp-wide">' +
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
                    '.field[data-name="purchasePrice"] input{padding-right:48px!important}' +
                    '.field[data-name="purchasePrice"]::after{content:"PKR";position:absolute;right:14px;top:50%;transform:translateY(-50%);font-weight:700;font-size:12px;color:#7a6a3a;pointer-events:none}' +
                    '</style>');
            }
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
