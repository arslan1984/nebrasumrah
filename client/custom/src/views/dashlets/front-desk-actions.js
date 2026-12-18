define(
    'custom:views/dashlets/front-desk-actions',
    ['views/dashlets/abstract/base'],
    function (BaseView) {

        return class extends BaseView {

            name = 'FrontDeskActions';

            templateContent = `

                <div class="hotel-kurki-front-actions">


                    <!-- NEW BOOKING -->

                    <a
                        href="#CBooking/create"
                        class="hotel-kurki-diamond booking"
                    >

                        <div class="hotel-kurki-diamond-inner">

                            <div class="hotel-kurki-diamond-icon">
                                ＋
                            </div>

                            <div class="hotel-kurki-diamond-title">
                                New Booking
                            </div>

                            <div class="hotel-kurki-diamond-subtitle">
                                Reservation
                            </div>

                        </div>

                    </a>


                    <!-- CHECK IN -->

                    <a
                        href="#CBooking"
                        class="hotel-kurki-diamond checkin"
                    >

                        <div class="hotel-kurki-diamond-inner">

                            <div class="hotel-kurki-diamond-icon">
                                ✓
                            </div>

                            <div class="hotel-kurki-diamond-title">
                                Check In
                            </div>

                            <div class="hotel-kurki-diamond-subtitle">
                                Arrivals
                            </div>

                        </div>

                    </a>


                    <!-- CHECK OUT -->

                    <a
                        href="#CBooking"
                        class="hotel-kurki-diamond checkout"
                    >

                        <div class="hotel-kurki-diamond-inner">

                            <div class="hotel-kurki-diamond-icon">
                                ⇥
                            </div>

                            <div class="hotel-kurki-diamond-title">
                                Check Out
                            </div>

                            <div class="hotel-kurki-diamond-subtitle">
                                Departures
                            </div>

                        </div>

                    </a>


                    <!-- ROOMS -->

                    <a
                        href="#CRoom"
                        class="hotel-kurki-diamond rooms"
                    >

                        <div class="hotel-kurki-diamond-inner">

                            <div class="hotel-kurki-diamond-icon">
                                🏨
                            </div>

                            <div class="hotel-kurki-diamond-title">
                                Rooms
                            </div>

                            <div class="hotel-kurki-diamond-subtitle">
                                Availability
                            </div>

                        </div>

                    </a>


                </div>


                <style>

                    /* REMOVE ALL OUTER DASHLET SPACE */

                    .hotel-kurki-front-actions {
                        width:100%;
                        box-sizing:border-box;

                        display:grid;
                        grid-template-columns:repeat(4,1fr);

                        align-items:center;
                        justify-items:center;

                        gap:18px;

                        padding:18px 12px;

                        background:transparent;
                        border:none;
                        box-shadow:none;
                    }


                    /* DIAMOND BUTTON */

                    .hotel-kurki-diamond {

                        width:120px;
                        height:120px;

                        display:flex;
                        align-items:center;
                        justify-content:center;

                        box-sizing:border-box;

                        text-decoration:none !important;

                        transform:rotate(45deg);

                        border-radius:20px;

                        border:1px solid;

                        transition:
                            transform .18s ease,
                            box-shadow .18s ease;

                    }


                    /* HOVER */

                    .hotel-kurki-diamond:hover {

                        transform:rotate(45deg) scale(1.07);

                        box-shadow:
                            0 10px 25px rgba(0,50,90,.20);

                        text-decoration:none !important;

                    }


                    /* NEW BOOKING */

                    .hotel-kurki-diamond.booking {

                        background:
                            linear-gradient(
                                135deg,
                                #eef8ff,
                                #dceffc
                            );

                        border-color:#c8e3f3;

                    }


                    /* CHECK IN */

                    .hotel-kurki-diamond.checkin {

                        background:
                            linear-gradient(
                                135deg,
                                #effaf3,
                                #dcefe4
                            );

                        border-color:#cbe5d5;

                    }


                    /* CHECK OUT */

                    .hotel-kurki-diamond.checkout {

                        background:
                            linear-gradient(
                                135deg,
                                #f4effb,
                                #e7def3
                            );

                        border-color:#d9cde8;

                    }


                    /* ROOMS */

                    .hotel-kurki-diamond.rooms {

                        background:
                            linear-gradient(
                                135deg,
                                #fff9ed,
                                #f8e9c8
                            );

                        border-color:#ecd9ac;

                    }


                    /* KEEP CONTENT STRAIGHT */

                    .hotel-kurki-diamond-inner {

                        width:100%;
                        height:100%;

                        display:flex;

                        flex-direction:column;

                        align-items:center;

                        justify-content:center;

                        text-align:center;

                        transform:rotate(-45deg);

                    }


                    /* ROUND ICON */

                    .hotel-kurki-diamond-icon {

                        width:38px;
                        height:38px;

                        border-radius:50%;

                        display:flex;

                        align-items:center;
                        justify-content:center;

                        font-size:20px;

                        font-weight:800;

                        margin-bottom:5px;

                        background:rgba(255,255,255,.80);

                        box-shadow:
                            0 3px 8px rgba(0,0,0,.08);

                    }


                    /* ICON COLORS */

                    .booking .hotel-kurki-diamond-icon {
                        color:#1769aa;
                    }

                    .checkin .hotel-kurki-diamond-icon {
                        color:#187346;
                    }

                    .checkout .hotel-kurki-diamond-icon {
                        color:#58348a;
                    }

                    .rooms .hotel-kurki-diamond-icon {
                        color:#b86500;
                    }


                    /* TITLE */

                    .hotel-kurki-diamond-title {

                        font-size:12px;

                        font-weight:800;

                        color:#263238;

                        white-space:nowrap;

                    }


                    /* SUBTITLE */

                    .hotel-kurki-diamond-subtitle {

                        margin-top:2px;

                        font-size:9px;

                        color:#78909c;

                        white-space:nowrap;

                    }


                    /* REMOVE ESPoCRM OUTER BOX */

                    [data-name="FrontDeskActions"] {

                        padding:0 !important;

                        margin:0 !important;

                        border:none !important;

                        background:transparent !important;

                        box-shadow:none !important;

                        overflow:visible !important;

                    }


                    [data-name="FrontDeskActions"] .panel,

                    [data-name="FrontDeskActions"] .panel-body,

                    [data-name="FrontDeskActions"] .dashlet-content {

                        padding:0 !important;

                        margin:0 !important;

                        border:none !important;

                        background:transparent !important;

                        box-shadow:none !important;

                        overflow:visible !important;

                    }


                    /* HIDE NATIVE ESPoCRM HEADER */

                    [data-name="FrontDeskActions"] .panel-heading,

                    [data-name="FrontDeskActions"] .dashlet-header,

                    [data-name="FrontDeskActions"] .dashlet-title,

                    [data-name="FrontDeskActions"] .dropdown,

                    [data-name="FrontDeskActions"] .dropdown-toggle,

                    [data-name="FrontDeskActions"] .btn-group {

                        display:none !important;

                    }


                    /* TABLET */

                    @media (max-width:1050px) {

                        .hotel-kurki-front-actions {

                            grid-template-columns:repeat(2,1fr);

                            row-gap:28px;

                        }

                    }


                    /* MOBILE */

                    @media (max-width:600px) {

                        .hotel-kurki-front-actions {

                            grid-template-columns:repeat(2,1fr);

                            gap:16px;

                            padding:15px 5px;

                        }

                        .hotel-kurki-diamond {

                            width:100px;
                            height:100px;

                        }

                        .hotel-kurki-diamond-title {

                            font-size:10px;

                        }

                        .hotel-kurki-diamond-subtitle {

                            font-size:8px;

                        }

                    }

                </style>

            `;


            afterRender() {

                super.afterRender();


                /* HIDE ESPoCRM NATIVE UI */

                this.$el.find('.panel-heading').hide();

                this.$el.find('.dashlet-header').hide();

                this.$el.find('.dashlet-title').hide();

                this.$el.find('.dropdown').hide();

                this.$el.find('.dropdown-toggle').hide();

                this.$el.find('.btn-group').hide();


                /* MAKE DASHLET COMPLETELY TRANSPARENT */

                this.$el.css({

                    padding:'0',

                    margin:'0',

                    border:'none',

                    background:'transparent',

                    boxShadow:'none',

                    overflow:'visible',

                    height:'auto',

                    maxHeight:'none'

                });


                this.$el.find('.panel-body').css({

                    padding:'0',

                    margin:'0',

                    border:'none',

                    background:'transparent',

                    overflow:'visible',

                    height:'auto',

                    maxHeight:'none'

                });


                this.$el.find('.dashlet-content').css({

                    padding:'0',

                    margin:'0',

                    border:'none',

                    background:'transparent',

                    overflow:'visible',

                    height:'auto',

                    maxHeight:'none'

                });

            }

        };

    }
);