define('custom:views/dashlets/quick-actions', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'QuickActions';

        setup() {
            super.setup();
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
                    margin-bottom:16px;
                    padding-bottom:12px;
                    border-bottom:3px solid #1f4e78;
                ">
                    <div style="
                        font-size:21px;
                        font-weight:800;
                        color:#1f4e78;
                    ">
                        ⚡ QUICK ACTIONS
                    </div>

                    <div style="
                        font-size:12px;
                        font-weight:600;
                        color:#777;
                    ">
                        HOTEL OPERATIONS
                    </div>
                </div>

                <div style="
                    display:grid;
                    grid-template-columns:repeat(5,1fr);
                    gap:12px;
                    width:100%;
                ">

                    <a href="#CBooking/create"
                       style="
                           display:flex;
                           flex-direction:column;
                           align-items:center;
                           justify-content:center;
                           min-height:90px;
                           padding:10px;
                           box-sizing:border-box;
                           text-decoration:none;
                           color:#ffffff !important;
                           background:linear-gradient(135deg,#1769aa,#0d4f82);
                           border-radius:10px;
                           border:1px solid #0c4775;
                           box-shadow:0 4px 10px rgba(0,0,0,0.16);
                           transition:transform .15s;
                       ">

                        <span style="
                            font-size:29px;
                            line-height:32px;
                            margin-bottom:6px;
                        ">➕</span>

                        <span style="
                            font-size:13px;
                            font-weight:800;
                            letter-spacing:.3px;
                            color:#ffffff !important;
                        ">
                            NEW BOOKING
                        </span>

                    </a>


                    <a href="#CGuest/create"
                       style="
                           display:flex;
                           flex-direction:column;
                           align-items:center;
                           justify-content:center;
                           min-height:90px;
                           padding:10px;
                           box-sizing:border-box;
                           text-decoration:none;
                           color:#ffffff !important;
                           background:linear-gradient(135deg,#20864f,#126438);
                           border-radius:10px;
                           border:1px solid #105a32;
                           box-shadow:0 4px 10px rgba(0,0,0,0.16);
                       ">

                        <span style="
                            font-size:29px;
                            line-height:32px;
                            margin-bottom:6px;
                        ">👤</span>

                        <span style="
                            font-size:13px;
                            font-weight:800;
                            letter-spacing:.3px;
                            color:#ffffff !important;
                        ">
                            NEW GUEST
                        </span>

                    </a>


                    <a href="#CRoom"
                       style="
                           display:flex;
                           flex-direction:column;
                           align-items:center;
                           justify-content:center;
                           min-height:90px;
                           padding:10px;
                           box-sizing:border-box;
                           text-decoration:none;
                           color:#ffffff !important;
                           background:linear-gradient(135deg,#7650a8,#4e2f7c);
                           border-radius:10px;
                           border:1px solid #44276d;
                           box-shadow:0 4px 10px rgba(0,0,0,0.16);
                       ">

                        <span style="
                            font-size:29px;
                            line-height:32px;
                            margin-bottom:6px;
                        ">🛏️</span>

                        <span style="
                            font-size:13px;
                            font-weight:800;
                            letter-spacing:.3px;
                            color:#ffffff !important;
                        ">
                            ROOMS
                        </span>

                    </a>


                    <a href="#CBooking"
                       style="
                           display:flex;
                           flex-direction:column;
                           align-items:center;
                           justify-content:center;
                           min-height:90px;
                           padding:10px;
                           box-sizing:border-box;
                           text-decoration:none;
                           color:#ffffff !important;
                           background:linear-gradient(135deg,#d27a16,#a95500);
                           border-radius:10px;
                           border:1px solid #914900;
                           box-shadow:0 4px 10px rgba(0,0,0,0.16);
                       ">

                        <span style="
                            font-size:29px;
                            line-height:32px;
                            margin-bottom:6px;
                        ">📋</span>

                        <span style="
                            font-size:13px;
                            font-weight:800;
                            letter-spacing:.3px;
                            color:#ffffff !important;
                        ">
                            BOOKINGS
                        </span>

                    </a>


                    <a href="#CHousekeeping"
                       style="
                           display:flex;
                           flex-direction:column;
                           align-items:center;
                           justify-content:center;
                           min-height:90px;
                           padding:10px;
                           box-sizing:border-box;
                           text-decoration:none;
                           color:#ffffff !important;
                           background:linear-gradient(135deg,#07878d,#05666b);
                           border-radius:10px;
                           border:1px solid #05585d;
                           box-shadow:0 4px 10px rgba(0,0,0,0.16);
                       ">

                        <span style="
                            font-size:29px;
                            line-height:32px;
                            margin-bottom:6px;
                        ">🧹</span>

                        <span style="
                            font-size:13px;
                            font-weight:800;
                            letter-spacing:.3px;
                            color:#ffffff !important;
                        ">
                            HOUSE
                            KEEPING
                        </span>

                    </a>

                </div>

            </div>
        `;
    }
});