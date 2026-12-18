define('custom:views/dashlets/booking-status-summary', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'BookingStatusSummary';

        setup() {
            super.setup();
            this.statuses = {
                confirmed: 0,
                pending: 0,
                checkedIn: 0,
                checkedOut: 0,
                cancelled: 0
            };

            this.wait(this.loadBookings());
        }

        async loadBookings() {

            try {

                const response = await Espo.Ajax.getRequest('CBooking', {
                    maxSize: 200,
                    select: [
                        'bookingStatus'
                    ]
                });

                const bookings = response.list || [];

                bookings.forEach(function (booking) {

                    const status = String(booking.bookingStatus || '')
                        .trim()
                        .toLowerCase();

                    if (status === 'confirmed') {
                        this.statuses.confirmed++;
                    }

                    else if (status === 'pending') {
                        this.statuses.pending++;
                    }

                    else if (
                        status === 'checked in' ||
                        status === 'checkedin' ||
                        status === 'check-in'
                    ) {
                        this.statuses.checkedIn++;
                    }

                    else if (
                        status === 'checked out' ||
                        status === 'checkedout' ||
                        status === 'check-out'
                    ) {
                        this.statuses.checkedOut++;
                    }

                    else if (status === 'cancelled' || status === 'canceled') {
                        this.statuses.cancelled++;
                    }

                }, this);

                console.log('Booking Status Summary:', this.statuses);

            } catch (error) {

                console.error('Booking Status Summary Error:', error);

            }
        }

        data() {
            return {
                statuses: this.statuses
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
                    margin-bottom:15px;
                    border-bottom:3px solid #1f4e78;
                ">

                    <div style="
                        font-size:21px;
                        font-weight:800;
                        color:#1f4e78;
                    ">
                        📊 BOOKING STATUS
                    </div>

                    <div style="
                        font-size:12px;
                        font-weight:700;
                        color:#777;
                    ">
                        CURRENT BOOKINGS
                    </div>

                </div>


                <div style="
                    display:grid;
                    grid-template-columns:repeat(5,1fr);
                    gap:12px;
                    width:100%;
                ">


                    <!-- CONFIRMED -->

                    <div style="
                        background:#187346;
                        color:#ffffff;
                        border-radius:10px;
                        padding:15px 8px;
                        text-align:center;
                        box-shadow:0 4px 10px rgba(0,0,0,0.14);
                    ">

                        <div style="
                            font-size:28px;
                            font-weight:800;
                            line-height:32px;
                        ">
                            {{statuses.confirmed}}
                        </div>

                        <div style="
                            font-size:12px;
                            font-weight:800;
                            margin-top:5px;
                        ">
                            CONFIRMED
                        </div>

                    </div>


                    <!-- PENDING -->

                    <div style="
                        background:#b86500;
                        color:#ffffff;
                        border-radius:10px;
                        padding:15px 8px;
                        text-align:center;
                        box-shadow:0 4px 10px rgba(0,0,0,0.14);
                    ">

                        <div style="
                            font-size:28px;
                            font-weight:800;
                            line-height:32px;
                        ">
                            {{statuses.pending}}
                        </div>

                        <div style="
                            font-size:12px;
                            font-weight:800;
                            margin-top:5px;
                        ">
                            PENDING
                        </div>

                    </div>


                    <!-- CHECKED IN -->

                    <div style="
                        background:#1769aa;
                        color:#ffffff;
                        border-radius:10px;
                        padding:15px 8px;
                        text-align:center;
                        box-shadow:0 4px 10px rgba(0,0,0,0.14);
                    ">

                        <div style="
                            font-size:28px;
                            font-weight:800;
                            line-height:32px;
                        ">
                            {{statuses.checkedIn}}
                        </div>

                        <div style="
                            font-size:12px;
                            font-weight:800;
                            margin-top:5px;
                        ">
                            CHECKED IN
                        </div>

                    </div>


                    <!-- CHECKED OUT -->

                    <div style="
                        background:#58348a;
                        color:#ffffff;
                        border-radius:10px;
                        padding:15px 8px;
                        text-align:center;
                        box-shadow:0 4px 10px rgba(0,0,0,0.14);
                    ">

                        <div style="
                            font-size:28px;
                            font-weight:800;
                            line-height:32px;
                        ">
                            {{statuses.checkedOut}}
                        </div>

                        <div style="
                            font-size:12px;
                            font-weight:800;
                            margin-top:5px;
                        ">
                            CHECKED OUT
                        </div>

                    </div>


                    <!-- CANCELLED -->

                    <div style="
                        background:#a83232;
                        color:#ffffff;
                        border-radius:10px;
                        padding:15px 8px;
                        text-align:center;
                        box-shadow:0 4px 10px rgba(0,0,0,0.14);
                    ">

                        <div style="
                            font-size:28px;
                            font-weight:800;
                            line-height:32px;
                        ">
                            {{statuses.cancelled}}
                        </div>

                        <div style="
                            font-size:12px;
                            font-weight:800;
                            margin-top:5px;
                        ">
                            CANCELLED
                        </div>

                    </div>


                </div>

            </div>
        `;
    }
});