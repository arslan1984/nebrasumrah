define('custom:views/c-hotel-voucher/detail2', ['views/detail'], (Dep) => {

    return class extends Dep {

        setup() {
            super.setup();

            this.addMenuItem('buttons', {
                name: 'printVoucher',
                label: 'Print Voucher',
                action: 'printVoucher',
                style: 'primary'
            });

            this.addMenuItem('buttons', {name: 'approveVoucher', label: 'Approve', action: 'approveVoucher', style: 'success', hidden: true});
            this.addMenuItem('buttons', {name: 'cancelVoucher', label: 'Cancel Voucher', action: 'cancelVoucher', style: 'danger', hidden: true});

            this.addMenuItem('buttons', {name: 'printReceipt', label: 'Print Receipt', action: 'printReceipt', style: 'info', hidden: true});
            this.addMenuItem('buttons', {name: 'addReceipt', label: 'Add Receipt', action: 'addReceipt', style: 'default'});

            this.addMenuItem('dropdown', {
                name: 'agentStatement',
                label: 'Agent Statement',
                action: 'agentStatement'
            });

            this.addMenuItem('dropdown', {
                name: 'printWithRates',
                label: 'Print With Rates',
                action: 'printWithRates'
            });

            /* agents: no receipts, statements or rate printing - the office does the accounts */
            if (this.getUser().isPortal()) {
                ['addReceipt', 'printReceipt', 'agentStatement', 'printWithRates'].forEach(n => this.removeMenuItem(n));
            }

            this.listenTo(this.model, 'sync change:status change:balance change:paymentStatus change:pax change:familyHead change:hkStatus', () => {
                this.updateActions();
                this.drawSummary();
            });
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


        afterRender() {
            super.afterRender();

            this.hkMoveButtonsToBottom();

            if (this.getUser().isPortal() && this.getView('record') && this.getView('record').hidePanel) {
                try { this.getView('record').hidePanel('default'); } catch (x) {}
            }

            this.updateActions();
            this.drawSummary();
        }

        updateActions() {
            const status = this.model.get('status');

            ['Draft', 'Pending'].includes(status) ? this.showHeaderActionItem('approveVoucher') : this.hideHeaderActionItem('approveVoucher');
            const portal = this.getUser().isPortal();

            if (!portal) {
                status === 'Approved' ? this.showHeaderActionItem('printReceipt') : this.hideHeaderActionItem('printReceipt');
            }

            /* an agent may cancel only while the voucher is not yet approved; the office can always cancel */
            const canCancel = portal ? ['Draft', 'Pending'].includes(status) : status !== 'Cancelled';

            canCancel ? this.showHeaderActionItem('cancelVoucher') : this.hideHeaderActionItem('cancelVoucher');
        }

        esc(v) {
            return String(v === null || v === undefined ? '' : v).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
        }

        travelDateValue() {
            const m = this.model;
            const t = m.get('travelDate') || this.hkStayStart || m.get('departureDate') || '';

            if (!m.get('travelDate') && !this.hkStayStart && !this.hkStayLoading && m.id) {
                this.hkStayLoading = true;

                Espo.Ajax.getRequest('CHotelVoucher/' + m.id + '/stays', {maxSize: 50, select: 'checkIn'})
                    .then(r => {
                        const d = ((r && r.list) || []).map(x => x.checkIn).filter(Boolean).sort()[0];

                        if (d) {
                            this.hkStayStart = d;
                            this.drawSummary();
                        }
                    })
                    .catch(x => { if (x) { x.errorIsHandled = true; } });
            }

            return t;
        }

        drawSummary() {
            if (!this.$el || !this.$el.length) {
                return;
            }

            const m = this.model;
            const status = m.get('status') || 'Draft';
            const colors = {Draft: '#6b7a90', Pending: '#d98a00', Approved: '#1b8a5a', Cancelled: '#c62828'};
            const pay = m.get('paymentStatus') || '';
            const payColors = {Paid: '#1b8a5a', Partially: '#d98a00', Unpaid: '#c62828', 'Refund Due': '#2f80ed'};
            const cur = m.get('sellCurrency') || '';
            const money = m.get('balance') !== null && m.get('balance') !== undefined ? Number(m.get('balance')).toLocaleString() + ' ' + cur : '–';
            const handNote = /BOOK THE HOTEL BY HAND/.test(m.get('hkMessage') || '');

            const cell = (label, value) => '<div><small>' + label + '</small><b>' + (value || '–') + '</b></div>';

            const html = '<div class="hk-vs">' +
                '<div class="hk-vs-no"><small>Travel Voucher</small><b>' + this.esc(m.get('name') || 'New') + '</b>' +
                '<span class="hk-vs-pill" style="background:' + colors[status] + '">' + this.esc(status) + '</span>' +
                (pay ? '<span class="hk-vs-pill" style="background:' + (payColors[pay] || '#6b7a90') + '">' + this.esc(pay) + '</span>' : '') + '</div>' +
                cell('Family head', this.esc(m.get('familyHead'))) +
                cell('Agent', this.esc(m.get('agentName'))) +
                cell('PAX', this.esc(m.get('pax'))) +
                cell('Nights', this.esc(m.get('totalNights'))) +
                cell('Travel date', this.esc(this.travelDateValue())) +
                cell('Balance', this.esc(money)) +
                (handNote ? '<div class="hk-vs-warn"><span class="fas fa-exclamation-triangle"></span> Book the hotel by hand</div>' : '') +
                '</div>' +
                '<style>.hk-vs{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;margin:0 0 12px;padding:12px 16px;background:#fff;border:1px solid #e3eaf4;border-left:5px solid #d9b25f;border-radius:12px}' +
                '.hk-vs small{display:block;font-size:10.5px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:#6b7f9b}' +
                '.hk-vs b{display:block;font-size:14px;color:#0a2c55}.hk-vs-no b{font-size:18px;display:inline-block;margin-right:8px}' +
                '.hk-vs-pill{display:inline-block;padding:2px 10px;margin-right:4px;border-radius:99px;color:#fff;font-size:11px;font-weight:700;vertical-align:middle}' +
                '.hk-vs-warn{margin-left:auto;padding:6px 12px;border-radius:8px;background:#fde2e2;color:#a12727;font-weight:700;font-size:12px}</style>';

            this.$el.find('.hk-vs + style').remove();
            this.$el.find('.hk-vs').remove();

            const anchor = this.$el.find('.record').first();

            if (anchor.length) {
                anchor.before(html);
            }
        }

        setStatus(status, message) {
            Espo.Ui.notify(this.translate('saving', 'messages'));

            this.model.save({status: status}, {patch: true})
                .then(() => {
                    Espo.Ui.success(message);
                    this.model.fetch();
                })
                .catch(() => Espo.Ui.error('Could not change the status.'));
        }

        actionApproveVoucher() {
            this.confirm('Approve this voucher? The hotel bookings will be confirmed and rooms assigned.', () => this.setStatus('Approved', 'Voucher approved.'));
        }

        actionCancelVoucher() {
            this.confirm('Cancel this voucher? Its bookings will be cancelled and the rooms released.', () => this.setStatus('Cancelled', 'Voucher cancelled.'));
        }

        actionAddReceipt() {
            const m = this.model;

            this.createView('receipt', 'views/modals/edit', {
                scope: 'CPayment',
                attributes: {
                    voucherId: m.id,
                    voucherName: m.get('name'),
                    paymentType: 'Receipt',
                    paymentDate: this.getDateTime().getToday(),
                    currency: m.get('sellCurrency') || 'PKR',
                    amount: Math.max(0, Number(m.get('balance')) || 0) || null
                }
            }, view => {
                view.render();

                this.listenToOnce(view, 'after:save', () => {
                    this.model.fetch();
                    Espo.Ui.success('Receipt saved and posted to the agent ledger.');
                });
            });
        }

        actionAgentStatement() {
            Espo.Ajax.getRequest('CTravelAgent', {maxSize: 5, where: [{type: 'equals', attribute: 'name', value: this.model.get('agentName') || ''}], select: 'id'})
                .then(r => {
                    const a = (r.list || [])[0];

                    window.open('?entryPoint=hotelAccounts&r=statement&from=2000-01-01' + (a ? '&agent=' + encodeURIComponent(a.id) : ''), '_blank');
                })
                .catch(x => { if (x) { x.errorIsHandled = true; } window.open('?entryPoint=hotelAccounts&r=statement&from=2000-01-01', '_blank'); });
        }

        actionPrintReceipt() {
            window.open('?entryPoint=hotelReceipt&id=' + encodeURIComponent(this.model.id), '_blank');
        }

        actionPrintVoucher() {
            window.open('?entryPoint=hotelVoucherPrint&id=' + encodeURIComponent(this.model.id), '_blank');
        }

        actionPrintWithRates() {
            window.open('?entryPoint=hotelVoucherPrint&rates=1&id=' + encodeURIComponent(this.model.id), '_blank');
        }
    };
});
