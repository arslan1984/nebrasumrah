define('custom:views/dashlets/todays-departures', ['views/dashlets/abstract/base'], (BaseView) => {

    return class extends BaseView {

        templateContent = `
            <div class="hotel-kurki-departures-marker">

                <div class="hk-arrivals-card">

                    <div class="hk-arrivals-top">

                        <div class="hk-brand">
                            HOTEL KURKI
                        </div>

                        <div class="hk-title">
                            Today's Departures
                        </div>

                        <div class="hk-subtitle">
                            Check-out • <span class="hk-today-date"></span>
                        </div>

                        <div class="hk-date-box">
                            <div class="hk-calendar">📅</div>
                            <div>
                                <div class="hk-day"></div>
                                <div class="hk-date"></div>
                            </div>
                        </div>

                        <div class="hk-count">
                            <span class="hk-people">👥</span>
                            <span class="hk-number">0</span>
                            <span class="hk-label">DEPARTURES</span>
                        </div>

                    </div>

                    <div class="hk-table">

                        <div class="hk-head">
                            <div>GUEST</div>
                            <div>ROOM</div>
                            <div>STATUS</div>
                        </div>

                        <div class="hk-departure-list"></div>

                    </div>

                    <div class="hk-footer">
                        <div>
                            <span class="hk-footer-dot"></span>
                            Front Desk
                        </div>

                        <div class="hk-footer-brand">
                            HOTEL KURKI
                        </div>
                    </div>

                </div>
            </div>
        `;

        setup() {

            super.setup();

            this.departures = [];

            this.loadDepartures();
        }

        async loadDepartures() {

            try {

                const response = await Espo.Ajax.getRequest(
                    'CBooking',
                    {
                        maxSize: 20,

                        where: [
                            {
                                type: 'equals',
                                attribute: 'checkOut',
                                value: moment().format('YYYY-MM-DD')
                            }
                        ],

                        orderBy: 'checkOut',
                        order: 'asc'
                    }
                );

                this.departures = response.list || [];

                console.log(
                    "Hotel Kurki Today's Departures:",
                    this.departures
                );

                this.render();

            } catch (error) {

                console.error(
                    "Hotel Kurki Today's Departures:",
                    error
                );

                this.departures = [];

                this.render();
            }
        }

        afterRender() {

            super.afterRender();

            this.addStyles();

            this.updateDate();

            this.updateDepartures();

            this.removeEspoMenu();

            this.setupClicks();
        }

        updateDate() {

            const today = moment();

            this.$el
                .find('.hk-today-date')
                .text(
                    today.format('DD MMM YYYY')
                );

            this.$el
                .find('.hk-day')
                .text(
                    today.format('ddd').toUpperCase()
                );

            this.$el
                .find('.hk-date')
                .text(
                    today.format('DD MMM').toUpperCase()
                );
        }

        updateDepartures() {

            const list =
                this.$el.find('.hk-departure-list');

            const count =
                this.$el.find('.hk-number');

            count.text(
                this.departures.length
            );

            if (!this.departures.length) {

                list.html(`
                    <div class="hk-empty">
                        No departures scheduled for today.
                    </div>
                `);

                return;
            }

            let html = '';

            this.departures.forEach(record => {

                const guestName =
                    record.guestName ||
                    (record.guest && record.guest.name) ||
                    record.name ||
                    'Guest';

                const roomName =
                    record.roomName ||
                    (record.room && record.room.name) ||
                    '—';

                const status =
                    record.bookingStatus ||
                    'Pending';

                const initials =
                    this.getInitials(guestName);

                const statusClass =
                    this.getStatusClass(status);

                const statusText =
                    this.getStatusText(status);

                html += `
                    <div
                        class="hk-row"
                        data-id="${this.escape(record.id)}"
                    >

                        <div class="hk-guest">

                            <div class="hk-avatar">
                                ${this.escape(initials)}
                            </div>

                            <div class="hk-guest-info">

                                <div class="hk-name">
                                    ${this.escape(guestName)}
                                </div>

                                <div class="hk-checkin">
                                    Check-out today
                                </div>

                            </div>

                        </div>

                        <div>

                            <span class="hk-room">
                                ${this.escape(roomName)}
                            </span>

                        </div>

                        <div>

                            <span class="hk-status ${statusClass}">

                                <span class="hk-status-dot"></span>

                                ${statusText}

                            </span>

                        </div>

                    </div>
                `;
            });

            list.html(html);
        }

        removeEspoMenu() {

            this.$el
                .closest('.dashlet')
                .find('.panel-heading')
                .css({
                    display: 'block',
                    height: '0',
                    minHeight: '0',
                    padding: '0',
                    margin: '0',
                    border: '0',
                    overflow: 'visible'
                });

            this.$el.css({
                overflow: 'visible',
                height: 'auto',
                maxHeight: 'none'
            });

            this.$el
                .closest('.panel-body')
                .css({
                    overflow: 'visible',
                    height: 'auto',
                    maxHeight: 'none',
                    padding: '0'
                });

            this.$el
                .closest('.dashlet-content')
                .css({
                    overflow: 'visible',
                    height: 'auto',
                    maxHeight: 'none'
                });
        }

        setupClicks() {

            this.$el
                .find('.hk-row')
                .off('click.hotelKurki')
                .on(
                    'click.hotelKurki',
                    (event) => {

                        const id =
                            $(event.currentTarget).data('id');

                        if (id) {

                            window.location.hash =
                                '#CBooking/view/' + id;
                        }
                    }
                );
        }

        getInitials(name) {

            const parts =
                String(name)
                    .trim()
                    .split(/\s+/);

            if (parts.length === 1) {

                return parts[0]
                    .substring(0, 2)
                    .toUpperCase();
            }

            return (
                parts[0].charAt(0) +
                parts[parts.length - 1].charAt(0)
            ).toUpperCase();
        }

        getStatusClass(status) {

            if (status === 'Confirmed') {

                return 'hk-confirmed';
            }

            if (status === 'Checked In') {

                return 'hk-checked';
            }

            if (
                status === 'Cancelled' ||
                status === 'No Show'
            ) {

                return 'hk-cancelled';
            }

            return 'hk-pending';
        }

        getStatusText(status) {

            if (status === 'Checked In') {

                return 'CHECKED IN';
            }

            if (status === 'Checked Out') {

                return 'CHECKED OUT';
            }

            if (status === 'Cancelled') {

                return 'CANCELLED';
            }

            if (status === 'No Show') {

                return 'NO SHOW';
            }

            if (status === 'Confirmed') {

                return 'CONFIRMED';
            }

            return 'PENDING';
        }

        escape(value) {

            return String(value ?? '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#039;');
        }

        addStyles() {

            if (
                document.getElementById(
                    'hotel-kurki-arrivals-css'
                )
            ) {

                return;
            }

            const style =
                document.createElement('style');

            style.id =
                'hotel-kurki-arrivals-css';

            style.textContent = `

                .hk-arrivals-card {

                    position: relative;

                    width: 100%;

                    box-sizing: border-box;

                    background: #ffffff;

                    border: 1px solid #d7e8f7;

                    border-radius: 26px;

                    box-shadow:
                        0 10px 28px
                        rgba(20,90,140,.10);

                    overflow: hidden;

                    font-family:
                        -apple-system,
                        BlinkMacSystemFont,
                        "Segoe UI",
                        Arial,
                        sans-serif;
                }

                .hk-arrivals-card::after {

                    content: "";

                    position: absolute;

                    left: 0;

                    top: 0;

                    bottom: 0;

                    width: 6px;

                    background: #0878c9;
                }

                .hk-arrivals-top {

                    position: relative;

                    padding:
                        25px 28px 18px 28px;
                }

                .hk-brand {

                    color: #5b86aa;

                    font-size: 14px;

                    font-weight: 700;

                    letter-spacing: 2px;
                }

                .hk-title {

                    color: #123b67;

                    font-size: 32px;

                    line-height: 1.2;

                    font-weight: 700;

                    margin-top: 6px;
                }

                .hk-subtitle {

                    color: #6d93b7;

                    font-size: 16px;

                    margin-top: 8px;
                }

                .hk-date-box {

                    position: absolute;

                    right: 28px;

                    top: 25px;

                    width: 165px;

                    height: 72px;

                    box-sizing: border-box;

                    display: flex;

                    align-items: center;

                    gap: 12px;

                    padding: 10px 14px;

                    background: #f0f8ff;

                    border: 1px solid #d0e8fa;

                    border-radius: 15px;
                }

                .hk-calendar {

                    font-size: 25px;
                }

                .hk-day {

                    color: #6d93b7;

                    font-size: 12px;

                    font-weight: 700;

                    letter-spacing: 1px;
                }

                .hk-date {

                    color: #123b67;

                    font-size: 17px;

                    font-weight: 700;

                    margin-top: 3px;
                }

                .hk-count {

                    display: inline-flex;

                    align-items: center;

                    gap: 7px;

                    margin-top: 20px;

                    padding: 8px 17px;

                    background: #eaf6ff;

                    border: 1px solid #d5ebfb;

                    border-radius: 13px;

                    color: #075f9f;

                    font-size: 14px;

                    font-weight: 700;
                }

                .hk-people {

                    font-size: 17px;
                }

                .hk-number {

                    font-size: 18px;

                    color: #123b67;
                }

                .hk-label {

                    font-size: 12px;

                    letter-spacing: 1px;
                }

                .hk-table {

                    padding:
                        8px 28px 0 28px;
                }

                .hk-head,
                .hk-row {

                    display: grid;

                    grid-template-columns:
                        minmax(0, 1fr)
                        105px
                        145px;

                    column-gap: 10px;

                    align-items: center;
                }

                .hk-head {

                    padding:
                        8px 0 10px 0;

                    color: #86a8c5;

                    font-size: 11px;

                    font-weight: 700;

                    letter-spacing: 1.2px;
                }

                .hk-row {

                    min-height: 70px;

                    border-top:
                        1px solid #edf4f9;

                    cursor: pointer;

                    transition:
                        background .15s ease;
                }

                .hk-row:hover {

                    background: #f8fcff;
                }

                .hk-guest {

                    display: flex;

                    align-items: center;

                    gap: 13px;

                    min-width: 0;
                }

                .hk-avatar {

                    flex: 0 0 52px;

                    width: 52px;

                    height: 52px;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    border-radius: 50%;

                    background:
                        linear-gradient(
                            135deg,
                            #0d83d2,
                            #1264a7
                        );

                    color: #ffffff;

                    font-size: 14px;

                    font-weight: 700;
                }

                .hk-guest-info {

                    min-width: 0;
                }

                .hk-name {

                    color: #123f6d;

                    font-size: 16px;

                    font-weight: 700;

                    white-space: nowrap;

                    overflow: hidden;

                    text-overflow: ellipsis;
                }

                .hk-checkin {

                    color: #8aa9c1;

                    font-size: 12px;

                    margin-top: 4px;
                }

                .hk-room {

                    display: inline-flex;

                    align-items: center;

                    justify-content: center;

                    min-width: 58px;

                    box-sizing: border-box;

                    padding:
                        8px 9px;

                    border-radius: 11px;

                    background: #f0f8ff;

                    border: 1px solid #dceefa;

                    color: #15517e;

                    font-size: 16px;

                    font-weight: 700;
                }

                .hk-status {

                    display: inline-flex;

                    align-items: center;

                    gap: 7px;

                    padding:
                        7px 10px;

                    border-radius: 10px;

                    font-size: 11px;

                    font-weight: 700;

                    letter-spacing: .4px;

                    white-space: nowrap;
                }

                .hk-status-dot {

                    width: 7px;

                    height: 7px;

                    border-radius: 50%;

                    display: inline-block;
                }

                .hk-confirmed {

                    background: #eaf8ef;

                    color: #21824b;
                }

                .hk-confirmed .hk-status-dot {

                    background: #32a861;
                }

                .hk-checked {

                    background: #eaf6ff;

                    color: #1268a4;
                }

                .hk-checked .hk-status-dot {

                    background: #1687cf;
                }

                .hk-pending {

                    background: #fff7e8;

                    color: #a66a08;
                }

                .hk-pending .hk-status-dot {

                    background: #e6a22c;
                }

                .hk-cancelled {

                    background: #fff0f0;

                    color: #b34b4b;
                }

                .hk-cancelled .hk-status-dot {

                    background: #d85a5a;
                }

                .hk-empty {

                    padding: 35px 20px;

                    text-align: center;

                    color: #7e9db6;

                    font-size: 14px;
                }

                .hk-footer {

                    display: flex;

                    align-items: center;

                    justify-content: space-between;

                    padding:
                        17px 28px 18px 28px;

                    margin-top: 8px;

                    border-top:
                        1px solid #edf4f9;

                    color: #7f9db5;

                    font-size: 12px;

                    font-weight: 600;
                }

                .hk-footer-dot {

                    display: inline-block;

                    width: 7px;

                    height: 7px;

                    border-radius: 50%;

                    margin-right: 6px;

                    background: #31a764;

                }

                .hk-footer-brand {

                    color: #9ab2c6;

                    font-size: 11px;

                    font-weight: 700;

                    letter-spacing: 1.5px;
                }

                .hotel-kurki-departures-marker {

                    width: 100%;

                    overflow: visible;
                }

            `;

            document.head.appendChild(style);
        }
    };
});