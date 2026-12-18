define('custom:views/dashlets/room-status', ['views/dashlets/abstract/base'], function (BaseView) {

    return class extends BaseView {

        name = 'RoomStatus';

        setup() {
            super.setup();

            this.rooms = [];

            this.counts = {
                available: 0,
                occupied: 0,
                dirty: 0,
                cleaning: 0,
                maintenance: 0
            };

            this.wait(this.loadRooms());
        }

        async loadRooms() {

            try {

                const response = await Espo.Ajax.getRequest('CRoom', {
                    maxSize: 200,
                    select: [
                        'name',
                        'status'
                    ]
                });

                this.rooms = response.list || [];

                this.counts = {
                    available: 0,
                    occupied: 0,
                    dirty: 0,
                    cleaning: 0,
                    maintenance: 0
                };

                this.rooms.forEach(function (room) {

                    const status = String(
                        room.status || ''
                    ).toLowerCase().trim();

                    if (status === 'available') {
                        this.counts.available++;
                    }

                    else if (status === 'occupied') {
                        this.counts.occupied++;
                    }

                    else if (status === 'dirty') {
                        this.counts.dirty++;
                    }

                    else if (
                        status === 'cleaning' ||
                        status === 'clean'
                    ) {
                        this.counts.cleaning++;
                    }

                    else if (
                        status === 'maintenance' ||
                        status === 'out of order'
                    ) {
                        this.counts.maintenance++;
                    }

                }, this);

                console.log(
                    'Room Status:',
                    this.counts
                );

            } catch (error) {

                console.error(
                    'Room Status Error:',
                    error
                );

            }
        }

        data() {

            return {
                counts: this.counts
            };
        }

        afterRender() {

            super.afterRender();

            this.$el.css({
                overflow: 'visible',
                height: 'auto',
                maxHeight: 'none'
            });
        }

        templateContent = `
            <div style="
                width:100%;
                box-sizing:border-box;
                padding:10px;
                background:#ffffff;
            ">

                <div style="
                    font-size:18px;
                    font-weight:700;
                    color:#1f4e78;
                    padding-bottom:8px;
                    margin-bottom:12px;
                    border-bottom:3px solid #1f4e78;
                ">
                    ROOM STATUS
                </div>

                <div style="
                    display:flex;
                    gap:10px;
                    width:100%;
                    flex-wrap:wrap;
                ">

                    <div style="
                        flex:1;
                        min-width:100px;
                        text-align:center;
                        padding:14px 8px;
                        border:1px solid #dddddd;
                        border-radius:6px;
                    ">

                        <div style="
                            font-size:12px;
                            font-weight:700;
                        ">
                            AVAILABLE
                        </div>

                        <div style="
                            font-size:26px;
                            font-weight:700;
                            margin-top:5px;
                        ">
                            {{counts.available}}
                        </div>

                    </div>

                    <div style="
                        flex:1;
                        min-width:100px;
                        text-align:center;
                        padding:14px 8px;
                        border:1px solid #dddddd;
                        border-radius:6px;
                    ">

                        <div style="
                            font-size:12px;
                            font-weight:700;
                        ">
                            OCCUPIED
                        </div>

                        <div style="
                            font-size:26px;
                            font-weight:700;
                            margin-top:5px;
                        ">
                            {{counts.occupied}}
                        </div>

                    </div>

                    <div style="
                        flex:1;
                        min-width:100px;
                        text-align:center;
                        padding:14px 8px;
                        border:1px solid #dddddd;
                        border-radius:6px;
                    ">

                        <div style="
                            font-size:12px;
                            font-weight:700;
                        ">
                            DIRTY
                        </div>

                        <div style="
                            font-size:26px;
                            font-weight:700;
                            margin-top:5px;
                        ">
                            {{counts.dirty}}
                        </div>

                    </div>

                    <div style="
                        flex:1;
                        min-width:100px;
                        text-align:center;
                        padding:14px 8px;
                        border:1px solid #dddddd;
                        border-radius:6px;
                    ">

                        <div style="
                            font-size:12px;
                            font-weight:700;
                        ">
                            CLEANING
                        </div>

                        <div style="
                            font-size:26px;
                            font-weight:700;
                            margin-top:5px;
                        ">
                            {{counts.cleaning}}
                        </div>

                    </div>

                    <div style="
                        flex:1;
                        min-width:100px;
                        text-align:center;
                        padding:14px 8px;
                        border:1px solid #dddddd;
                        border-radius:6px;
                    ">

                        <div style="
                            font-size:12px;
                            font-weight:700;
                        ">
                            MAINTENANCE
                        </div>

                        <div style="
                            font-size:26px;
                            font-weight:700;
                            margin-top:5px;
                        ">
                            {{counts.maintenance}}
                        </div>

                    </div>

                </div>

            </div>
        `;
    }
});