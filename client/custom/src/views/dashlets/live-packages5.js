define('custom:views/dashlets/live-packages5', ['views/dashlets/abstract/base'], function (Dep) {

    return Dep.extend({

        name: 'LivePackages',

        templateContent: '<div class="hk-lpd"></div>',

        afterRender: function () {
            var self = this;
            if (!window.hkFitGrid) {
                    /* the dashboard page is exactly as tall as its dashlets: never a long empty scroll below them */
                    window.hkFitGrid = function () {
                        var g = document.querySelector('.home-content .grid-stack, .dashlets.grid-stack');
            
                        if (!g) { return false; }
            
                        var top = g.getBoundingClientRect().top, max = 0;
            
                        g.querySelectorAll(':scope > .grid-stack-item').forEach(function (i) {
                            max = Math.max(max, i.getBoundingClientRect().bottom - top);
                        });
            
                        if (max > 0) {
                            var h = Math.ceil(max + 12) + 'px';
            
                            if (g.style.height !== h) { g.style.setProperty('height', h, 'important'); }
                        }
            
                        return true;
                    };
            
                    window.hkWatchGrid = function () {
                        if (window.__hkGridTimer) { return; }
            
                        window.__hkGridTimer = setInterval(function () {
                            if (!window.hkFitGrid() && !/#Home|^$|#$/.test(location.hash)) {
                                clearInterval(window.__hkGridTimer);
                                window.__hkGridTimer = null;
                            }
                        }, 600);
                    };
                }
            window.hkWatchGrid();
            if (!$('#hk-lpd-css').length) {
                $('head').append('<style id="hk-lpd-css">' +
                    '.hk-lpd{display:flex;gap:12px}.hk-lpd .tl{flex:1;min-width:0;background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);border-radius:12px;border-bottom:4px solid #d9b25f;color:#fff;padding:10px 16px;cursor:pointer;display:flex;align-items:center;gap:12px;overflow:hidden}' +
                    '.hk-lpd h3{margin:0;color:#f3d98b;font-size:17px;font-weight:800;white-space:nowrap}' +
                    '.hk-lpd .n{background:rgba(255,255,255,.1);border:1px solid #d9b25f;border-radius:20px;padding:2px 14px;color:#f3d98b;font-weight:800;white-space:nowrap}' +
                    '.hk-lpd .ch{flex:1;display:flex;gap:8px;overflow:hidden}.hk-lpd .ch{min-width:0}.hk-lpd .rw{overflow:hidden;text-overflow:ellipsis;background:rgba(255,255,255,.1);border-radius:8px;padding:4px 10px;font-size:12.5px;white-space:nowrap}.hk-lpd .rw b{color:#f3d98b;margin-left:6px}' +
                    '.hk-lpd .go{background:#d9b25f;color:#0b2a5b;font-weight:800;border-radius:8px;padding:6px 14px;white-space:nowrap}' +
                    '.grid-stack-item[data-name="LivePackages"]{height:64px!important}' +
                    '.grid-stack-item[data-name="LivePackages"] .dashlet,.grid-stack-item[data-name="LivePackages"] .dashlet-body{height:64px!important;min-height:0!important;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;overflow:hidden}' +
                    '.grid-stack-item[data-name="LivePackages"] .panel-heading{display:none!important}' +
                    '.grid-stack-item[data-name="HotelKurkiDashboard"]{top:72px!important}</style>');
            }
            var $r = this.$el.find('.hk-lpd');
            $r.on('click', '[data-go]', function () { window.location.hash = $(this).data('go'); });
            var tile = function (title, go, n, rows) {
                return '<div class="tl" data-go="' + go + '"><h3>' + title + '</h3><span class="n">' + n + ' open</span><div class="ch">' + rows + '</div><span class="go">View all \u2192</span></div>';
            };
            var esc = function (t) { return $('<div>').text(t).html(); };
            Promise.all([
                Espo.Ajax.getRequest('CAirGroup', {maxSize: 200, orderBy: 'departureDate', order: 'asc', where: [{type: 'equals', attribute: 'status', value: 'Opened'}]}),
                Espo.Ajax.getRequest('CSeatLot', {maxSize: 200}),
                Espo.Ajax.getRequest('CPackage', {maxSize: 200, orderBy: 'departureDate', order: 'asc'}),
                Espo.Ajax.getRequest('CPackageLot', {maxSize: 200}),
                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 200, select: 'packageId,seats,status,holdExpiry', where: [{type: 'in', attribute: 'status', value: ['On Hold', 'Confirmed']}]}).catch(function () { return {list: []}; })
            ]).then(function (r) {
                var min = {}, pm = {}, open = {}, bk = {}, now = Date.now();
                (r[1].list || []).forEach(function (l) { if (min[l.groupId] == null || +l.adultPrice < min[l.groupId]) { min[l.groupId] = +l.adultPrice; } });
                (r[3].list || []).forEach(function (l) { open[l.packageId] = (open[l.packageId] || 0) + (parseInt(l.seatsOpened, 10) || 0); [l.adultSharing, l.adultQuad, l.adultTriple, l.adultDouble].forEach(function (v) { v = +v; if (v > 0 && (pm[l.packageId] == null || v < pm[l.packageId])) { pm[l.packageId] = v; } }); });
                (r[4].list || []).forEach(function (b) { if (b.status === 'On Hold' && b.holdExpiry && new Date(b.holdExpiry.replace(' ', 'T') + 'Z').getTime() < now) { return; } bk[b.packageId] = (bk[b.packageId] || 0) + (parseInt(b.seats, 10) || 0); });
                var gs = (r[0].list || []).filter(function (g) { return min[g.id] != null; });
                var seatsOpen = 0, held = 0, ps = [];
                (r[2].list || []).forEach(function (p) {
                    if (p.status === 'Sold') { return; }
                    var o = open[p.id] || 0, left = o - (bk[p.id] || 0);
                    held += Math.max((parseInt(p.totalSeats, 10) || 0) - o, 0);
                    if (p.status === 'Opened' && left > 0 && pm[p.id] != null) { seatsOpen += left; ps.push(p); }
                });
                var rows = function (list, m, n) { return list.slice(0, n).map(function (g) { return '<span class="rw">' + esc((g.airlineName || '') + ' \u00b7 ' + (g.name || '')) + '<b>PKR ' + Number(m[g.id]).toLocaleString('en-US') + '</b></span>'; }).join(''); };
                var pchips = '<span class="rw">Seats left<b>' + seatsOpen + '</b></span><span class="rw">Held back<b>' + held + '</b></span>';
                $r.html(tile('Live Groups', '#CAirGroup/live', gs.length, rows(gs, min, 1)) + tile('Umrah Packages', '#CPackage/live', ps.length, pchips));
            });
        }
    });
});
