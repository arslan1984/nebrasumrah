define('custom:views/dashlets/occupancy-summary', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'HotelKurkiOccupancy';

        templateContent = `

            <div style="
                width:100%;
                box-sizing:border-box;
                background:#ffffff;
                border-radius:16px;
                padding:16px 20px 14px 20px;
                box-shadow:0 5px 18px rgba(0,0,0,0.07);
                border:1px solid #e8eef4;
            ">

                <!-- HEADER -->

                <div style="
                    display:flex;
                    align-items:center;
                    justify-content:space-between;
                    margin-bottom:12px;
                    gap:12px;
                ">

                    <div style="
                        min-width:0;
                    ">

                        <div style="
                            font-size:9px;
                            font-weight:700;
                            letter-spacing:1.3px;
                            color:#7b8b9a;
                            text-transform:uppercase;
                            margin-bottom:2px;
                        ">
                            HOTEL PERFORMANCE
                        </div>

                        <div style="
                            font-size:18px;
                            font-weight:800;
                            color:#123b5d;
                        ">
                            Occupancy Overview
                        </div>

                    </div>


                    <!-- PERIOD -->

                    <select
                        class="hotel-kurki-occupancy-period"
                        style="
                            flex-shrink:0;
                            padding:6px 22px 6px 9px;
                            border-radius:8px;
                            border:1px solid #d8e3ec;
                            background:#f5f9fc;
                            color:#0b4b7d;
                            font-size:10px;
                            font-weight:700;
                            outline:none;
                            cursor:pointer;
                        "
                    >

                        <option value="7">
                            Week
                        </option>

                        <option value="14">
                            Bi-Week
                        </option>

                        <option value="30">
                            Month
                        </option>

                    </select>

                </div>


                <!-- GRAPH -->

                <div
                    class="hotel-kurki-occupancy-chart"
                    style="
                        width:100%;
                        height:155px;
                        box-sizing:border-box;
                    "
                >

                    <div style="
                        display:flex;
                        align-items:center;
                        justify-content:center;
                        height:100%;
                        color:#8a99a8;
                        font-size:11px;
                    ">
                        Loading occupancy...
                    </div>

                </div>


                <!-- FOOTER -->

                <div style="
                    margin-top:10px;
                    padding-top:9px;
                    border-top:1px solid #edf1f5;

                    display:flex;
                    justify-content:space-between;
                    align-items:center;
                    gap:10px;
                ">

                    <div style="
                        display:flex;
                        align-items:center;
                        gap:6px;
                        color:#6f7f8e;
                        font-size:10px;
                    ">

                        <span style="
                            width:7px;
                            height:7px;
                            border-radius:50%;
                            background:#0b5d91;
                            display:inline-block;
                        "></span>

                        Occupied Rooms

                    </div>


                    <div
                        class="hotel-kurki-occupancy-summary"
                        style="
                            color:#6f7f8e;
                            font-size:10px;
                            font-weight:700;
                        "
                    >
                        Calculating...
                    </div>

                </div>

            </div>

        `;


        afterRender() {

            super.afterRender();


            /*
             * Keep dashboard drag area available.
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
             * Remove unnecessary scrolling.
             */

            this.$el.css({
                'overflow': 'visible',
                'height': 'auto',
                'max-height': 'none'
            });


            this.$el.closest('.panel-body').css({
                'overflow': 'visible',
                'height': 'auto',
                'max-height': 'none',
                'padding': '0'
            });


            this.$el.closest('.dashlet-content').css({
                'overflow': 'visible',
                'height': 'auto',
                'max-height': 'none'
            });


            /*
             * PERIOD DROPDOWN
             */

            this.$el.on(
                'change',
                '.hotel-kurki-occupancy-period',
                () => {

                    this.loadOccupancy();

                }
            );


            /*
             * Initial load
             */

            this.loadOccupancy();

        }


        loadOccupancy() {

            const period = parseInt(
                this.$el
                    .find('.hotel-kurki-occupancy-period')
                    .val(),
                10
            );


            /*
             * MONTH
             *
             * Instead of showing 30 tiny bars,
             * first get the daily data and then
             * group it into weeks.
             */

            if (period === 30) {

                this.loadMonthOccupancy();

                return;

            }


            const days =
                this.getDays(period);


            const requests =
                days.map(day => {

                    return this.getOccupancyForDay(
                        day
                    );

                });


            Promise.all(requests).then(
                results => {

                    this.renderDailyOccupancy(
                        results,
                        period
                    );

                }
            );

        }


        getOccupancyForDay(day) {

            return Espo.Ajax.getRequest(
                'CBooking',
                {

                    maxSize: 1,

                    where: [

                        {
                            type:
                                'lessThanOrEquals',

                            attribute:
                                'checkIn',

                            value:
                                day.date
                        },

                        {
                            type:
                                'greaterThan',

                            attribute:
                                'checkOut',

                            value:
                                day.date
                        },

                        {
                            type: 'in',

                            attribute:
                                'bookingStatus',

                            value: [
                                'Confirmed',
                                'Checked In'
                            ]
                        }

                    ]

                }
            ).then(response => {

                return {

                    day: day,

                    occupied:
                        response.total || 0

                };

            }).catch(() => {

                return {

                    day: day,

                    occupied: 0

                };

            });

        }


        /*
         * MONTH DATA
         */

        loadMonthOccupancy() {

            const days =
                this.getDays(30);


            const requests =
                days.map(day => {

                    return this.getOccupancyForDay(
                        day
                    );

                });


            Promise.all(requests).then(
                dailyResults => {

                    const weeklyResults =
                        this.groupIntoWeeks(
                            dailyResults
                        );


                    this.renderWeeklyOccupancy(
                        weeklyResults
                    );

                }
            );

        }


        /*
         * DAILY GRAPH
         *
         * Used for Week and Bi-Week.
         */

        renderDailyOccupancy(
            results,
            period
        ) {

            const container =
                this.$el.find(
                    '.hotel-kurki-occupancy-chart'
                );


            let html = `

                <div style="
                    height:100%;
                    width:100%;
                    display:flex;
                    flex-direction:column;
                ">


                    <div style="
                        flex:1;
                        display:flex;
                        align-items:flex-end;
                        gap:${period === 14 ? '7px' : '11px'};
                        padding:0 5px;
                        border-bottom:1px solid #dfe7ee;
                        position:relative;
                    ">

            `;


            results.forEach(item => {

                const percentage =
                    Math.min(
                        100,
                        Math.round(
                            (
                                item.occupied /
                                400
                            ) * 100
                        )
                    );


                const barHeight =
                    Math.max(
                        percentage,
                        5
                    );


                html += `

                    <div style="
                        flex:1;
                        height:100%;
                        display:flex;
                        align-items:flex-end;
                        justify-content:center;
                        position:relative;
                    ">


                        <!-- ROOM COUNT -->

                        <div style="
                            position:absolute;

                            bottom:
                                ${barHeight + 7}%;

                            left:50%;

                            transform:
                                translateX(-50%);

                            font-size:
                                ${period === 14
                                    ? '8px'
                                    : '10px'};

                            font-weight:800;

                            color:#123b5d;

                            white-space:nowrap;
                        ">
                            ${item.occupied}
                        </div>


                        <!-- BAR -->

                        <div
                            title="${item.occupied} occupied rooms — ${percentage}% occupancy"
                            style="
                                width:
                                    ${period === 14
                                        ? '70%'
                                        : '65%'};

                                max-width:
                                    ${period === 14
                                        ? '25px'
                                        : '42px'};

                                min-width:
                                    12px;

                                height:
                                    ${barHeight}%;

                                border-radius:
                                    6px 6px 2px 2px;

                                background:
                                    linear-gradient(
                                        to top,
                                        #084a78,
                                        #1682bb
                                    );

                                box-shadow:
                                    0 3px 8px
                                    rgba(
                                        11,
                                        93,
                                        145,
                                        0.15
                                    );

                                transition:
                                    height 0.4s ease;
                            "
                        ></div>

                    </div>

                `;

            });


            html += `

                    </div>


                    <!-- LABELS -->

                    <div style="
                        display:flex;
                        gap:${period === 14 ? '7px' : '11px'};
                        padding:
                            7px 5px 0 5px;
                    ">

            `;


            results.forEach(item => {

                const percentage =
                    Math.min(
                        100,
                        Math.round(
                            (
                                item.occupied /
                                400
                            ) * 100
                        )
                    );


                html += `

                    <div style="
                        flex:1;
                        text-align:center;
                        overflow:hidden;
                    ">

                        <div style="
                            font-size:
                                ${period === 14
                                    ? '8px'
                                    : '10px'};

                            font-weight:700;
                            color:#718293;
                            white-space:nowrap;
                        ">
                            ${item.day.label}
                        </div>


                        <div style="
                            font-size:8px;
                            color:#9aa8b5;
                            margin-top:1px;
                        ">
                            ${percentage}%
                        </div>

                    </div>

                `;

            });


            html += `

                    </div>

                </div>

            `;


            container.html(html);


            this.updateSummary(
                results,
                period === 7
                    ? '7-day'
                    : '14-day'
            );

        }


        /*
         * WEEKLY MONTH GRAPH
         */

        renderWeeklyOccupancy(
            results
        ) {

            const container =
                this.$el.find(
                    '.hotel-kurki-occupancy-chart'
                );


            let html = `

                <div style="
                    height:100%;
                    width:100%;
                    display:flex;
                    flex-direction:column;
                ">


                    <div style="
                        flex:1;
                        display:flex;
                        align-items:flex-end;
                        gap:14px;
                        padding:0 12px;
                        border-bottom:1px solid #dfe7ee;
                        position:relative;
                    ">

            `;


            results.forEach(item => {

                const percentage =
                    Math.min(
                        100,
                        Math.round(
                            (
                                item.average /
                                400
                            ) * 100
                        )
                    );


                const barHeight =
                    Math.max(
                        percentage,
                        5
                    );


                html += `

                    <div style="
                        flex:1;
                        height:100%;
                        display:flex;
                        align-items:flex-end;
                        justify-content:center;
                        position:relative;
                    ">


                        <!-- ROOMS -->

                        <div style="
                            position:absolute;

                            bottom:
                                ${barHeight + 7}%;

                            left:50%;

                            transform:
                                translateX(-50%);

                            font-size:10px;
                            font-weight:800;

                            color:#123b5d;

                            white-space:nowrap;
                        ">
                            ${item.average}
                        </div>


                        <!-- BAR -->

                        <div
                            title="Week ${item.week}: average ${item.average} occupied rooms — ${percentage}% occupancy"
                            style="
                                width:48px;
                                max-width:70%;
                                height:${barHeight}%;

                                border-radius:
                                    8px 8px 3px 3px;

                                background:
                                    linear-gradient(
                                        to top,
                                        #084a78,
                                        #1682bb
                                    );

                                box-shadow:
                                    0 4px 10px
                                    rgba(
                                        11,
                                        93,
                                        145,
                                        0.16
                                    );

                                transition:
                                    height 0.4s ease;
                            "
                        ></div>

                    </div>

                `;

            });


            html += `

                    </div>


                    <!-- WEEK LABELS -->

                    <div style="
                        display:flex;
                        gap:14px;
                        padding:
                            7px 12px 0 12px;
                    ">

            `;


            results.forEach(item => {

                const percentage =
                    Math.min(
                        100,
                        Math.round(
                            (
                                item.average /
                                400
                            ) * 100
                        )
                    );


                html += `

                    <div style="
                        flex:1;
                        text-align:center;
                    ">

                        <div style="
                            font-size:10px;
                            font-weight:700;
                            color:#718293;
                        ">
                            Week ${item.week}
                        </div>

                        <div style="
                            font-size:8px;
                            color:#9aa8b5;
                            margin-top:1px;
                        ">
                            ${percentage}%
                        </div>

                    </div>

                `;

            });


            html += `

                    </div>

                </div>

            `;


            container.html(html);


            let total =
                0;


            results.forEach(item => {

                total +=
                    item.average;

            });


            const average =
                Math.round(
                    (
                        total /
                        results.length /
                        400
                    ) * 100
                );


            this.$el
                .find(
                    '.hotel-kurki-occupancy-summary'
                )
                .text(
                    '30-day average: ' +
                    average +
                    '%'
                );

        }


        /*
         * GROUP 30 DAYS INTO WEEKS
         */

        groupIntoWeeks(
            dailyResults
        ) {

            const weeks = [];


            let currentWeek = [];


            dailyResults.forEach(
                (item, index) => {

                    currentWeek.push(item);


                    /*
                     * Five groups maximum.
                     *
                     * This keeps the Month
                     * graph readable.
                     */

                    if (
                        currentWeek.length === 7 ||
                        index ===
                            dailyResults.length - 1
                    ) {

                        let total =
                            0;


                        currentWeek.forEach(
                            day => {

                                total +=
                                    day.occupied;

                            }
                        );


                        const average =
                            Math.round(
                                total /
                                currentWeek.length
                            );


                        weeks.push({

                            week:
                                weeks.length + 1,

                            average:
                                average

                        });


                        currentWeek = [];

                    }

                }
            );


            return weeks;

        }


        /*
         * SUMMARY
         */

        updateSummary(
            results,
            periodText
        ) {

            let totalOccupied =
                0;


            results.forEach(item => {

                totalOccupied +=
                    item.occupied;

            });


            const average =
                Math.round(
                    (
                        totalOccupied /
                        results.length /
                        400
                    ) * 100
                );


            this.$el
                .find(
                    '.hotel-kurki-occupancy-summary'
                )
                .text(
                    periodText +
                    ' average: ' +
                    average +
                    '%'
                );

        }


        /*
         * GET DAYS
         */

        getDays(
            numberOfDays
        ) {

            const today =
                new Date();


            const result = [];


            for (
                let i = 0;
                i < numberOfDays;
                i++
            ) {

                const date =
                    new Date(today);


                date.setDate(
                    today.getDate() + i
                );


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


                let label;


                if (
                    numberOfDays === 7
                ) {

                    const names = [
                        'Sun',
                        'Mon',
                        'Tue',
                        'Wed',
                        'Thu',
                        'Fri',
                        'Sat'
                    ];


                    label =
                        names[
                            date.getDay()
                        ];

                }
                else {

                    label =
                        String(
                            date.getDate()
                        ).padStart(2, '0') +
                        '/' +
                        String(
                            date.getMonth() + 1
                        ).padStart(2, '0');

                }


                result.push({

                    date:
                        year +
                        '-' +
                        month +
                        '-' +
                        day,

                    label:
                        label

                });

            }


            return result;

        }

    };

});