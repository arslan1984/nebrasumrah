define('custom:views/dashlets/live-packages', ['views/dashlets/abstract/base'], function (Dep) {

    return Dep.extend({

        name: 'LivePackages',

        templateContent: '<div class="hk-lpd"></div>',

        afterRender: function () {
            var self = this;
            if (!$('#hk-lpd-css').length) {
                $('head').append('<style id="hk-lpd-css">' +
                    '.hk-lpd{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:12px;border-bottom:4px solid #d9b25f;color:#fff;padding:10px 16px;cursor:pointer;display:flex;align-items:center;gap:16px;flex-wrap:wrap}' +
                    '.hk-lpd h3{margin:0;color:#f3d98b;font-size:17px;font-weight:800;white-space:nowrap}' +
                    '.hk-lpd .n{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:20px;padding:2px 14px;color:#f3d98b;font-weight:800;white-space:nowrap}' +
                    '.hk-lpd .ch{flex:1;display:flex;gap:8px;flex-wrap:wrap}.hk-lpd .rw{background:rgba(255,255,255,.1);border-radius:8px;padding:4px 10px;font-size:12.5px;white-space:nowrap}.hk-lpd .rw b{color:#f3d98b;margin-left:6px}' +
                    '.hk-lpd .go{background:#d9b25f;color:#0b2a5b;font-weight:800;border-radius:8px;padding:6px 14px;white-space:nowrap}' +
                    '.grid-stack-item[data-name="LivePackages"]{height:64px!important}' +
                    '.grid-stack-item[data-name="LivePackages"] .dashlet,.grid-stack-item[data-name="LivePackages"] .dashlet-body{height:64px!important;min-height:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;overflow:hidden}' +
                    '.grid-stack-item[data-name="LivePackages"] .panel-heading{display:none!important}' +
                    '.grid-stack-item[data-name="HotelKurkiDashboard"]{top:72px!important}</style>');
            }
            var $r = this.$el.find('.hk-lpd');
            $r.on('click', function () { window.location.hash = '#CAirGroup/live'; });
            Promise.all([
                Espo.Ajax.getRequest('CAirGroup', {maxSize: 200, orderBy: 'departureDate', order: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Opened'}]}),
                Espo.Ajax.getRequest('CSeatLot', {maxSize: 200})
            ]).then(function (r) {
                var min = {}, seats = 0;
                (r[1].list || []).forEach(function (l) { seats += parseInt(l.seatsOpened, 10) || 0; if (min[l.groupId] == null || +l.adultPrice < min[l.groupId]) { min[l.groupId] = +l.adultPrice; } });
                var gs = (r[0].list || []).filter(function (g) { return min[g.id] != null; });
                var rows = gs.slice(0, 3).map(function (g) {
                    return '<span class="rw">' + $('<div>').text((g.airlineName || '') + ' \u00b7 ' + (g.name || '')).html() + '<b>PKR ' + Number(min[g.id]).toLocaleString('en-US') + '</b></span>';
                }).join('');
                $r.html('<h3>Live Packages</h3><span class="n">' + gs.length + ' open</span><div class="ch">' + rows + '</div><span class="go">View all \u2192</span>');
            });
        }
    });
});
