define('custom:views/dashlets/recent-bookings', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'RecentBookings';

        setup() {
            super.setup();

            this.bookings = [];

            this.wait(this.loadBookings());
        }

        async loadBookings() {

            try {

                const response = await Espo.Ajax.getRequest('CBooking', {
                    maxSize: 10,
                    select: [
                        'name',
                        'guestName',
                        'guestId',
                        'roomName',
                        'roomId',
                        'checkIn',
                        'checkOut',
                        'bookingStatus'
                    ]
                });

                const bookings = response.list || [];

                for (const booking of bookings) {

                    booking.roomType = '-';

                    if (booking.roomId) {

                        try {

                            const room = await Espo.Ajax.getRequest(
                                'CRoom/' + booking.roomId
                            );

                            booking.roomType = room.roomType || '-';

                        } catch (error) {

                            console.error(
                                'Room Type lookup error:',
                                error
                            );
                        }
                    }

                    const status = booking.bookingStatus;

                    if (status === 'Pending') {

                        booking.statusClass =
                            'background:#dff3e4;color:#198754;';

                    } else if (status === 'No Show') {

                        booking.statusClass =
                            'background:#f8d7da;color:#b02a37;';

                    } else if (status === 'Confirmed') {

                        booking.statusClass =
                            'background:#cfe2ff;color:#084298;';

                    } else if (status === 'Checked In') {

                        booking.statusClass =
                            'background:#ffe5b4;color:#9a5700;';

                    } else if (status === 'Checked Out') {

                        booking.statusClass =
                            'background:#e2e3e5;color:#41464b;';

                    } else {

                        booking.statusClass =
                            'background:#eeeeee;color:#333333;';
                    }
                }

                this.bookings = bookings;

            } catch (error) {

                console.error(
                    'Recent Bookings error:',
                    error
                );

                this.bookings = [];
            }
        }

        data() {

            return {
                bookings: this.bookings
            };
        }

        afterRender() {

            super.afterRender();

            this.$el.css({
                'overflow': 'visible',
                'height': 'auto',
                'max-height': 'none'
            });

            this.$el.closest('.panel-body').css({
                'overflow': 'visible',
                'height': 'auto',
                'max-height': 'none'
            });

            this.$el.closest('.dashlet-content').css({
                'overflow': 'visible',
                'height': 'auto',
                'max-height': 'none'
            });
        }

        templateContent = `

            <style>

                /* =========================================
                   RECENT BOOKINGS - COMPACT DESIGN
                   ========================================= */

                .recent-bookings-wrapper {
                    width: 100%;
                    max-width: 850px;
                    margin: 0 auto;
                    overflow: visible;
                    box-sizing: border-box;
                    padding: 7px;
                    background: #ffffff;
                    border-radius: 6px;
                }


                /* TABLE */

                .recent-bookings-table {
                    width: 100%;
                    max-width: 850px;
                    table-layout: fixed;
                    border-collapse: collapse;
                    margin: 0 auto;
                    font-size: 13px;
                }


                /* TABLE HEADER */

                .recent-bookings-table th {
                    padding: 7px 4px;
                    font-size: 11px;
                    font-weight: 700;
                    line-height: 1.1;
                    vertical-align: middle;
                }


                /* TABLE CELLS */

                .recent-bookings-table td {
                    padding: 6px 4px;
                    font-size: 13px;
                    line-height: 1.15;
                    vertical-align: middle;
                    overflow: hidden;
                    text-overflow: ellipsis;
                    white-space: nowrap;
                }


                /* LINKS */

                .recent-bookings-table a {
                    font-size: 13px;
                    font-weight: 600;
                    text-decoration: none;
                }


                /* BOOKING NUMBER */

                .recent-booking-number {
                    font-size: 13px;
                    font-weight: 600;
                }


                /* GUEST */

                .recent-booking-guest {
                    font-size: 13px;
                    font-weight: 600;
                }


                /* ROOM */

                .recent-booking-room {
                    font-size: 13px;
                    font-weight: 600;
                }


                .recent-booking-room-type {
                    font-size: 11px;
                    color: #6c757d;
                    margin-left: 3px;
                    white-space: nowrap;
                }


                /* STATUS */

                .recent-booking-status {
                    display: inline-block;
                    padding: 3px 8px;
                    border-radius: 12px;
                    font-size: 11px;
                    font-weight: 700;
                    white-space: nowrap;
                    line-height: 1.1;
                }


                /* VIEW ALL BUTTON */

                .recent-bookings-view-all {
                    text-align: center;
                    margin-top: 7px;
                }


                .recent-bookings-view-all a {
                    display: inline-block;
                    background: #1f4e78;
                    color: #ffffff;
                    padding: 7px 18px;
                    border-radius: 5px;
                    text-decoration: none;
                    font-size: 12px;
                    font-weight: 600;
                }


                /* =========================================
                   COLUMN WIDTHS
                   ========================================= */

                .recent-bookings-table th:nth-child(1),
                .recent-bookings-table td:nth-child(1) {
                    width: 13%;
                }

                .recent-bookings-table th:nth-child(2),
                .recent-bookings-table td:nth-child(2) {
                    width: 23%;
                }

                .recent-bookings-table th:nth-child(3),
                .recent-bookings-table td:nth-child(3) {
                    width: 14%;
                }

                .recent-bookings-table th:nth-child(4),
                .recent-bookings-table td:nth-child(4) {
                    width: 15%;
                }

                .recent-bookings-table th:nth-child(5),
                .recent-bookings-table td:nth-child(5) {
                    width: 15%;
                }

                .recent-bookings-table th:nth-child(6),
                .recent-bookings-table td:nth-child(6) {
                    width: 20%;
                }


            </style>


            <div class="recent-bookings-wrapper">


                <!-- TITLE -->

                <h3 style="
                    margin:0 0 7px 0;
                    padding-bottom:5px;
                    border-bottom:3px solid #1f4e78;
                    color:#1f4e78;
                    font-size:17px;
                    font-weight:700;
                    line-height:1.1;
                ">
                    RECENT BOOKINGS
                </h3>


                <!-- TABLE -->

                <table
                    class="recent-bookings-table table table-bordered table-hover"
                >

                    <thead>

                        <tr style="
                            background:#1f4e78;
                            color:#ffffff;
                            text-align:center;
                        ">


                            <!-- BOOKING # -->

                            <th style="
                                color:#ffffff;
                            ">
                                BOOKING #
                            </th>


                            <!-- GUEST -->

                            <th style="
                                color:#ffffff;
                            ">
                                GUEST
                            </th>


                            <!-- ROOM -->

                            <th style="
                                color:#ffffff;
                            ">
                                ROOM
                            </th>


                            <!-- CHECK-IN -->

                            <th style="
                                color:#ffffff;
                            ">
                                CHECK-IN
                            </th>


                            <!-- CHECK-OUT -->

                            <th style="
                                color:#ffffff;
                            ">
                                CHECK-OUT
                            </th>


                            <!-- STATUS -->

                            <th style="
                                color:#ffffff;
                            ">
                                STATUS
                            </th>


                        </tr>

                    </thead>


                    <tbody>

                        {{#each bookings}}

                        <tr>


                            <!-- BOOKING -->

                            <td style="
                                text-align:center;
                            ">

                                <a
                                    class="recent-booking-number"
                                    href="#CBooking/view/{{id}}"
                                >
                                    {{name}}
                                </a>

                            </td>


                            <!-- GUEST -->

                            <td>

                                <a
                                    class="recent-booking-guest"
                                    href="#CGuest/view/{{guestId}}"
                                >
                                    {{guestName}}
                                </a>

                            </td>


                            <!-- ROOM -->

                            <td style="
                                text-align:center;
                            ">

                                <a
                                    class="recent-booking-room"
                                    href="#CRoom/view/{{roomId}}"
                                >
                                    {{roomName}}
                                </a>

                                <span class="recent-booking-room-type">
                                    · {{roomType}}
                                </span>

                            </td>


                            <!-- CHECK-IN -->

                            <td style="
                                text-align:center;
                            ">
                                {{checkIn}}
                            </td>


                            <!-- CHECK-OUT -->

                            <td style="
                                text-align:center;
                            ">
                                {{checkOut}}
                            </td>


                            <!-- STATUS -->

                            <td style="
                                text-align:center;
                            ">

                                <span
                                    class="recent-booking-status"
                                    style="{{statusClass}}"
                                >
                                    {{bookingStatus}}
                                </span>

                            </td>


                        </tr>

                        {{/each}}

                    </tbody>

                </table>


                <!-- VIEW ALL -->

                <div class="recent-bookings-view-all">

                    <a href="#CBooking">
                        VIEW ALL BOOKINGS
                    </a>

                </div>


            </div>

        `;
    }
});