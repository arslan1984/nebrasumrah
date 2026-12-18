define(
    'custom:views/dashlets/hotel-kurki-hero',
    ['views/dashlets/abstract/base'],
    (BaseView) => {

        /*
         * Hotel Kurki Overview (replaces the old "Hotel Management" card)
         *
         *  BOOKINGS   active bookings (Confirmed + Checked In), created today, imported from the portal today
         *  CHECK IN   arrivals today, and how many have checked in
         *  CHECK OUT  departures today, and how many have checked out
         *  ROOMS      available rooms of all rooms, occupied and reserved
         */
        return class extends BaseView {

            templateContent = `
                <style>
                    .hkh { position: relative; overflow: hidden; border-radius: 18px; padding: 18px 20px 20px;
                           background: radial-gradient(circle at 100% 0%, rgba(47,128,237,0.35), transparent 45%),
                                       linear-gradient(135deg, #041528 0%, #0a2c55 55%, #0e3d73 100%);
                           border: 1px solid rgba(217,178,95,0.45); box-shadow: 0 10px 28px rgba(4,21,40,0.28);
                           color: #ffffff; font-family: Arial, Helvetica, sans-serif; }
                    .hkh::before { content: ""; position: absolute; left: 0; top: 0; right: 0; height: 3px;
                                   background: linear-gradient(90deg, #d9b25f, #f1d9a0, #d9b25f); }
                    .hkh-top { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
                    .hkh-icon { width: 48px; height: 48px; min-width: 48px; border-radius: 14px; display: flex; align-items: center;
                                justify-content: center; font-size: 21px; color: #f1d9a0; background: rgba(217,178,95,0.16);
                                border: 1px solid rgba(217,178,95,0.5); }
                    .hkh-text { flex: 1; min-width: 180px; }
                    .hkh-kicker { font-size: 10.5px; font-weight: 700; letter-spacing: 2px; color: #f1d9a0; }
                    .hkh-title { font-size: 26px; font-weight: 800; line-height: 1.15; }
                    .hkh-sub { font-size: 12.5px; color: rgba(255,255,255,0.78); margin-top: 2px; }
                    .hkh-new { border: 0; border-radius: 999px; padding: 9px 18px; background: linear-gradient(135deg, #d9b25f, #f1d9a0);
                               color: #041528; font-size: 12px; font-weight: 800; cursor: pointer; white-space: nowrap;
                               box-shadow: 0 4px 12px rgba(217,178,95,0.4); }
                    .hkh-tiles { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; margin-top: 16px; }
                    .hkh-tile { position: relative; padding: 12px 14px 12px 16px; border-radius: 14px; cursor: pointer;
                                background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14);
                                transition: transform .15s ease, background .15s ease; overflow: hidden; }
                    .hkh-tile:hover { transform: translateY(-2px); background: rgba(255,255,255,0.14); }
                    .hkh-tile::before { content: ""; position: absolute; left: 0; top: 10px; bottom: 10px; width: 4px; border-radius: 0 4px 4px 0; background: var(--accent); }
                    .hkh-label { font-size: 10.5px; font-weight: 700; letter-spacing: 1.4px; text-transform: uppercase; color: rgba(255,255,255,0.75); }
                    .hkh-num { font-size: 34px; font-weight: 800; line-height: 1.1; margin: 2px 0 4px; color: #ffffff; }
                    .hkh-num small { font-size: 15px; font-weight: 700; color: rgba(255,255,255,0.65); }
                    .hkh-note { display: flex; flex-direction: column; gap: 1px; font-size: 11px; color: rgba(255,255,255,0.78); }
                    .hkh-note b { color: var(--accent); font-weight: 800; }
                    @media (max-width: 900px) { .hkh-tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); } .hkh-tile:last-child { grid-column: span 2; } .hkh-title { font-size: 22px; } }
                </style>

                <div class="hkh">
                    <div class="hkh-top">
                        <div class="hkh-icon"><span class="fas fa-hotel"></span></div>
                        <div class="hkh-text">
                            <div class="hkh-kicker">HOTEL MANAGEMENT</div>
                            <div class="hkh-title">Hotel Kurki</div>
                            <div class="hkh-sub">Welcome back. Here's today's hotel overview.</div>
                        </div>
                        <button type="button" class="hkh-new" data-new>+ New Booking</button>
                    </div>

                    <div class="hkh-tiles">
                        <div class="hkh-tile" style="--accent:#f1d9a0" data-go="#CBooking/list/primaryFilter=active">
                            <div class="hkh-label">Bookings (active)</div>
                            <div class="hkh-num" data-v="active">–</div>
                            <div class="hkh-note">
                                <span>Created today: <b data-v="today">–</b></span>
                                <span>From portal today: <b data-v="portal">–</b> <span style="opacity:.7">(all time <b data-v="portalTotal">–</b>)</span></span>
                            </div>
                        </div>

                        <div class="hkh-tile" style="--accent:#35d07f" data-go="#CBooking/list/primaryFilter=arrivalsToday">
                            <div class="hkh-label">Check in today</div>
                            <div class="hkh-num" data-v="arrivals">–</div>
                            <div class="hkh-note"><span>Already checked in: <b data-v="inNow">–</b></span><span>Guests (PAX) arriving: <b data-v="paxArrivals">–</b></span></div>
                        </div>

                        <div class="hkh-tile" style="--accent:#ff7b7b" data-go="#CBooking/list/primaryFilter=departuresToday">
                            <div class="hkh-label">Check out today</div>
                            <div class="hkh-num" data-v="departures">–</div>
                            <div class="hkh-note"><span>Already checked out: <b data-v="outNow">–</b></span><span>Guests (PAX) leaving: <b data-v="paxDepartures">–</b></span></div>
                        </div>

                        <div class="hkh-tile" style="--accent:#9cc3f5" data-go="#CRoom/list/primaryFilter=available">
                            <div class="hkh-label">Rooms available</div>
                            <div class="hkh-num"><span data-v="free">–</span> <small>/ <span data-v="rooms">–</span></small></div>
                            <div class="hkh-note">
                                <span>Occupied: <b data-v="occupied">–</b></span>
                                <span>Reserved: <b data-v="reserved">–</b></span>
                            </div>
                        </div>

                        <div class="hkh-tile" style="--accent:#d9b25f" data-go="#CBooking/list/primaryFilter=inHouse">
                            <div class="hkh-label">Guests (PAX)</div>
                            <div class="hkh-num" data-v="paxActive">–</div>
                            <div class="hkh-note">
                                <span>In house now: <b data-v="paxInHouse">–</b></span>
                                <span>Total of active bookings</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            setup() {
                super.setup();

                try {
                    window.__hkIsAdmin = !!this.getUser().isAdmin();
                } catch (e) {}

                this.events = {
                    'click [data-go]': 'actionGo',
                    'click [data-new]': 'actionNew'
                };

                this.timer = null;
            }

            afterRender() {
                super.afterRender();

                this.load();

                if (this.timer) {
                    clearInterval(this.timer);
                }

                this.timer = setInterval(() => this.load(), 60000);
            }

            onRemove() {
                if (this.timer) {
                    clearInterval(this.timer);
                }

                if (super.onRemove) {
                    super.onRemove();
                }
            }

            actionGo(event) {
                const target = event.stopPropagation() || event.currentTarget.getAttribute('data-go');

                if (target) {
                    window.location.hash = target;
                }
            }

            actionNew() {
                window.location.hash = '#CBooking/create';
            }

            /** number of records that match (the server counts them, only one record is sent) */
            async count(entityType, where) {
                const response = await Espo.Ajax.getRequest(entityType, {
                    maxSize: 1,
                    select: 'id',
                    where: where || []
                });

                return Number(response && response.total) || 0;
            }

            set(name, value) {
                const element = this.el ? this.el.querySelector('[data-v="' + name + '"]') : null;

                if (element) {
                    element.textContent = String(value);
                }
            }

            async load() {
                if (!this.el) {
                    return;
                }

                const live = ['Pending', 'Confirmed', 'Checked In'];
                const status = list => ({ type: 'in', attribute: 'bookingStatus', value: list });
                const today = attribute => ({ type: 'today', attribute: attribute });
                const equals = (attribute, value) => ({ type: 'equals', attribute: attribute, value: value });

                const queries = {
                    active: ['CBooking', [status(['Confirmed', 'Checked In'])]],
                    today: ['CBooking', [today('createdAt')]],
                    arrivals: ['CBooking', [today('checkIn'), status(live)]],
                    inNow: ['CBooking', [today('checkIn'), status(['Checked In'])]],
                    departures: ['CBooking', [today('checkOut'), status(['Confirmed', 'Checked In', 'Checked Out'])]],
                    outNow: ['CBooking', [today('checkOut'), status(['Checked Out'])]],
                    rooms: ['CRoom', []],
                    free: ['CRoom', [equals('roomStatus', 'Available')]],
                    occupied: ['CRoom', [equals('roomStatus', 'Occupied')]],
                    reserved: ['CRoom', [equals('roomStatus', 'Reserved')]]
                };

                try {
                    const st = await Espo.Ajax.getRequest('HotelKurki/RoomStats');

                    if (st && st.total > 0) {
                        ['rooms:total', 'free:available', 'occupied:occupied', 'reserved:reserved'].forEach(pair => {
                            const [name, key] = pair.split(':');

                            this.set(name, st[key]);
                            delete queries[name];
                        });
                    }
                } catch (error) {
                    // falls back to counting room records below
                }

                await Promise.all(Object.keys(queries).map(async name => {
                    try {
                        this.set(name, await this.count(queries[name][0], queries[name][1]));
                    } catch (error) {
                        this.set(name, '?');
                    }
                }));

                // bookings imported from the portal: counted by the importer itself (whoever pressed "Run now" or the scheduler)
                try {
                    const imports = await Espo.Ajax.getRequest('HotelKurki/ImportStatus');

                    this.set('portal', Number(imports.importedToday) || 0);
                    this.set('portalTotal', Number(imports.importedTotal) || 0);
                } catch (error) {
                    this.set('portal', '?');
                    this.set('portalTotal', '?');
                }

                // guests (PAX): added up from the bookings, refreshed every 5 minutes
                if (!this.paxAt || Date.now() - this.paxAt > 300000) {
                    this.paxAt = Date.now();

                    const pax = {
                        paxActive: [status(['Confirmed', 'Checked In'])],
                        paxInHouse: [status(['Checked In'])],
                        paxArrivals: [today('checkIn'), status(live)],
                        paxDepartures: [today('checkOut'), status(['Confirmed', 'Checked In', 'Checked Out'])]
                    };

                    await Promise.all(Object.keys(pax).map(async name => {
                        try {
                            this.set(name, await this.sum('CBooking', 'pax', pax[name]));
                        } catch (error) {
                            this.set(name, '?');
                        }
                    }));
                }
            }

            /** adds up one number field over all matching records (200 at a time) */
            async sum(entityType, field, where) {
                const size = 200;
                let total = 0;
                let offset = 0;

                while (offset < 10000) {
                    const response = await Espo.Ajax.getRequest(entityType, {
                        select: field,
                        maxSize: size,
                        offset: offset,
                        where: where || []
                    });

                    const list = (response && response.list) || [];

                    list.forEach(record => {
                        total += Number(record[field]) || 0;
                    });

                    offset += size;

                    if (list.length < size) {
                        break;
                    }
                }

                return total;
            }
        };
    }
);