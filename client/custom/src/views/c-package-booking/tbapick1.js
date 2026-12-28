/* HKGR307 */
define('custom:views/c-package-booking/tbapick1', ['view'], function (Dep) {
    /* HKTBA271: Choose a Package to Hold: the same packages, flights and rates as Umrah Packages, with Hold Seats */
    var e = function (s) { return $('<div>').text(s == null ? '' : s).html(); };
    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], WD = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var pd = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); if (!m) { return String(v || ''); } var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); return WD[d.getUTCDay()] + ' | ' + (+m[3]) + ' ' + MON[+m[2] - 1] + ' ' + m[1]; };
    return Dep.extend({
        templateContent: '<div class="hk-tbp"></div>',
        afterRender: function () {
            this.css();
            var me = this;
            Promise.all([
                Espo.Ajax.getRequest('CPackage', {maxSize: 200, orderBy: 'departureDate', order: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Opened'}]}),
                me.allLots()
            ]).then(function (r) { me.pk = r[0].list || []; me.lots = r[1].list || []; me.draw(); }, function () { me.pk = []; me.lots = []; me.draw(); });
        },
        allLots: function () { /* the portal allows at most 200 rows a request: read them in pages */
            var all = [], get = function (off) { return Espo.Ajax.getRequest('CPackageLot', {maxSize: 200, offset: off}).then(function (r) { var l = r.list || []; all = all.concat(l); return l.length >= 200 && off < 2000 ? get(off + 200) : {list: all}; }); };
            return get(0).catch(function () { return {list: all}; });
        },
        css: function () {
            if ($('#hk-tbp-css').length) { return; }
            $('head').append('<style id="hk-tbp-css">.hk-tbp{max-width:1250px;color:#0b2a5b}.hk-tbp h4{margin:14px 0 4px;font-weight:700;font-size:19px;display:flex;align-items:center;gap:10px}.hk-tbp h4:before{content:"";width:5px;height:22px;border-radius:3px;background:linear-gradient(#f3d98b,#b8862d)}.hk-tbp .sub{color:#64748b;font-size:13px;margin-bottom:10px}.hk-tbp .g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}.hk-tbp .c{background:#fff;border:1px solid #e6dcc0;border-radius:12px;overflow:hidden}.hk-tbp .c .hd{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-weight:700;font-size:13px;padding:10px 14px}.hk-tbp .c .bd{padding:12px 14px;font-size:12.5px;font-weight:700;line-height:1.7}.hk-tbp .bt{margin-top:8px;border:1px solid #d9b25f;border-radius:8px;padding:8px 16px;font-weight:700;cursor:pointer;background:#d9b25f;color:#1a1a1a}.hk-tbp .bk{cursor:pointer;color:#0b2a5b;font-weight:700}@media(max-width:900px){.hk-tbp .g{grid-template-columns:1fr}}</style>');
        },
        draw: function () {
            var me = this, lot = {};
            this.lots.forEach(function (l) { var k = l.packageId, o = lot[k] = lot[k] || {seats: 0, low: Infinity}; o.seats += parseInt(l.seatsOpened, 10) || 0; var v = parseFloat(l.adultQuad) || 0; if (v > 0 && v < o.low) { o.low = v; } });
            var h = '<span class="bk" data-back><i class="fas fa-arrow-left"></i> Back to Group Reservation</span><h4>Choose a Package to Hold</h4><div class="sub">Same packages, flights and rates as Umrah Packages. Pick one and press Hold Seats.</div><div class="g">';
            h += this.pk.map(function (p) {
                var out = []; try { out = JSON.parse(p.outbound || '[]') || []; } catch (x) {}
                var l = out[0] || {}, o = lot[p.id] || {seats: 0, low: Infinity};
                return '<div class="c"><div class="hd">' + e(p.name) + '</div><div class="bd">' + e(pd(l.depDate || p.departureDate)) + '<br>' + e(((l.flightCode || '') + ' ' + (l.flightNo || '')).trim() || p.airlineName || '') + (l.depCode ? ' &middot; ' + e(l.depCode) + ' &rarr; ' + e(l.destCode || '') : '') + '<br>' + (isFinite(o.low) ? 'QUAD &middot; ADULT <b>PKR ' + Math.round(o.low).toLocaleString('en-US') + '</b> &middot; ' : '') + (p.seatsLeft != null && p.seatsLeft !== '' ? p.seatsLeft : o.seats) + ' seats open<br><button class="bt" data-id="' + e(p.id) + '">Hold Seats</button></div></div>';
            }).join('') + '</div>';
            if (!this.pk.length) { h = '<span class="bk" data-back><i class="fas fa-arrow-left"></i> Back to Group Reservation</span><h4>Choose a Package to Hold</h4><div class="sub">No package is open for seats right now.</div>'; }
            this.$el.find('.hk-tbp').html(h);
            this.$el.find('[data-back]').on('click', function () { window.location.hash = '#CPackageBooking/tba'; });
            this.$el.find('.bt').on('click', function () { window.location.hash = '#CPackageBooking/book/id=' + $(this).data('id') + '&tba=1'; });
        }
    });
});
