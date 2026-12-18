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
                        'id',
                        'bookingNumber',
                        'guestName',
                        'roomId',
                        'roomName',
                        'checkIn',
                        'checkOut',
                        'bookingStatus'
                    ],

                    orderBy: 'createdAt',

                    order: 'desc'
                });


                this.bookings = response.list || [];


                console.log(
                    'HOTEL KURKI BOOKINGS',
                    this.bookings
                );


            } catch (error) {

                console.error(
                    'HOTEL KURKI BOOKINGS ERROR',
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


            const body =
                this.$el.find('.hotel-kurki-bookings-body');


            body.empty();


            if (!this.bookings.length) {

                body.html(`

                    <tr>

                        <td
                            colspan="7"
                            style="
                                text-align:center;
                                padding:20px;
                            "
                        >
                            No bookings found.
                        </td>

                    </tr>

                `);

                return;
            }


            this.bookings.forEach(booking => {

                body.append(`

                    <tr>

                        <td>
                            <strong>
                                ${booking.bookingNumber || '-'}
                            </strong>
                        </td>


                        <td>
                            ${booking.guestName || '-'}
                        </td>


                        <td>
                            ${booking.roomName || '-'}
                        </td>


                        <td>
                            —
                        </td>


                        <td>
                            ${booking.checkIn || '-'}
                        </td>


                        <td>
                            ${booking.checkOut || '-'}
                        </td>


                        <td>
                            <strong>
                                ${booking.bookingStatus || '-'}
                            </strong>
                        </td>

                    </tr>

                `);

            });
        }


        templateContent = `

            <div
                style="
                    width:100%;
                    background:#ffffff;
                    border-radius:16px;
                    padding:18px;
                    box-sizing:border-box;
                    border:1px solid #dceaf4;
                    box-shadow:
                        0 5px 18px
                        rgba(0,50,90,.08);
                "
            >

                <div
                    style="
                        font-size:20px;
                        font-weight:800;
                        color:#1f4e78;
                        margin-bottom:15px;
                    "
                >
                    RECENT BOOKINGS
                </div>


                <table
                    style="
                        width:100%;
                        border-collapse:collapse;
                        font-size:13px;
                    "
                >

                    <thead>

                        <tr>

                            <th
                                style="
                                    text-align:left;
                                    padding:10px;
                                    border-bottom:2px solid #dceaf4;
                                "
                            >
                                BOOKING #
                            </th>


                            <th
                                style="
                                    text-align:left;
                                    padding:10px;
                                    border-bottom:2px solid #dceaf4;
                                "
                            >
                                GUEST
                            </th>


                            <th
                                style="
                                    text-align:left;
                                    padding:10px;
                                    border-bottom:2px solid #dceaf4;
                                "
                            >
                                ROOM NO.
                            </th>


                            <th
                                style="
                                    text-align:left;
                                    padding:10px;
                                    border-bottom:2px solid #dceaf4;
                                "
                            >
                                ROOM TYPE
                            </th>


                            <th
                                style="
                                    text-align:left;
                                    padding:10px;
                                    border-bottom:2px solid #dceaf4;
                                "
                            >
                                CHECK-IN
                            </th>


                            <th
                                style="
                                    text-align:left;
                                    padding:10px;
                                    border-bottom:2px solid #dceaf4;
                                "
                            >
                                CHECK-OUT
                            </th>


                            <th
                                style="
                                    text-align:left;
                                    padding:10px;
                                    border-bottom:2px solid #dceaf4;
                                "
                            >
                                STATUS
                            </th>

                        </tr>

                    </thead>


                    <tbody
                        class="hotel-kurki-bookings-body"
                    >

                        <tr>

                            <td
                                colspan="7"
                                style="
                                    text-align:center;
                                    padding:20px;
                                "
                            >
                                Loading...
                            </td>

                        </tr>

                    </tbody>

                </table>

            </div>

        `;
    };
});