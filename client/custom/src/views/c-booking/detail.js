define('custom:views/c-booking/detail', ['views/detail'], (Dep) => {

    return class extends Dep {

        setup() {
            super.setup();

            this.addMenuItem('buttons', {
                name: 'createVoucher',
                label: 'Create Travel Voucher',
                action: 'createVoucher'
            });

            this.addMenuItem('buttons', {name: 'checkIn', label: 'Check In', action: 'checkIn', style: 'success', hidden: true});
            this.addMenuItem('buttons', {name: 'checkOut', label: 'Check Out', action: 'checkOut', style: 'warning', hidden: true});

            this.addMenuItem('buttons', {name: 'moveRoom', label: 'Move Room', action: 'moveRoom', hidden: true});

            this.listenTo(this.model, 'sync change:bookingStatus', () => this.updateFrontDesk());
            this.once('after:render', () => this.updateFrontDesk());
        }

        updateFrontDesk() {
            const status = this.model.get('bookingStatus');

            if (['Pending', 'Confirmed'].includes(status)) {
                this.showHeaderActionItem('checkIn');
            } else {
                this.hideHeaderActionItem('checkIn');
            }

            if (['Confirmed', 'Checked In'].includes(status)) {
                this.showHeaderActionItem('moveRoom');
            } else {
                this.hideHeaderActionItem('moveRoom');
            }

            if (status === 'Checked In') {
                this.showHeaderActionItem('checkOut');
            } else {
                this.hideHeaderActionItem('checkOut');
            }
        }

        setStatus(status, message) {
            Espo.Ui.notify(this.translate('saving', 'messages'));

            this.model.save({bookingStatus: status}, {patch: true})
                .then(() => {
                    Espo.Ui.success(message);
                    this.updateFrontDesk();
                })
                .catch(() => Espo.Ui.error('Could not change the status.'));
        }

        actionMoveRoom() {
            const m = this.model;
            const hotelId = m.get('hotelId');
            const today = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
            const start = m.get('checkIn') > today ? m.get('checkIn') : today;
            const fd = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : '';
            const esc = (t) => $('<div>').text(t == null ? '' : t).html();
            const where = hotelId ? [{type: 'equals', attribute: 'hotelId', value: hotelId}] : [];

            Espo.Ajax.getRequest('CRoom', {select: 'roomNumber,roomType,roomRate,roomStatus', where: where, maxSize: 200, orderBy: 'roomNumber'}).then((res) => {
                const opts = (res.list || []).filter(r => r.id !== m.get('roomId') && !['Maintenance', 'Out of Order'].includes(r.roomStatus))
                    .map(r => `<option value="${r.id}" data-rate="${r.roomRate || ''}">Room ${esc(r.roomNumber)} - ${esc(r.roomType || '')} - ${esc(r.roomStatus || '')}</option>`).join('');
                const row = (l, c) => `<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><label style="width:120px;margin:0;font-weight:600">${l}</label><div style="flex:1">${c}</div></div>`;
                const body = `<div style="font-size:13px">
                    <div style="margin-bottom:14px;color:#555;text-align:left">${esc(m.get('name'))}: now in <b>${esc(m.get('roomName') || 'room')}</b>, stay ${fd(m.get('checkIn'))} to ${fd(m.get('checkOut'))}. The guest keeps the same booking; nights before the move are billed at the old rate and nights after at the new rate.</div>
                    ${row('New room', `<select class="form-control" id="hk-mv-room"><option value="">Choose room</option>${opts}</select>`)}
                    ${row('Move date', `<input type="date" class="form-control" id="hk-mv-date" value="${start}" min="${esc(m.get('checkIn'))}">`)}
                    <div id="hk-mv-rate" style="margin:-4px 0 12px 132px;color:#0b2a5b;font-weight:600"></div>
                    ${row('Reason', `<select class="form-control" id="hk-mv-reason">${['Guest request','Room problem','Maintenance','Group change','Upgrade','Downgrade','Other'].map(x => `<option>${x}</option>`).join('')}</select>`)}
                    ${row('Notes', `<input class="form-control" id="hk-mv-notes">`)}
                    <div id="hk-mv-err" style="color:#b42318;font-weight:600"></div></div>`;

                const dlg = new Espo.Ui.Dialog({
                    header: 'Move Room', headerText: 'Move Room', body: body, backdrop: true,
                    buttonList: [
                        {name: 'move', text: 'Move Guest', style: 'primary', onClick: () => {
                            const roomId = $('#hk-mv-room').val();
                            if (!roomId) { $('#hk-mv-err').text('Choose the new room.'); return; }
                            Espo.Ajax.postRequest('HotelKurki/RoomMove', {
                                bookingId: m.id, roomId: roomId, moveDate: $('#hk-mv-date').val(),
                                reason: $('#hk-mv-reason').val(), notes: $('#hk-mv-notes').val()
                            }).then((r) => {
                                dlg.close();
                                Espo.Ui.success('Guest moved.' + (r.difference ? ' Bill changed by ' + r.difference + '.' : ''));
                                m.fetch();
                            }).catch((xhr) => {
                                const msg = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : '';
                                $('#hk-mv-err').text(msg || 'Could not move the guest.');
                                if (xhr && xhr.errorIsHandled !== undefined) xhr.errorIsHandled = true;
                            });
                        }},
                        {name: 'cancel', text: 'Cancel', onClick: () => dlg.close()}
                    ]
                });
                dlg.show();
                $('#hk-mv-room').on('change', function () {
                    const r = $(this).find(':selected').data('rate');
                    $('#hk-mv-rate').text(r ? 'Rate for the remaining nights: ' + r + ' per night' : '');
                });
            }).catch(() => Espo.Ui.error('Could not load the rooms.'));
        }

        actionCheckIn() {
            this.setStatus('Checked In', 'Guest checked in.');
        }

        actionCheckOut() {
            this.setStatus('Checked Out', 'Guest checked out.');
        }

        actionCreateVoucher() {
            this.getRouter().dispatch('CHotelVoucher', 'create', {
                attributes: {
                    bookingId: this.model.id,
                    bookingName: this.model.get('name')
                }
            });

            this.getRouter().navigate('#CHotelVoucher/create', {trigger: false});
        }
    };
});