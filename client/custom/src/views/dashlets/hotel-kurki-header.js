define('custom:views/dashlets/hotel-kurki-header', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'HotelKurkiHeader';

        templateContent = `

            <div class="hotel-kurki-header"
                style="
                    width:100%;
                    min-height:250px;
                    box-sizing:border-box;
                    position:relative;
                    overflow:hidden;
                    border-radius:18px;

                    background:
                        linear-gradient(
                            105deg,
                            rgba(4,32,61,0.97) 0%,
                            rgba(8,61,103,0.94) 45%,
                            rgba(16,91,140,0.82) 100%
                        );

                    box-shadow:
                        0 8px 25px rgba(0,0,0,0.14);
                "
            >

                <!-- Decorative glow -->

                <div style="
                    position:absolute;
                    width:330px;
                    height:330px;
                    right:-110px;
                    top:-190px;
                    border-radius:50%;
                    background:rgba(255,255,255,0.07);
                "></div>

                <div style="
                    position:absolute;
                    width:240px;
                    height:240px;
                    left:-130px;
                    bottom:-170px;
                    border-radius:50%;
                    background:rgba(255,255,255,0.05);
                "></div>


                <!-- MAIN HEADER -->

                <div style="
                    position:relative;
                    z-index:5;

                    width:100%;
                    box-sizing:border-box;

                    display:flex;
                    align-items:center;
                    justify-content:space-between;

                    gap:30px;
                    padding:25px 32px 20px 32px;
                ">


                    <!-- LEFT SIDE -->

                    <div style="
                        display:flex;
                        align-items:center;
                        gap:18px;
                        min-width:0;
                    ">

                        <!-- Hotel Icon -->

                        <div style="
                            width:70px;
                            height:70px;
                            min-width:70px;

                            display:flex;
                            align-items:center;
                            justify-content:center;

                            border-radius:18px;

                            background:rgba(255,255,255,0.15);

                            border:1px solid
                                rgba(255,255,255,0.28);

                            box-shadow:
                                0 7px 18px rgba(0,0,0,0.16);

                            font-size:34px;
                        ">
                            🏨
                        </div>


                        <!-- Hotel Text -->

                        <div style="
                            color:#ffffff;
                            min-width:0;
                        ">

                            <div style="
                                font-size:12px;
                                font-weight:600;
                                letter-spacing:2px;
                                text-transform:uppercase;
                                opacity:0.78;
                                margin-bottom:6px;
                            ">
                                HOTEL MANAGEMENT
                            </div>


                            <div style="
                                font-size:34px;
                                line-height:1.05;
                                font-weight:800;
                                letter-spacing:0.2px;

                                text-shadow:
                                    0 2px 6px rgba(0,0,0,0.20);
                            ">
                                Hotel Kurki
                            </div>


                            <div style="
                                margin-top:9px;

                                font-size:14px;
                                font-weight:400;

                                opacity:0.88;
                            ">
                                Welcome back. Here's today's hotel overview.
                            </div>

                        </div>

                    </div>


                    <!-- TOP ACTIONS -->

                    <div style="
                        display:flex;
                        align-items:center;
                        gap:10px;
                        flex-wrap:wrap;
                        justify-content:flex-end;
                    ">


                     <!-- NEW BOOKING -->

<a
    href="#CBooking/create"
    class="hotel-kurki-front-desk-action"
    style="
        position:relative;
        z-index:20;

        width:66px;
        height:66px;

        display:flex;
        align-items:center;
        justify-content:center;

        text-decoration:none;

        transform:rotate(45deg);

        border-radius:13px;

        background:
            rgba(255,255,255,0.96);

        border:
            1px solid
            rgba(255,255,255,0.75);

        box-shadow:
            0 7px 18px
            rgba(0,0,0,0.20);

        cursor:pointer;
    "
>
    <div style="
        transform:rotate(-45deg);
        text-align:center;
        color:#0b4b7d;
        line-height:1.05;
    ">
        <div style="
            font-size:22px;
            margin-bottom:3px;
        ">
            ＋
        </div>

        <div style="
            font-size:9px;
            font-weight:800;
            white-space:nowrap;
        ">
            BOOKING
        </div>
    </div>

    <span
    class="hotel-kurki-new-booking-count"
    style="
        position:absolute;

        top:-28px;
        right:18px;

        min-width:28px;
        height:28px;

        padding:0 6px;

        box-sizing:border-box;

        display:flex;
        align-items:center;
        justify-content:center;

        transform:rotate(-45deg);

        border-radius:50%;

        background:#e09a00;

        color:#ffffff;

        border:3px solid #ffffff;

        font-size:12px;
        font-weight:900;

        line-height:1;

        z-index:9999;

        box-shadow:
            0 3px 8px rgba(0,0,0,0.30);
    "
>
    0
</span>

</a>


                        

                        <!-- CHECK IN -->

                            <a
                                                                                        href="#CBooking/list/primaryFilter=arrivalsToday"
                                                                                      class="hotel-kurki-front-desk-action"
                                                                                       style="
                                                                                         position:relative;
                                                                                         z-index:50;
    
                                                                                          width:66px;
                                                                                           height:66px;

                                    display:flex;
                                    align-items:center;
                                    justify-content:center;

                                    text-decoration:none;

                                    transform:rotate(45deg);

                                    border-radius:13px;

                                    background:
                                        rgba(255,255,255,0.96);

                                    border:
                                        1px solid
                                        rgba(255,255,255,0.75);

                                    box-shadow:
                                        0 7px 18px
                                        rgba(0,0,0,0.20);

                                    cursor:pointer;
                                "
                            >
                                <div style="
                                    transform:rotate(-45deg);
                                    text-align:center;
                                    color:#187346;
                                    line-height:1.05;
                                ">
                                    <div style="
                                        font-size:21px;
                                        margin-bottom:3px;
                                    ">
                                        ⇥
                                    </div>

                                    <div style="
                                        font-size:9px;
                                        font-weight:800;
                                        white-space:nowrap;
                                    ">
                                        CHECK IN
                                    </div>
                                </div>
<span
    class="hotel-kurki-check-in-count"
    style="
        position:absolute;

        top:-28px;
        left:18px;

        width:28px;
        height:28px;

        display:flex;
        align-items:center;
        justify-content:center;

        box-sizing:border-box;

        transform:rotate(-45deg);

        border-radius:50%;

        background:#187346;

        color:#ffffff;

        border:3px solid #ffffff;

        font-size:12px;
        font-weight:900;
        line-height:1;

        z-index:100;

        box-shadow:
            0 3px 8px rgba(0,0,0,0.30);
    "
>
    0
</span>
                            </a>

                        <!-- CHECK OUT -->

                            <a
    href="#CBooking/list/primaryFilter=departuresToday"
    class="hotel-kurki-front-desk-action"
    style="
        position:relative;
        z-index:50;

        width:66px;
        height:66px;
                                    display:flex;
                                    align-items:center;
                                    justify-content:center;

                                    text-decoration:none;

                                    transform:rotate(45deg);

                                    border-radius:13px;

                                    background:
                                        rgba(255,255,255,0.96);

                                    border:
                                        1px solid
                                        rgba(255,255,255,0.75);

                                    box-shadow:
                                        0 7px 18px
                                        rgba(0,0,0,0.20);

                                    cursor:pointer;
                                "
                            >
                                <div style="
                                    transform:rotate(-45deg);
                                    text-align:center;
                                    color:#a83232;
                                    line-height:1.05;
                                ">
                                    <div style="
                                        font-size:21px;
                                        margin-bottom:3px;
                                    ">
                                        ⇥
                                    </div>

                                    <div style="
                                        font-size:9px;
                                        font-weight:800;
                                        white-space:nowrap;
                                    ">
                                        CHECK OUT
                                    </div>
                                </div>
<span
    class="hotel-kurki-check-out-count"
    style="
        position:absolute;

        top:-28px;
        right:18px;

        min-width:28px;
        height:28px;

        padding:0 6px;

        box-sizing:border-box;

        display:flex;
        align-items:center;
        justify-content:center;

        transform:rotate(-45deg);

        border-radius:50%;

        background:#a83232;

        color:#ffffff;

        border:3px solid #ffffff;

        font-size:12px;
        font-weight:900;

        line-height:1;

        z-index:9999;

        box-shadow:
            0 3px 8px rgba(0,0,0,0.30);
    "
>
    0
</span>
                            </a>


                            <!-- ROOMS -->

                            <a
                                href="#CRoom/list/primaryFilter=available"
                                class="hotel-kurki-front-desk-action"
                                style="
                                    width:66px;
                                    height:66px;

                                    display:flex;
                                    align-items:center;
                                    justify-content:center;

                                    text-decoration:none;

                                    transform:rotate(45deg);

                                    border-radius:13px;

                                    background:
                                        rgba(255,255,255,0.96);

                                    border:
                                        1px solid
                                        rgba(255,255,255,0.75);

                                    box-shadow:
                                        0 7px 18px
                                        rgba(0,0,0,0.20);

                                    cursor:pointer;
                                "
                            >
                                <div style="
                                    transform:rotate(-45deg);
                                    text-align:center;
                                    color:#58348a;
                                    line-height:1.05;
                                ">
                                    <div style="
                                        font-size:21px;
                                        margin-bottom:3px;
                                    ">
                                        🏨
                                    </div>


                                    <div style="
                                        font-size:9px;
                                        font-weight:800;
                                        white-space:nowrap;
                                    ">
                                        ROOMS
                                    </div>
                                </div>
<span
    class="hotel-kurki-rooms-count"
    style="
        position:absolute;

        top:-28px;
        right:18px;

        min-width:28px;
        height:28px;

        padding:0 6px;

        box-sizing:border-box;

        display:flex;
        align-items:center;
        justify-content:center;

        transform:rotate(-45deg);

        border-radius:50%;

        background:#58348a;

        color:#ffffff;

        border:3px solid #ffffff;

        font-size:12px;
        font-weight:900;

        line-height:1;

        z-index:9999;

        box-shadow:
            0 3px 8px rgba(0,0,0,0.30);
    "
>
    0
</span>
                            </a>


                        </div>

                    </div>

                </div>



               

                            


                            


                            

                <!-- Bottom Accent -->

                <div style="
                    position:absolute;
                    left:0;
                    right:0;
                    bottom:0;

                    height:3px;

                    background:
                        linear-gradient(
                            90deg,
                            rgba(255,255,255,0.15),
                            #ffffff,
                            rgba(255,255,255,0.15)
                        );

                    opacity:0.65;
                "></div>

            </div>

        `;


        afterRender() {

            super.afterRender();


            /* Hide default EspoCRM dashlet title */

            this.$el
                .closest('.dashlet')
                .find('.panel-heading')
                .hide();


            /* Remove scrolling */

            this.$el.css({
                overflow: 'visible',
                height: 'auto',
                maxHeight: 'none',
                minHeight: '0'
            });


            this.$el.closest('.panel-body').css({
                overflow: 'visible',
                height: 'auto',
                maxHeight: 'none',
                padding: '0'
            });


            this.$el.closest('.dashlet-content').css({
                overflow: 'visible',
                height: 'auto',
                maxHeight: 'none'
            });


            /* (the old code that hid EspoCRM's three-dot menu was removed, so the card can be removed from the dashboard) */


            /* TOP NEW BOOKING */

            this.$el.on(
                'click',
                '.hotel-kurki-new-booking',
                () => {

                    this.getRouter()
                        .navigate(
                            '#CBooking/create',
                            true
                        );

                }
            );


            /* TOP CHECK IN */

            this.$el.on(
                'click',
                '.hotel-kurki-check-in',
                () => {

                    this.getRouter()
                        .navigate(
                            '#CBooking/list/primaryFilter=arrivalsToday',
                            true
                        );

                }
            );


            /* TOP CHECK OUT */

            this.$el.on(
                'click',
                '.hotel-kurki-check-out',
                () => {

                    this.getRouter()
                        .navigate(
                            '#CBooking/list/primaryFilter=departuresToday',
                            true
                        );

                }
            );


            /* FRONT DESK */

            this.$el.on(
                'click',
                '.hotel-kurki-front-desk-action',
                function () {

                    const href =
                        this.getAttribute('href');

                    if (href) {

                        window.location.hash =
                            href.substring(1);

                    }

                }
            );


            /* LOAD COUNTS */

            this.loadHotelKurkiCounts();

        }


        loadHotelKurkiCounts() {

            const today =
                this.getToday();


            /* PENDING BOOKINGS */

            Espo.Ajax.getRequest(
                'CBooking',
                {
                    maxSize: 1,

                    where: [
                        {
                            type: 'equals',
                            attribute: 'bookingStatus',
                            value: 'Pending'
                        }
                    ]
                }
            )
            .then(response => {

                const count =
                    response.total || 0;

                this.$el
                    .find(
                        '.hotel-kurki-new-booking-count'
                    )
                    .text(count);

            })
            .catch(() => {

                this.$el
                    .find(
                        '.hotel-kurki-new-booking-count'
                    )
                    .text('0');

            });


            /* TODAY CHECK INS */

            Espo.Ajax.getRequest(
                'CBooking',
                {
                    maxSize: 1,

                    where: [
                        {
                            type: 'equals',
                            attribute: 'checkIn',
                            value: today
                        }
                    ]
                }
            )
            .then(response => {

                const count =
                    response.total || 0;

                this.$el
                    .find(
                        '.hotel-kurki-check-in-count'
                    )
                    .text(count);

            })
            .catch(() => {

                this.$el
                    .find(
                        '.hotel-kurki-check-in-count'
                    )
                    .text('0');

            });


            /* TODAY CHECK OUTS */

            Espo.Ajax.getRequest(
                'CBooking',
                {
                    maxSize: 1,

                    where: [
                        {
                            type: 'equals',
                            attribute: 'checkOut',
                            value: today
                        }
                    ]
                }
            )
            .then(response => {

                const count =
                    response.total || 0;

                this.$el
                    .find(
                        '.hotel-kurki-check-out-count'
                    )
                    .text(count);

            })
            .catch(() => {

                this.$el
                    .find(
                        '.hotel-kurki-check-out-count'
                    )
                    .text('0');

            });
/* AVAILABLE ROOMS */

Espo.Ajax.getRequest('HotelKurki/RoomStats')
.then(response => {

    const count =
        response.available || 0;

    this.$el
        .find(
            '.hotel-kurki-rooms-count'
        )
        .text(count);

})
        }


        getToday() {

            const date =
                new Date();

            const year =
                date.getFullYear();

            const month =
                String(
                    date.getMonth() + 1
                ).padStart(2, '0');

            const day =
                String(
                    date.getDate()
                ).padStart(2, '0');

            return (
                year +
                '-' +
                month +
                '-' +
                day
            );

        }

    };

});