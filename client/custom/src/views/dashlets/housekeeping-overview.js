define(
    'custom:views/dashlets/housekeeping-overview',
    ['views/dashlets/abstract/base'],
    function (BaseView) {

        return class extends BaseView {

            name = 'HousekeepingOverview';


            /*
             * =====================================================
             * TEMPLATE
             * =====================================================
             */

            templateContent = `

                <div style="
                    width:100%;
                    min-height:190px;
                    box-sizing:border-box;

                    background:
                        linear-gradient(
                            135deg,
                            #ffffff 0%,
                            #f5faff 100%
                        );

                    border-radius:18px;

                    padding:
                        18px
                        20px
                        15px
                        20px;

                    box-shadow:
                        0 6px 22px
                        rgba(0,50,90,.10);

                    border:
                        1px solid #dceaf4;

                    font-family:inherit;
                ">


                    <!-- =================================================
                         HEADER
                         ================================================= -->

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
                                HOTEL OPERATIONS
                            </div>


                            <div style="
                                font-size:20px;
                                font-weight:800;

                                color:#123b5d;

                                line-height:1.2;
                            ">
                                Housekeeping
                            </div>


                        </div>


                        <!-- ROOM ICON -->

                        <div style="
                            width:40px;
                            height:40px;

                            border-radius:11px;

                            background:
                                linear-gradient(
                                    135deg,
                                    #168dcc,
                                    #075985
                                );

                            display:flex;
                            align-items:center;
                            justify-content:center;

                            color:#ffffff;

                            font-size:18px;

                            box-shadow:
                                0 4px 10px
                                rgba(20,90,130,.20);
                        ">
                            🧹
                        </div>


                    </div>


                    <!-- =================================================
                         HOUSEKEEPING BOXES
                         ================================================= -->

                    <div style="
                        display:grid;

                        grid-template-columns:
                            repeat(
                                4,
                                minmax(0,1fr)
                            );

                        gap:10px;

                        width:100%;

                        align-items:stretch;
                    ">


                        <!-- =================================================
                             CLEAN
                             ================================================= -->

                        <div style="
                            min-width:0;
                            min-height:105px;

                            box-sizing:border-box;

                            padding:
                                13px
                                11px;

                            background:
                                linear-gradient(
                                    135deg,
                                    #eefaf7,
                                    #ffffff
                                );

                            border:
                                1px solid #d5eee6;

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
                                    CLEAN
                                </span>


                            </div>


                            <div
                                class="hotel-kurki-housekeeping-clean"
                                style="
                                    font-size:24px;

                                    line-height:1.2;

                                    font-weight:900;

                                    color:#146b57;

                                    white-space:nowrap;

                                    overflow:visible;

                                    letter-spacing:-.3px;
                                "
                            >
                                0
                            </div>


                            <div style="
                                margin-top:5px;

                                font-size:9px;

                                color:#91a1ae;

                                white-space:nowrap;
                            ">
                                Ready rooms
                            </div>


                        </div>


                        <!-- =================================================
                             DIRTY
                             ================================================= -->

                        <div style="
                            min-width:0;
                            min-height:105px;

                            box-sizing:border-box;

                            padding:
                                13px
                                11px;

                            background:
                                linear-gradient(
                                    135deg,
                                    #fff4f1,
                                    #ffffff
                                );

                            border:
                                1px solid #f1d7d1;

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
                                    DIRTY
                                </span>


                            </div>


                            <div
                                class="hotel-kurki-housekeeping-dirty"
                                style="
                                    font-size:24px;

                                    line-height:1.2;

                                    font-weight:900;

                                    color:#b94b39;

                                    white-space:nowrap;

                                    overflow:visible;

                                    letter-spacing:-.3px;
                                "
                            >
                                0
                            </div>


                            <div style="
                                margin-top:5px;

                                font-size:9px;

                                color:#91a1ae;

                                white-space:nowrap;
                            ">
                                Rooms to clean
                            </div>


                        </div>


                        <!-- =================================================
                             CLEANING
                             ================================================= -->

                        <div style="
                            min-width:0;
                            min-height:105px;

                            box-sizing:border-box;

                            padding:
                                13px
                                11px;

                            background:
                                linear-gradient(
                                    135deg,
                                    #eef8ff,
                                    #ffffff
                                );

                            border:
                                1px solid #d5e8f5;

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
                                    CLEANING
                                </span>


                            </div>


                            <div
                                class="hotel-kurki-housekeeping-cleaning"
                                style="
                                    font-size:24px;

                                    line-height:1.2;

                                    font-weight:900;

                                    color:#123b5d;

                                    white-space:nowrap;

                                    overflow:visible;

                                    letter-spacing:-.3px;
                                "
                            >
                                0
                            </div>


                            <div style="
                                margin-top:5px;

                                font-size:9px;

                                color:#91a1ae;

                                white-space:nowrap;
                            ">
                                Currently cleaning
                            </div>


                        </div>


                        <!-- =================================================
                             MAINTENANCE
                             ================================================= -->

                        <div style="
                            min-width:0;
                            min-height:105px;

                            box-sizing:border-box;

                            padding:
                                13px
                                11px;

                            background:
                                linear-gradient(
                                    135deg,
                                    #f4f0ff,
                                    #ffffff
                                );

                            border:
                                1px solid #e2d8f4;

                            border-radius:13px;

                            box-shadow:
                                0 4px 12px
                                rgba(100,70,150,.06);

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

                                    background:#7956aa;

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
                                    MAINTENANCE
                                </span>


                            </div>


                            <div
                                class="hotel-kurki-housekeeping-maintenance"
                                style="
                                    font-size:24px;

                                    line-height:1.2;

                                    font-weight:900;

                                    color:#65488d;

                                    white-space:nowrap;

                                    overflow:visible;

                                    letter-spacing:-.3px;
                                "
                            >
                                0
                            </div>


                            <div style="
                                margin-top:5px;

                                font-size:9px;

                                color:#91a1ae;

                                white-space:nowrap;
                            ">
                                Service required
                            </div>


                        </div>


                    </div>


                    <!-- =================================================
                         FOOTER
                         ================================================= -->

                    <div style="
                        margin-top:12px;

                        padding-top:8px;

                        border-top:
                            1px solid #e4edf3;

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

                            Live Room Status

                        </div>


                        <div style="
                            color:#91a1ae;

                            font-size:8px;
                        ">
                            CRoom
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


            /*
             * =====================================================
             * SETUP
             * =====================================================
             */

            setup() {

                super.setup();


                this.rooms = {

                    clean: 0,

                    dirty: 0,

                    cleaning: 0,

                    maintenance: 0

                };


                this.wait(
                    this.loadRooms()
                );

            }


            /*
             * =====================================================
             * LOAD ROOMS
             * =====================================================
             */

            async loadRooms() {

                try {

                    const response =
                        await Espo.Ajax.getRequest(
                            'CRoom',
                            {
                                maxSize:200,

                                select:
                                    'id,name,roomStatus'
                            }
                        );


                    const rooms =
                        response.list || [];


                    this.rooms = {

                        clean:0,

                        dirty:0,

                        cleaning:0,

                        maintenance:0

                    };


                    rooms.forEach(
                        room => {

                            const status =
                                String(
                                    room.roomStatus || ''
                                )
                                .trim()
                                .toLowerCase();


                            /*
                             * CLEAN / READY
                             */

                            if (
                                status === 'clean' ||
                                status === 'available' ||
                                status === 'inspected'
                            ) {

                                this.rooms.clean++;

                            }


                            /*
                             * DIRTY
                             */

                            if (
                                status === 'dirty'
                            ) {

                                this.rooms.dirty++;

                            }


                            /*
                             * CLEANING
                             */

                            if (
                                status === 'cleaning'
                            ) {

                                this.rooms.cleaning++;

                            }


                            /*
                             * MAINTENANCE
                             */

                            if (
                                status === 'maintenance' ||
                                status === 'out of order'
                            ) {

                                this.rooms.maintenance++;

                            }

                        }
                    );


                    this.render();

                }
                catch (error) {

                    console.error(
                        'Hotel Kurki Housekeeping Error:',
                        error
                    );

                }

            }


            /*
             * =====================================================
             * AFTER RENDER
             * =====================================================
             */

            afterRender() {

                super.afterRender();


                /*
                 * REMOVE NATIVE ESPoCRM HEADER
                 */

                const dashlet =
                    this.$el.closest('.dashlet');


                if (
                    dashlet &&
                    dashlet.length
                ) {

                    dashlet
                        .find('.panel-heading')
                        .css({

                            'display':'block',

                            'height':'0',

                            'min-height':'0',

                            'padding':'0',

                            'margin':'0',

                            'border':'0',

                            'overflow':'visible'

                        });


                    /*
                     * REMOVE THREE DOTS
                     */

                    dashlet
                        .find(
                            '.panel-heading .dropdown'
                        )
                        .css(
                            'display',
                            'none'
                        );


                    dashlet
                        .find(
                            '.panel-heading .btn-group'
                        )
                        .css(
                            'display',
                            'none'
                        );


                    dashlet
                        .find(
                            '.panel-heading button'
                        )
                        .css(
                            'display',
                            'none'
                        );


                    /*
                     * REMOVE SCROLLING
                     */

                    dashlet
                        .find('.panel-body')
                        .css({

                            'overflow':'visible',

                            'height':'auto',

                            'max-height':'none',

                            'padding':'0'

                        });


                    dashlet
                        .find('.dashlet-content')
                        .css({

                            'overflow':'visible',

                            'height':'auto',

                            'max-height':'none'

                        });


                    /*
                     * =================================================
                     * DRAG PROTECTION
                     * =================================================
                     */

                    const header =
                        dashlet.find(
                            '.panel-heading'
                        );


                    if (
                        header &&
                        header.length
                    ) {


                        header.off(
                            'mousedown.hotelKurkiHousekeeping'
                        );


                        header.on(
                            'mousedown.hotelKurkiHousekeeping',
                            function(event) {

                                event.stopImmediatePropagation();

                                event.stopPropagation();

                            }
                        );


                        header.off(
                            'pointerdown.hotelKurkiHousekeeping'
                        );


                        header.on(
                            'pointerdown.hotelKurkiHousekeeping',
                            function(event) {

                                event.stopImmediatePropagation();

                                event.stopPropagation();

                            }
                        );


                        header.css(
                            'cursor',
                            'default'
                        );

                    }


                    /*
                     * TOUCH DRAG PROTECTION
                     */

                    dashlet.off(
                        'touchstart.hotelKurkiHousekeeping'
                    );


                    dashlet.on(
                        'touchstart.hotelKurkiHousekeeping',
                        '.panel-heading',
                        function(event) {

                            event.stopImmediatePropagation();

                            event.stopPropagation();

                        }
                    );


                    /*
                     * JQUERY UI DRAGGING
                     */

                    if (
                        typeof dashlet.draggable ===
                        'function'
                    ) {

                        try {

                            dashlet.draggable(
                                'disable'
                            );

                        }
                        catch (e) {

                            console.log(
                                'Hotel Kurki: draggable not available.'
                            );

                        }

                    }


                    /*
                     * HTML DRAGGING
                     */

                    dashlet.attr(
                        'draggable',
                        'false'
                    );


                    dashlet
                        .find('*')
                        .attr(
                            'draggable',
                            'false'
                        );

                }


                /*
                 * =================================================
                 * DISPLAY LIVE COUNTS
                 * =================================================
                 */

                this.$el
                    .find(
                        '.hotel-kurki-housekeeping-clean'
                    )
                    .text(
                        this.rooms.clean
                    );


                this.$el
                    .find(
                        '.hotel-kurki-housekeeping-dirty'
                    )
                    .text(
                        this.rooms.dirty
                    );


                this.$el
                    .find(
                        '.hotel-kurki-housekeeping-cleaning'
                    )
                    .text(
                        this.rooms.cleaning
                    );


                this.$el
                    .find(
                        '.hotel-kurki-housekeeping-maintenance'
                    )
                    .text(
                        this.rooms.maintenance
                    );

            }

        };

    }
);