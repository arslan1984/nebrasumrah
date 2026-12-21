define('custom:views/dashlets/payment-overview', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'HotelKurkiPaymentOverview';

        templateContent = `

            <div style="
                width:100%;
                min-height:230px;
                box-sizing:border-box;
                background:linear-gradient(135deg,#ffffff 0%,#f5faff 100%);
                border-radius:18px;
                padding:18px 20px 15px 20px;
                box-shadow:0 6px 22px rgba(0,50,90,.10);
                border:1px solid #dceaf4;
                font-family:inherit;
            ">

                <!-- HEADER -->

                <div style="
                    display:flex;
                    align-items:center;
                    justify-content:space-between;
                    margin-bottom:15px;
                    gap:15px;
                ">

                    <div>

                        <div style="
                            font-size:9px;
                            font-weight:800;
                            letter-spacing:1.4px;
                            color:#1682bb;
                            text-transform:uppercase;
                            margin-bottom:4px;
                        ">
                            HOTEL FINANCE
                        </div>

                        <div style="
                            font-size:20px;
                            font-weight:800;
                            color:#123b5d;
                            line-height:1.2;
                        ">
                            Payment Overview
                        </div>

                    </div>


                    <!-- CURRENCY -->

                    <div style="
                        display:flex;
                        align-items:center;
                        gap:8px;
                        flex-shrink:0;
                    ">

                        <select
                            class="hotel-kurki-payment-currency"
                            style="
                                height:34px;
                                min-width:82px;
                                padding:0 8px;
                                border-radius:9px;
                                border:1px solid #c9dce9;
                                background:#ffffff;
                                color:#123b5d;
                                font-size:11px;
                                font-weight:700;
                                outline:none;
                                cursor:pointer;
                            "
                        >

                            <option value="PKR">
                                🇵🇰 PKR
                            </option>

                            <option value="SAR">
                                🇸🇦 SAR
                            </option>

                        </select>


                        <!-- MONEY ICON -->

                        <div style="
                            width:38px;
                            height:38px;
                            border-radius:11px;
                            background:
                                linear-gradient(
                                    135deg,
                                    #08794f,
                                    #20a77a
                                );
                            display:flex;
                            align-items:center;
                            justify-content:center;
                            color:#ffffff;
                            font-size:13px;
                            font-weight:900;
                            box-shadow:
                                0 4px 10px
                                rgba(20,120,80,.20);
                        ">
                            PKR
                        </div>

                    </div>

                </div>


                <!-- PAYMENT BOXES -->

                <div style="
                    display:grid;
                    grid-template-columns:
                        repeat(4,minmax(0,1fr));
                    gap:10px;
                    width:100%;
                    align-items:stretch;
                ">


                    <!-- COLLECTED TODAY -->

                    <div style="
                        min-width:0;
                        min-height:105px;
                        box-sizing:border-box;
                        padding:13px 11px;
                        background:
                            linear-gradient(
                                135deg,
                                #eefaf7,
                                #ffffff
                            );
                        border:1px solid #d5eee6;
                        border-radius:13px;
                        box-shadow:
                            0 4px 12px
                            rgba(20,110,90,.06);
                        display:flex;
                        flex-direction:column;
                        justify-content:center;
                    ">

                        <div style="
                            display:flex;
                            align-items:flex-start;
                            gap:6px;
                            margin-bottom:8px;
                            min-height:20px;
                        ">

                            <span style="
                                width:7px;
                                height:7px;
                                border-radius:50%;
                                background:#20a77a;
                                display:inline-block;
                                flex-shrink:0;
                                margin-top:3px;
                            "></span>

                            <span style="
                                font-size:9px;
                                font-weight:800;
                                letter-spacing:.4px;
                                color:#718596;
                                white-space:normal;
                                overflow:visible;
                                text-overflow:clip;
                                line-height:1.1;
                            ">
                                COLLECTED TODAY
                            </span>

                        </div>


                        <div
                            class="hotel-kurki-payment-today"
                            style="
                                font-size:15px;
                                line-height:1.2;
                                font-weight:900;
                                color:#146b57;
                                white-space:nowrap;
                                overflow:visible;
                                letter-spacing:-.3px;
                            "
                        >
                            PKR 0
                        </div>


                        <div style="
                            margin-top:5px;
                            font-size:9px;
                            color:#91a1ae;
                            white-space:nowrap;
                        ">
                            Today's payments
                        </div>

                    </div>


                    <!-- MONTH -->

                    <div style="
                        min-width:0;
                        min-height:105px;
                        box-sizing:border-box;
                        padding:13px 11px;
                        background:
                            linear-gradient(
                                135deg,
                                #eef8ff,
                                #ffffff
                            );
                        border:1px solid #d5e8f5;
                        border-radius:13px;
                        box-shadow:
                            0 4px 12px
                            rgba(20,90,130,.06);
                        display:flex;
                        flex-direction:column;
                        justify-content:center;
                    ">

                        <div style="
                            display:flex;
                            align-items:flex-start;
                            gap:6px;
                            margin-bottom:8px;
                            min-height:20px;
                        ">

                            <span style="
                                width:7px;
                                height:7px;
                                border-radius:50%;
                                background:#168dcc;
                                display:inline-block;
                                flex-shrink:0;
                                margin-top:3px;
                            "></span>

                            <span style="
                                font-size:9px;
                                font-weight:800;
                                letter-spacing:.4px;
                                color:#718596;
                                white-space:normal;
                                overflow:visible;
                                text-overflow:clip;
                                line-height:1.1;
                            ">
                                THIS MONTH
                            </span>

                        </div>


                        <div
                            class="hotel-kurki-payment-month"
                            style="
                                font-size:15px;
                                line-height:1.2;
                                font-weight:900;
                                color:#123b5d;
                                white-space:nowrap;
                                overflow:visible;
                                letter-spacing:-.3px;
                            "
                        >
                            PKR 0
                        </div>


                        <div style="
                            margin-top:5px;
                            font-size:9px;
                            color:#91a1ae;
                            white-space:nowrap;
                        ">
                            Monthly collection
                        </div>

                    </div>


                    <!-- TOTAL COLLECTED -->

                    <div style="
                        min-width:0;
                        min-height:105px;
                        box-sizing:border-box;
                        padding:13px 11px;
                        background:
                            linear-gradient(
                                135deg,
                                #084a78 0%,
                                #168dcc 100%
                            );
                        border:1px solid #075985;
                        border-radius:13px;
                        box-shadow:
                            0 5px 15px
                            rgba(5,80,125,.20);
                        display:flex;
                        flex-direction:column;
                        justify-content:center;
                        position:relative;
                        overflow:hidden;
                    ">

                        <div style="
                            position:absolute;
                            width:75px;
                            height:75px;
                            border-radius:50%;
                            background:
                                rgba(255,255,255,.07);
                            right:-25px;
                            top:-25px;
                        "></div>


                        <div style="
                            display:flex;
                            align-items:flex-start;
                            gap:6px;
                            margin-bottom:8px;
                            min-height:20px;
                            position:relative;
                        ">

                            <span style="
                                width:7px;
                                height:7px;
                                border-radius:50%;
                                background:#ffffff;
                                display:inline-block;
                                flex-shrink:0;
                                margin-top:3px;
                            "></span>

                            <span style="
                                font-size:9px;
                                font-weight:800;
                                letter-spacing:.4px;
                                color:
                                    rgba(255,255,255,.78);
                                white-space:normal;
                                overflow:visible;
                                text-overflow:clip;
                                line-height:1.1;
                            ">
                                TOTAL COLLECTED
                            </span>

                        </div>


                        <div
                            class="hotel-kurki-payment-total"
                            style="
                                font-size:15px;
                                line-height:1.2;
                                font-weight:900;
                                color:#ffffff;
                                white-space:nowrap;
                                overflow:visible;
                                letter-spacing:-.3px;
                                position:relative;
                            "
                        >
                            PKR 0
                        </div>


                        <div style="
                            margin-top:5px;
                            font-size:9px;
                            color:
                                rgba(255,255,255,.70);
                            white-space:nowrap;
                            position:relative;
                        ">
                            All payments
                        </div>

                    </div>


                    <!-- OUTSTANDING -->

                    <div style="
                        min-width:0;
                        min-height:105px;
                        box-sizing:border-box;
                        padding:13px 11px;
                        background:
                            linear-gradient(
                                135deg,
                                #fff4f1,
                                #ffffff
                            );
                        border:1px solid #f1d7d1;
                        border-radius:13px;
                        box-shadow:
                            0 4px 12px
                            rgba(160,70,50,.06);
                        display:flex;
                        flex-direction:column;
                        justify-content:center;
                    ">

                        <div style="
                            display:flex;
                            align-items:flex-start;
                            gap:6px;
                            margin-bottom:8px;
                            min-height:20px;
                        ">

                            <span style="
                                width:7px;
                                height:7px;
                                border-radius:50%;
                                background:#df624e;
                                display:inline-block;
                                flex-shrink:0;
                                margin-top:3px;
                            "></span>

                            <span style="
                                font-size:9px;
                                font-weight:800;
                                letter-spacing:.4px;
                                color:#718596;
                                white-space:normal;
                                overflow:visible;
                                text-overflow:clip;
                                line-height:1.1;
                            ">
                                OUTSTANDING
                            </span>

                        </div>


                        <div
                            class="hotel-kurki-payment-outstanding"
                            style="
                                font-size:15px;
                                line-height:1.2;
                                font-weight:900;
                                color:#b94b39;
                                white-space:nowrap;
                                overflow:visible;
                                letter-spacing:-.3px;
                            "
                        >
                            PKR 0
                        </div>


                        <div style="
                            margin-top:5px;
                            font-size:9px;
                            color:#91a1ae;
                            white-space:nowrap;
                        ">
                            Balance due
                        </div>

                    </div>

                </div>


                <!-- FOOTER -->

                <div style="
                    margin-top:12px;
                    padding-top:8px;
                    border-top:1px solid #e4edf3;
                    display:flex;
                    justify-content:space-between;
                    align-items:center;
                ">

                    <div style="
                        display:flex;
                        align-items:center;
                        gap:6px;
                        color:#718596;
                        font-size:9px;
                        font-weight:600;
                    ">

                        <span style="
                            width:7px;
                            height:7px;
                            border-radius:50%;
                            background:#20a77a;
                            display:inline-block;
                        "></span>

                        Actual Payments

                    </div>


                    <div
                        class="hotel-kurki-payment-rate"
                        style="
                            color:#91a1ae;
                            font-size:8px;
                        "
                    >
                        1 SAR = PKR 73.79
                    </div>


                    <div style="
                        color:#718596;
                        font-size:8px;
                        font-weight:600;
                    ">
                        Hotel Kurki
                    </div>

                </div>

            </div>

        `;


        setup() {

            super.setup();


            this.payments = {

                today: 0,

                month: 0,

                total: 0,

                outstanding: 0

            };


            /*
             * Booking amounts are stored in PKR.
             */

            this.sarRate = 73.79;


            this.selectedCurrency = 'PKR';

        }


        afterRender() {

            super.afterRender();


            /*
             * REMOVE ESPoCRM HEADER
             */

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
             * REMOVE THREE DOTS
             */

            this.$el
                .closest('.dashlet')
                .find('.panel-heading .dropdown')
                .css({
                    'display': 'none'
                });


            this.$el
                .closest('.dashlet')
                .find('.panel-heading .btn-group')
                .css({
                    'display': 'none'
                });


            this.$el
                .closest('.dashlet')
                .find('.panel-heading button')
                .css({
                    'display': 'none'
                });


            /*
             * REMOVE SCROLLING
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


            /*
             * CURRENCY SWITCH
             */

            this.$el
                .find('.hotel-kurki-payment-currency')
                .val(this.selectedCurrency);


            this.$el
                .find('.hotel-kurki-payment-currency')
                .off('change.hotelKurki')
                .on(
                    'change.hotelKurki',
                    (event) => {

                        this.selectedCurrency =
                            event.currentTarget.value;

                        this.renderPayments();

                    }
                );


            /*
             * LOAD PAYMENTS
             */

            this.loadPayments();

        }


        async loadPayments() {

            try {

                const response =
                    await Espo.Ajax.getRequest(
                        'CBooking',
                        {
                            maxSize: 200,

                            select:
                                'id,bookingStatus,totalAmount,amountPaid,checkIn,checkOut'
                        }
                    );


                const bookings =
                    response.list || [];


                let today = 0;

                let month = 0;

                let total = 0;

                let outstanding = 0;


                const now =
                    new Date();


                const todayStart =
                    new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate()
                    );


                const monthStart =
                    new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        1
                    );


                bookings.forEach(
                    booking => {


                        /*
                         * Ignore cancelled
                         * and no-show bookings.
                         */

                        if (
                            booking.bookingStatus ===
                                'Cancelled' ||
                            booking.bookingStatus ===
                                'No Show'
                        ) {

                            return;

                        }


                        const totalAmount =
                            parseFloat(
                                booking.totalAmount
                            ) || 0;


                        const amountPaid =
                            parseFloat(
                                booking.amountPaid
                            ) || 0;


                        /*
                         * TOTAL MONEY RECEIVED
                         */

                        total += amountPaid;


                        /*
                         * OUTSTANDING BALANCE
                         */

                        outstanding +=
                            Math.max(
                                0,
                                totalAmount -
                                amountPaid
                            );


                        /*
                         * CHECK-IN DATE
                         */

                        if (
                            !booking.checkIn
                        ) {

                            return;

                        }


                        const checkIn =
                            new Date(
                                booking.checkIn
                            );


                        if (
                            isNaN(
                                checkIn.getTime()
                            )
                        ) {

                            return;

                        }


                        /*
                         * TODAY'S COLLECTION
                         */

                        if (
                            checkIn >=
                            todayStart
                        ) {

                            today +=
                                amountPaid;

                        }


                        /*
                         * THIS MONTH'S COLLECTION
                         */

                        if (
                            checkIn >=
                            monthStart
                        ) {

                            month +=
                                amountPaid;

                        }

                    }
                );


                this.payments = {

                    today: today,

                    month: month,

                    total: total,

                    outstanding:
                        outstanding

                };


                this.renderPayments();


                console.log(
                    'Hotel Kurki Payments:',
                    this.payments
                );

            }
            catch (error) {

                console.error(
                    'Hotel Kurki Payment Error:',
                    error
                );

            }

        }


        renderPayments() {

            let multiplier = 1;


            /*
             * Convert PKR → SAR
             */

            if (
                this.selectedCurrency ===
                'SAR'
            ) {

                multiplier =
                    1 / this.sarRate;

            }


            this.$el
                .find(
                    '.hotel-kurki-payment-today'
                )
                .text(
                    this.formatMoney(
                        this.payments.today *
                        multiplier
                    )
                );


            this.$el
                .find(
                    '.hotel-kurki-payment-month'
                )
                .text(
                    this.formatMoney(
                        this.payments.month *
                        multiplier
                    )
                );


            this.$el
                .find(
                    '.hotel-kurki-payment-total'
                )
                .text(
                    this.formatMoney(
                        this.payments.total *
                        multiplier
                    )
                );


            this.$el
                .find(
                    '.hotel-kurki-payment-outstanding'
                )
                .text(
                    this.formatMoney(
                        this.payments.outstanding *
                        multiplier
                    )
                );


            /*
             * UPDATE MONEY ICON
             */

            this.$el
                .find('.hotel-kurki-payment-currency')
                .closest('div')
                .find('div')
                .last()
                .text(
                    this.selectedCurrency === 'SAR'
                        ? 'SAR'
                        : 'PKR'
                );

        }


        formatMoney(amount) {

            if (
                this.selectedCurrency ===
                'SAR'
            ) {

                return 'SAR ' +
                    Number(
                        amount || 0
                    ).toLocaleString(
                        'en-SA',
                        {
                            minimumFractionDigits:0,
                            maximumFractionDigits:0
                        }
                    );

            }


            return 'PKR ' +
                Number(
                    amount || 0
                ).toLocaleString(
                    'en-PK',
                    {
                        minimumFractionDigits:0,
                        maximumFractionDigits:0
                    }
                );

        }

    };

});
