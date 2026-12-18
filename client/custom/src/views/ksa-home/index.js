define('custom:views/ksa-home/index', ['view'], function (Dep) {
    return Dep.extend({
        templateContent: '<div class="hk-ksah"></div>',
        setup: function () { this.data = {}; this.wait(this.load()); },
        today: function () { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); },
        load: function () {
            var self = this, t = this.today(), q = function (attr) {
                return Espo.Ajax.getRequest('CBooking', {maxSize: 1, select: 'id', where: [{type: 'on', attribute: attr, value: t}]}).then(function (r) { return r.total; }, function (x) { if (x) { x.errorIsHandled = true; } return null; });
            };
            return Promise.all([Espo.Ajax.getRequest('HotelKurki/RoomStats').catch(function () { return {}; }), q('checkIn'), q('checkOut')]).then(function (a) {
                self.data = {s: a[0] || {}, arr: a[1], dep: a[2]};
            });
        },
        afterRender: function () {
            var d = this.data, s = d.s || {}, n = function (v) { return v == null ? '-' : v; };
            var cards = [
                ['Free rooms', n(s.available), 'Ready for guests', '#1a8f4c', '#CRoom/kurki'],
                ['Occupied rooms', n(s.occupied), 'Guests staying today', '#16438c', '#CRoom/kurki'],
                ['Rooms to clean', n(s.cleaning), 'Waiting for housekeeping', '#9b4fc9', '?entryPoint=cleaning'],
                ['Arriving today', n(d.arr), 'Check-ins due', '#d9a02f', '#CBooking'],
                ['Leaving today', n(d.dep), 'Check-outs due', '#c4452b', '#CBooking'],
                ['Blocked rooms', n(s.blocked), 'Not for sale', '#7b8aa8', '#CRoom']
            ];
            var btns = [
                ['fa-th-large', 'Kurki Board', 'Allocate and move guests', '#CRoom/kurki'],
                ['fa-broom', 'Cleaning page', 'Mark a room clean', '?entryPoint=cleaning'],
                ['fa-calendar-check', 'Bookings', 'Check-in and check-out', '#CBooking'],
                ['fa-door-open', 'Rooms', 'All rooms and status', '#CRoom'],
                ['fa-file-alt', 'Travel Vouchers', 'See the voucher', '#CHotelVoucher'],
                ['fa-hotel', 'Hotels', 'Makkah and Madinah', '#CHotel'],
                ['fa-bus', 'Transport Board', 'Buses, drivers, passengers', '#TransportBoard']
            ];
            var h = '<style>.hk-ksah{padding:6px 4px 30px;color:#0b2a5b}.hk-ksah .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);border-bottom:4px solid #d9b25f;border-radius:16px;padding:20px 26px;color:#fff}' +
                '.hk-ksah .hero h2{margin:0 0 4px;color:#f3d98b;font-weight:800}.hk-ksah .hero p{margin:0;opacity:.9}' +
                '.hk-ksah .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin-top:18px}' +
                '.hk-ksah .card{display:block;background:#fff;border:1px solid #dbe3f0;border-top:4px solid var(--c);border-radius:14px;padding:16px 18px;text-decoration:none;color:#0b2a5b;box-shadow:0 4px 14px rgba(11,42,91,.07);transition:transform .12s}' +
                '.hk-ksah .card:hover{transform:translateY(-2px);text-decoration:none;color:#0b2a5b}.hk-ksah .card b{display:block;font-size:34px;line-height:1.1;color:var(--c)}' +
                '.hk-ksah .card span{display:block;font-weight:800;font-size:12px;letter-spacing:.5px;text-transform:uppercase;margin-top:4px}.hk-ksah .card small{opacity:.7}' +
                '.hk-ksah h3{margin:24px 2px 10px;font-size:13px;letter-spacing:1px;text-transform:uppercase;font-weight:800}' +
                '.hk-ksah .btn6{display:flex;align-items:center;gap:14px;background:linear-gradient(135deg,#0b2a5b,#16438c);border:2px solid #d9b25f;border-radius:14px;padding:16px 18px;color:#f3d98b;text-decoration:none}' +
                '.hk-ksah .btn6:hover{background:linear-gradient(135deg,#16438c,#1d56b0);text-decoration:none;color:#fff}.hk-ksah .btn6 i{font-size:24px}.hk-ksah .btn6 b{display:block;font-size:15px}.hk-ksah .btn6 small{color:#cfe0ff}</style>';
            h += '<div class="hero"><h2>KSA Team</h2><p>Today at a glance. Tap a card or a button to start.</p></div><div class="grid">' + cards.map(function (c) {
                return '<a class="card" style="--c:' + c[3] + '" href="' + c[4] + '"><b>' + c[1] + '</b><span>' + c[0] + '</span><small>' + c[2] + '</small></a>'; }).join('') + '</div>' +
                '<h3>Quick buttons</h3><div class="grid">' + btns.map(function (b) {
                return '<a class="btn6" href="' + b[3] + '"><i class="fas ' + b[0] + '"></i><div><b>' + b[1] + '</b><small>' + b[2] + '</small></div></a>'; }).join('') + '</div>';
            this.$el.find('.hk-ksah').html(h);
        }
    });
});
