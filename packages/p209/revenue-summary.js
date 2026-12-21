define('custom:views/dashlets/revenue-summary', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'HotelKurkiRevenue';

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
                            HOTEL PERFORMANCE
                        </div>

                        <div style="
                            font-size:20px;
                            font-weight:800;
                            color:#123b5d;
                            line-height:1.2;
                        ">
                            Revenue Overview
                        </div>

                    </div>


                    <!-- CURRENCY SELECTOR -->

                    <div style="
                        display:flex;
                        align-items:center;
                        gap:8px;
                        flex-shrink:0;
                    ">

                        <select
                            class="hotel-kurki-currency"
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
                                    #0b5d91,
                                    #168dcc
                                );
                            display:flex;
                            align-items:center;
                            justify-content:center;
                            color:#ffffff;
                            font-size:13px;
                            font-weight:900;
                            box-shadow:
                                0 4px 10px
                                rgba(11,93,145,.20);
                        ">
                            PKR
                        </div>

                    </div>

                </div>


                <!-- REVENUE BOXES -->

                <div style="
                    display:grid;
                    grid-template-columns:
                        repeat(4,minmax(0,1fr));
                    gap:10px;
                    width:100%;
                    align-items:stretch;
                ">


                    <!-- TODAY -->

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
                                TODAY
                            </span>

                        </div>


                        <div
                            class="hotel-kurki-revenue-today"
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
                            Daily revenue
                        </div>

                    </div>


                    <!-- THIS WEEK -->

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
                                THIS WEEK
                            </span>

                        </div>


                        <div
                            class="hotel-kurki-revenue-week"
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
                            Weekly revenue
                        </div>

                    </div>


                    <!-- THIS MONTH -->

                    <div style="
                        min-width:0;
                        min-height:105px;
                        box-sizing:border-box;
                        padding:13px 11px;
                        background:
                            linear-gradient(
                                135deg,
                                #fff8ed,
                                #ffffff
                            );
                        border:1px solid #f1e0c4;
                        border-radius:13px;
                        box-shadow:
                            0 4px 12px
                            rgba(150,100,30,.06);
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
                                background:#e39a24;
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
                            class="hotel-kurki-revenue-month"
                            style="
                                font-size:15px;
                                line-height:1.2;
                                font-weight:900;
                                color:#9a6411;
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
                            Monthly revenue
                        </div>

                    </div>


                    <!-- TOTAL REVENUE -->

                    <div style="
                        min-width:0;
                        min-height:105px;
                        box-sizing:border-box;
                        padding:13px 11px;
                        background:
                            linear-gradient(
                                135deg,
                                #063e68 0%,
                                #0879b5 55%,
                                #16a1d1 100%
                            );
                        border:1px solid #075985;
                        border-radius:13px;
                        box-shadow:
                            0 5px 15px
                            rgba(5,80,125,.22);
                        position:relative;
                        overflow:hidden;
                        display:flex;
                        flex-direction:column;
                        justify-content:center;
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
                                box-shadow:
                                    0 0 6px
                                    rgba(255,255,255,.8);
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
                                TOTAL REVENUE
                            </span>

                        </div>


                        <div
                            class="hotel-kurki-revenue-total"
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
                            All bookings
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
                            background:#1682bb;
                            display:inline-block;
                        "></span>

                        Booking Revenue

                    </div>


                    <div
                        class="hotel-kurki-currency-rate"
                        style="
                            color:#91a1ae;
                            font-size:8px;
                        "
                    >
                        1 SAR = PKR 74.00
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


            this.revenue = {
                today: 0,
                week: 0,
                month: 0,
                total: 0
            };


            this.baseCurrency = 'PKR';


            this.sarRate = 74.00;


            this.selectedCurrency = 'PKR';

        }


        afterRender() {

            super.afterRender();


            /*
             * REMOVE ESPoCRM OUTER HEADER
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
             * REMOVE THREE DOT MENU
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
             * CURRENCY DROPDOWN
             */

            this.$el
                .find('.hotel-kurki-currency')
                .val(this.selectedCurrency);


            this.$el
                .find('.hotel-kurki-currency')
                .off('change.hotelKurki')
                .on(
                    'change.hotelKurki',
                    (event) => {

                        this.selectedCurrency =
                            event.currentTarget.value;

                        this.renderRevenue();

                    }
                );


            this.loadRevenue();

        }


        async loadRevenue() {

            try {

                const response =
                    await Espo.Ajax.getRequest(
                        'CBooking',
                        {
                            maxSize: 200,
                            select:
                                'id,bookingStatus,totalAmount,checkIn,checkOut'
                        }
                    );


                const bookings =
                    response.list || [];


                let today = 0;
                let week = 0;
                let month = 0;
                let total = 0;


                const now = new Date();


                const todayStart =
                    new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        now.getDate()
                    );


                const weekStart =
                    new Date(todayStart);


                const day =
                    weekStart.getDay();


                weekStart.setDate(
                    weekStart.getDate() - day
                );


                const monthStart =
                    new Date(
                        now.getFullYear(),
                        now.getMonth(),
                        1
                    );


                bookings.forEach(
                    booking => {

                        if (
                            booking.bookingStatus ===
                                'Cancelled' ||
                            booking.bookingStatus ===
                                'No Show'
                        ) {
                            return;
                        }


                        const amount =
                            parseFloat(
                                booking.totalAmount
                            ) || 0;


                        if (amount <= 0) {
                            return;
                        }


                        total += amount;


                        if (!booking.checkIn) {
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


                        if (
                            checkIn >= todayStart
                        ) {
                            today += amount;
                        }


                        if (
                            checkIn >= weekStart
                        ) {
                            week += amount;
                        }


                        if (
                            checkIn >= monthStart
                        ) {
                            month += amount;
                        }

                    }
                );


                this.revenue = {

                    today: today,
                    week: week,
                    month: month,
                    total: total

                };


                this.renderRevenue();


                console.log(
                    'Hotel Kurki Revenue:',
                    this.revenue
                );

            }
            catch (error) {

                console.error(
                    'Hotel Kurki Revenue Error:',
                    error
                );

            }

        }


        renderRevenue() {

            let multiplier = 1;


            if (
                this.selectedCurrency === 'SAR'
            ) {

                multiplier =
                    1 / this.sarRate;

            }


            this.$el
                .find(
                    '.hotel-kurki-revenue-today'
                )
                .text(
                    this.formatMoney(
                        this.revenue.today *
                        multiplier
                    )
                );


            this.$el
                .find(
                    '.hotel-kurki-revenue-week'
                )
                .text(
                    this.formatMoney(
                        this.revenue.week *
                        multiplier
                    )
                );


            this.$el
                .find(
                    '.hotel-kurki-revenue-month'
                )
                .text(
                    this.formatMoney(
                        this.revenue.month *
                        multiplier
                    )
                );


            this.$el
                .find(
                    '.hotel-kurki-revenue-total'
                )
                .text(
                    this.formatMoney(
                        this.revenue.total *
                        multiplier
                    )
                );


            /*
             * UPDATE MONEY ICON
             */

            this.$el
                .find('.hotel-kurki-currency')
                .closest('div')
                .find('div')
                .last()
                .text(
                    this.selectedCurrency === 'SAR'
                        ? 'SAR'
                        : 'PKR'
                );


            /*
             * UPDATE CURRENCY RATE
             */

            this.$el
                .find(
                    '.hotel-kurki-currency-rate'
                )
                .text(
                    '1 SAR = PKR ' +
                    this.sarRate.toFixed(2)
                );

        }


        formatMoney(amount) {

            if (
                this.selectedCurrency === 'SAR'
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