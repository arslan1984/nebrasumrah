define('custom:views/dashlets/upcoming-checkins', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'UpcomingCheckins';

        setup() {
            super.setup();
            this.bookings = [];
            this.wait(this.loadBookings());
        }

        async loadBookings() {

            try {

                const response = await Espo.Ajax.getRequest('CBooking', {
                    maxSize: 200,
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

                const allBookings = response.list || [];

                const today = new Date();
                today.setHours(0, 0, 0, 0);

                this.bookings = allBookings
                    .filter(function (booking) {

                        if (!booking.checkIn) {
                            return false;
                        }

                        const checkInDate = new Date(
                            String(booking.checkIn).substring(0, 10)
                        );

                        return checkInDate >= today;

                    })
                    .sort(function (a, b) {

                        const dateA = new Date(
                            String(a.checkIn).substring(0, 10)
                        );

                        const dateB = new Date(
                            String(b.checkIn).substring(0, 10)
                        );

                        return dateA - dateB;

                    })
                    .slice(0, 10);

                console.log("Upcoming Check-ins:", this.bookings);

            } catch (error) {

                console.error("Upcoming Check-ins Error:", error);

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
                overflow: 'visible',
                height: 'auto',
                maxHeight: 'none',
                minHeight: '0'
            });

            this.$el.find('.dashlet-content').css({
                overflow: 'visible',
                height: 'auto',
                maxHeight: 'none'
            });
        }

        templateContent = `

            <div style="
                width:100%;
                box-sizing:border-box;
                padding:16px;
                background:linear-gradient(135deg,#ffffff,#f5f9fc);
                border-radius:12px;
            ">

                <div style="
                    display:flex;
                    align-items:center;
                    justify-content:space-between;
                    padding-bottom:12px;
                    margin-bottom:12px;
                    border-bottom:3px solid #1f4e78;
                ">

                    <div style="
                        font-size:21px;
                        font-weight:800;
                        color:#1f4e78;
                    ">
                        📅 UPCOMING CHECK-INS
                    </div>

                    <div style="
                        font-size:12px;
                        font-weight:700;
                        color:#777;
                    ">
                        NEXT 10 ARRIVALS
                    </div>

                </div>


                {{#if bookings}}

                    <table style="
                        width:100%;
                        border-collapse:collapse;
                        font-size:13px;
                    ">

                        <thead>

                            <tr style="
                                background:#1f4e78;
                                color:#ffffff;
                            ">

                                <th style="
                                    padding:9px;
                                    text-align:center;
                                    font-weight:800;
                                ">
                                    BOOKING #
                                </th>

                                <th style="
                                    padding:9px;
                                    text-align:left;
                                    font-weight:800;
                                ">
                                    GUEST
                                </th>

                                <th style="
                                    padding:9px;
                                    text-align:center;
                                    font-weight:800;
                                ">
                                    ROOM
                                </th>

                                <th style="
                                    padding:9px;
                                    text-align:center;
                                    font-weight:800;
                                ">
                                    CHECK-IN
                                </th>

                                <th style="
                                    padding:9px;
                                    text-align:center;
                                    font-weight:800;
                                ">
                                    STATUS
                                </th>

                            </tr>

                        </thead>


                        <tbody>

                            {{#each bookings}}

                                <tr style="
                                    border-bottom:1px solid #dddddd;
                                ">

                                    <td style="
                                        padding:9px;
                                        text-align:center;
                                        font-weight:700;
                                    ">

                                        <a href="#CBooking/view/{{id}}">
                                            {{name}}
                                        </a>

                                    </td>


                                    <td style="
                                        padding:9px;
                                    ">

                                        <a href="#CGuest/view/{{guestId}}">
                                            {{guestName}}
                                        </a>

                                    </td>


                                    <td style="
                                        padding:9px;
                                        text-align:center;
                                    ">

                                        <a href="#CRoom/view/{{roomId}}">
                                            {{roomName}}
                                        </a>

                                    </td>


                                    <td style="
                                        padding:9px;
                                        text-align:center;
                                        font-weight:700;
                                        color:#1769aa;
                                    ">

                                        {{checkIn}}

                                    </td>


                                    <td style="
                                        padding:9px;
                                        text-align:center;
                                        font-weight:700;
                                    ">

                                        {{bookingStatus}}

                                    </td>

                                </tr>

                            {{/each}}

                        </tbody>

                    </table>

                {{else}}

                    <div style="
                        text-align:center;
                        padding:25px;
                        color:#777777;
                        font-weight:600;
                    ">
                        No upcoming check-ins.
                    </div>

                {{/if}}

            </div>
        `;
    }
});