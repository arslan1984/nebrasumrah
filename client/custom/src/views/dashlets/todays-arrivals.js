define('custom:views/dashlets/todays-arrivals', ['views/dashlets/abstract/base'], (BaseView) => {

    return class extends BaseView {

        templateContent = `
            <div class="hotel-kurki-arrivals-marker">

                <div class="hk-arrivals-card">

                    <div class="hk-arrivals-top">

                        <div class="hk-brand">
                            HOTEL KURKI
                        </div>

                        <div class="hk-title">
                            Today's Arrivals
                        </div>

                        <div class="hk-subtitle">
                            Check-in • <span class="hk-today-date"></span>
                        </div>

                        <div class="hk-date-box">

                            <div class="hk-calendar">
                                📅
                            </div>

                            <div>
                                <div class="hk-day"></div>
                                <div class="hk-date"></div>
                            </div>

                        </div>

                        <div class="hk-count">

                            <span class="hk-people">
                                👥
                            </span>

                            <span class="hk-number">
                                0
                            </span>

                            <span class="hk-label">
                                ARRIVALS
                            </span>

                        </div>

                    </div>

                    <div class="hk-table">

                        <div class="hk-head">
                            <div>GUEST</div>
                            <div>ROOM</div>
                            <div>STATUS</div>
                        </div>

                        <div class="hk-arrival-list">
                        </div>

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

            this.arrivals = [];

            this.loadArrivals();
        }


        async loadArrivals() {

            try {

                const response = await Espo.Ajax.getRequest(
                    'CBooking',
                    {
                        maxSize: 20,

                        where: [
                            {
                                type: 'equals',
                                attribute: 'checkIn',
                                value: moment().format('YYYY-MM-DD')
                            }
                        ],

                        orderBy: 'checkIn',
                        order: 'asc'
                    }
                );

                this.arrivals = response.list || [];

                this.render();

            } catch (error) {

                console.error(
                    'Hotel Kurki Today Arrivals:',
                    error
                );

                this.arrivals = [];

                this.render();
            }
        }


        afterRender() {

            super.afterRender();

            this.addStyles();

            this.updateDate();

            this.updateArrivals();

            this.removeEspoMenu();

            this.setupClicks();
        }


        updateDate() {

            const today = moment();

            this.$el.find('.hk-today-date').text(
                today.format('DD MMM YYYY')
            );

            this.$el.find('.hk-day').text(
                today.format('ddd').toUpperCase()
            );

            this.$el.find('.hk-date').text(
                today.format('DD MMM').toUpperCase()
            );
        }


        updateArrivals() {

            const list =
                this.$el.find('.hk-arrival-list');

            const count =
                this.$el.find('.hk-number');

            count.text(
                this.arrivals.length
            );


            if (!this.arrivals.length) {

                list.html(`
                    <div class="hk-empty">
                        No arrivals scheduled for today.
                    </div>
                `);

                return;
            }


            let html = '';


            this.arrivals.forEach(record => {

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
                                    Check-in today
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


        /*
         * SAME METHOD USED BY THE WORKING
         * HOTEL KURKI OCCUPANCY DASHLET.
         *
         * We are NOT changing Occupancy.
         */

        removeEspoMenu() {

            this.$el
                .closest('.dashlet')
                .find('.panel-heading')
                .css({

                    'display': 'block',

                    'height': '0',

                    'min-height': '0',

                    'padding': '0',

                    'margin': '0',

                    'border': '0',

                    'overflow': 'visible'

                });


            /*
             * Remove unnecessary scrolling
             * without affecting the card.
             */

            this.$el.css({

                'overflow': 'visible',

                'height': 'auto',

                'max-height': 'none'

            });


            this.$el
                .closest('.panel-body')
                .css({

                    'overflow': 'visible',

                    'height': 'auto',

                    'max-height': 'none',

                    'padding': '0'

                });


            this.$el
                .closest('.dashlet-content')
                .css({

                    'overflow': 'visible',

                    'height': 'auto',

                    'max-height': 'none'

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
                            $(event.currentTarget)
                                .data('id');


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


                /*
                 * IMPORTANT:
                 * Today's Arrivals ONLY.
                 *
                 * Hide the EspoCRM outer header/menu.
                 * The Occupancy dashlet remains untouched.
                 */

                .hotel-kurki-todays-arrivals
                    .panel-heading,

                .hotel-kurki-todays-arrivals
                    .dashlet-header,

                .hotel-kurki-todays-arrivals
                    .dashlet-head,

                .hotel-kurki-todays-arrivals
                    .dropdown,

                .hotel-kurki-todays-arrivals
                    .dropdown-toggle,

                .hotel-kurki-todays-arrivals
                    .btn-group,

                .hotel-kurki-todays-arrivals
                    [data-action="showMenu"],

                .hotel-kurki-todays-arrivals
                    [data-action="showOptions"] {

                    display: none !important;

                }


                /*
                 * CARD
                 */

                .hk-arrivals-card {

                    width: 100%;

                    box-sizing: border-box;

                    background: #ffffff;

                    border: 1px solid #d7e8f7;

                    border-radius: 26px;

                    overflow: hidden;

                    box-shadow:
                        0 10px 28px
                        rgba(20, 90, 140, .10);

                    font-family:
                        -apple-system,
                        BlinkMacSystemFont,
                        "Segoe UI",
                        Arial,
                        sans-serif;

                }


                .hk-arrivals-card::after {

                    content: "";

                    display: block;

                    height: 6px;

                    background: #0878c9;

                }


                /*
                 * TOP
                 */

                .hk-arrivals-top {

                    position: relative;

                    padding:
                        25px
                        28px
                        18px;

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

                    line-height: 1.15;

                    font-weight: 700;

                    margin-top: 4px;

                }


                .hk-subtitle {

                    color: #6d93b7;

                    font-size: 16px;

                    margin-top: 7px;

                }


                /*
                 * DATE
                 */

                .hk-date-box {

                    position: absolute;

                    right: 28px;

                    top: 25px;

                    width: 165px;

                    height: 72px;

                    border-radius: 15px;

                    background: #f0f8ff;

                    border:
                        1px solid #d0e8fa;

                    display: flex;

                    align-items: center;

                    padding: 0 14px;

                    box-sizing: border-box;

                }


                .hk-calendar {

                    font-size: 28px;

                    margin-right: 11px;

                }


                .hk-day {

                    color: #6289ad;

                    font-size: 12px;

                    font-weight: 700;

                    letter-spacing: 1px;

                }


                .hk-date {

                    color: #123f6c;

                    font-size: 19px;

                    font-weight: 700;

                    margin-top: 2px;

                }


                /*
                 * COUNT
                 */

                .hk-count {

                    display: inline-flex;

                    align-items: center;

                    margin-top: 20px;

                    padding:
                        8px
                        17px;

                    border-radius: 13px;

                    background: #eaf6ff;

                    border:
                        1px solid #d5ebfb;

                }


                .hk-people {

                    font-size: 21px;

                    margin-right: 10px;

                }


                .hk-number {

                    color: #075f9f;

                    font-size: 26px;

                    font-weight: 700;

                    margin-right: 9px;

                }


                .hk-label {

                    color: #3976a2;

                    font-size: 13px;

                    font-weight: 700;

                    letter-spacing: 1px;

                }


                /*
                 * TABLE
                 */

                .hk-table {

                    padding:
                        8px
                        28px
                        0;

                }


                .hk-head,
                .hk-row {

                    display: grid;

                    grid-template-columns:
                        minmax(0, 1fr)
                        105px
                        145px;

                    align-items: center;

                }


                .hk-head {

                    padding: 10px 0;

                    border-bottom:
                        1px solid #dceaf5;

                }


                .hk-head div {

                    color: #6088ad;

                    font-size: 13px;

                    font-weight: 700;

                    letter-spacing: 1.3px;

                }


                .hk-row {

                    min-height: 70px;

                    border-bottom:
                        1px solid #e2edf6;

                    cursor: pointer;

                }


                .hk-row:hover {

                    background: #f7fbff;

                }


                .hk-guest {

                    display: flex;

                    align-items: center;

                    min-width: 0;

                }


                .hk-avatar {

                    width: 52px;

                    height: 52px;

                    min-width: 52px;

                    border-radius: 50%;

                    background:
                        linear-gradient(
                            145deg,
                            #0d83d2,
                            #1264a7
                        );

                    color: #fff;

                    display: flex;

                    align-items: center;

                    justify-content: center;

                    font-size: 16px;

                    font-weight: 700;

                    margin-right: 13px;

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

                    color: #6b91b3;

                    font-size: 13px;

                    margin-top: 3px;

                }


                /*
                 * ROOM
                 */

                .hk-room {

                    display: inline-flex;

                    justify-content: center;

                    min-width: 58px;

                    padding:
                        8px 9px;

                    border-radius: 11px;

                    background: #f0f8ff;

                    border:
                        1px solid #dceefa;

                    color: #15517e;

                    font-size: 16px;

                    font-weight: 700;

                }


                /*
                 * STATUS
                 */

                .hk-status {

                    display: inline-flex;

                    align-items: center;

                    padding:
                        8px 12px;

                    border-radius: 25px;

                    font-size: 12px;

                    font-weight: 700;

                    letter-spacing: .5px;

                    white-space: nowrap;

                }


                .hk-status-dot {

                    width: 9px;

                    height: 9px;

                    border-radius: 50%;

                    margin-right: 8px;

                }


                .hk-confirmed {

                    background: #e4f8f0;

                    color: #149565;

                }


                .hk-confirmed
                    .hk-status-dot {

                    background: #12a874;

                }


                .hk-checked {

                    background: #e8f5ff;

                    color: #1673c4;

                }


                .hk-checked
                    .hk-status-dot {

                    background: #1683d8;

                }


                .hk-pending {

                    background: #fff6df;

                    color: #a87309;

                }


                .hk-pending
                    .hk-status-dot {

                    background: #e2a516;

                }


                .hk-cancelled {

                    background: #fff0f0;

                    color: #c44b4b;

                }


                .hk-cancelled
                    .hk-status-dot {

                    background: #d65c5c;

                }


                .hk-empty {

                    padding: 35px 10px;

                    text-align: center;

                    color: #7194b2;

                }


                /*
                 * FOOTER
                 */

                .hk-footer {

                    display: flex;

                    justify-content:
                        space-between;

                    align-items: center;

                    padding:
                        17px 28px 18px;

                    color: #6089ad;

                    font-size: 13px;

                    font-weight: 600;

                }


                .hk-footer-dot {

                    display: inline-block;

                    width: 9px;

                    height: 9px;

                    border-radius: 50%;

                    background: #0878c9;

                    margin-right: 8px;

                }


                .hk-footer-brand {

                    color: #6288a9;

                    font-size: 11px;

                    font-weight: 700;

                    letter-spacing: 1.5px;

                }

            `;


            document.head.appendChild(style);
        }

    };

});