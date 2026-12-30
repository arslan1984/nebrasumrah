define('custom:views/c-package-booking/tba1', ['view'], function (Dep) {
    /* HKGR307: renamed to Group Reservation */
    /* HKTBA271: TBA Groups: the agent's open groups with the time left, and a button for a new one */
    var e = function (s) { return $('<div>').text(s == null ? '' : s).html(); };
    /* HKTBA296: the package proof opens on the same screen (like the passport scan) */
    if (!window.HKVIEWPDF) {
        window.HKVIEWPDF = function (id, title) {
            $('#hk-pdfv').remove();
            var $v = $('<div id="hk-pdfv" style="position:fixed;left:0;top:0;right:0;bottom:0;z-index:20100;background:rgba(11,42,91,.55);display:flex;align-items:center;justify-content:center;overscroll-behavior:contain"><div style="background:#fff;border-top:5px solid #d9b25f;border-radius:12px;width:min(1100px,94vw);height:90vh;display:flex;flex-direction:column;padding:10px 14px;box-sizing:border-box"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b data-t style="color:#0b2a5b;font:700 15px Arial,sans-serif"></b><div style="display:flex;gap:8px"><a data-dl style="border:1px solid #d9b25f;border-radius:8px;padding:6px 12px;color:#0b2a5b;font:700 13px Arial,sans-serif;text-decoration:none"><i class="fas fa-download"></i> Download PDF</a><button type="button" data-x style="background:#0b2a5b;color:#f3d98b;border:0;border-radius:8px;padding:6px 18px;font:700 13px Arial,sans-serif;cursor:pointer">Close</button></div></div><div data-b style="flex:1;min-height:0;border:1px solid #e8dfc8;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#6b6b6b;font:14px Arial,sans-serif">Loading the package...</div></div></div>').appendTo('body');
            var url = '?entryPoint=download&id=' + encodeURIComponent(id), blobUrl = '', prev = document.documentElement.style.overflow;
            $v.find('[data-t]').text(title || 'Package hold'); $v.find('[data-dl]').attr('href', url).attr('target', '_blank');
            document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden';
            var close = function () { $v.remove(); document.documentElement.style.overflow = prev; document.body.style.overflow = ''; $(document).off('keydown.hkpdf'); if (blobUrl) { URL.revokeObjectURL(blobUrl); } };
            $v.on('click', function (ev) { if (ev.target === $v[0]) { close(); } }); $v.find('[data-x]').on('click', close);
            $(document).off('keydown.hkpdf').on('keydown.hkpdf', function (ev) { if (ev.key === 'Escape') { close(); } }); $(window).one('hashchange', close);
            fetch(url, {credentials: 'same-origin'}).then(function (r) { if (!r.ok) { throw new Error('x'); } return r.blob(); }).then(function (b) {
                blobUrl = URL.createObjectURL(new Blob([b], {type: 'application/pdf'}));
                $v.find('[data-b]').empty().css('display', 'block').append($('<iframe>').attr('src', blobUrl + '#view=FitH').css({width: '100%', height: '100%', border: 0}));
            }).catch(function () { $v.find('[data-b]').text('The package cannot be shown here. Use Download PDF.'); });
        };
    }
    return Dep.extend({
        templateContent: '<div class="hk-tba"></div>',
        afterRender: function () {
            this.css();
            var me = this;
            Espo.Ajax.getRequest('CPackageBooking', {maxSize: 200, orderBy: 'createdAt', order: 'desc', where: [{type: 'isTrue', attribute: 'tba'}]}).then(function (r) { me.rows = r.list || []; me.draw(); me.tick(); }, function () { me.rows = []; me.draw(); });
        },
        css: function () {
            if ($('#hk-tba-css').length) { return; }
            $('head').append('<style id="hk-tba-css">.hk-tba{max-width:1250px;color:#0b2a5b}.hk-tba h4{margin:14px 0 4px;font-weight:700;font-size:19px;display:flex;align-items:center;gap:10px}.hk-tba h4:before{content:"";width:5px;height:22px;border-radius:3px;background:linear-gradient(#f3d98b,#b8862d)}.hk-tba .sub{color:#64748b;font-size:13px;margin-bottom:10px}.hk-tba .top{display:flex;justify-content:space-between;align-items:flex-end}.hk-tba .bt{border:1px solid #d9b25f;border-radius:8px;padding:10px 22px;font-weight:700;cursor:pointer;background:#d9b25f;color:#1a1a1a}.hk-tba .sum{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:10px 0}.hk-tba .sum div{background:linear-gradient(135deg,#0b2a5b,#16438c);border-bottom:3px solid #d9b25f;border-radius:10px;padding:8px 14px;color:#fff}.hk-tba .sum small{display:block;color:#f3d98b;font-size:11px;letter-spacing:.5px}.hk-tba .sum b{font-size:16px}.hk-tba table{width:100%;background:#fff;border:1px solid #e6dcc0;border-radius:12px;border-collapse:separate;border-spacing:0;overflow:hidden}.hk-tba th{background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-size:11.5px;letter-spacing:.5px;padding:10px 12px;text-align:left}.hk-tba td{padding:9px 12px;border-top:1px solid #efe6c8;font-weight:600;font-size:13px}.hk-tba tr.r{cursor:pointer}.hk-tba tr.r:hover td{background:#fbf6e6}.hk-tba .pill{display:inline-block;border-radius:12px;padding:2px 10px;font-size:11px;font-weight:800}.hk-tba .am{background:#fff4d6;color:#7a5200}.hk-tba .ok{background:#dcfce7;color:#166534}.hk-tba .no{background:#fde2de;color:#b42318}</style>');
        },
        left: function (b) { if (b.stage !== 'UR' || b.status !== 'On Hold') { return '-'; } /* HKTBA289: no countdown once the group is confirmed or released */ var ms = new Date(String(b.tbaDeadline || '').replace(' ', 'T') + 'Z').getTime() - Date.now(); if (!b.tbaDeadline || ms <= 0) { return ''; } var s = Math.floor(ms / 1000), p = function (n) { return (n < 10 ? '0' : '') + n; }; return Math.floor(s / 86400) + 'D ' + p(Math.floor(s % 86400 / 3600)) + ':' + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60); },
        got: function (b) { var a = []; try { a = JSON.parse(b.passengers || '[]') || []; } catch (x) {} return a.filter(function (p) { return p && p.passport; }).length; },
        state: function (b) {
            if (b.status === 'Expired') { return ['RELEASED', 'no']; }
            if (b.stage === 'UR') { return b.tbaClosed ? ['DEADLINE REACHED', 'am'] : ['OPEN', 'am']; }
            return ['CONFIRMED &middot; UB ' + e(b.name), 'ok'];
        },
        draw: function () {
            var me = this, rows = this.rows || [], open = rows.filter(function (b) { return b.stage === 'UR' && b.status === 'On Hold'; });
            var held = open.reduce(function (a, b) { return a + (parseInt(b.seats, 10) || 0); }, 0), pax = open.reduce(function (a, b) { return a + me.got(b); }, 0);
            var nx = open.filter(function (b) { return b.tbaDeadline && !b.tbaClosed; }).map(function (b) { return b.tbaDeadline; }).sort()[0];
            var h = '<div class="top"><div><h4>Group Reservation</h4><div class="sub">Your open groups. Seats without a passenger are released at the deadline.</div></div><button class="bt" data-new>+ New Group Reservation</button></div>' +
                '<div class="sum"><div><small>OPEN GROUPS</small><b>' + open.length + '</b></div><div><small>SEATS ON HOLD</small><b>' + held + '</b></div><div><small>PASSENGERS ADDED</small><b>' + pax + '</b></div><div><small>NEXT DEADLINE</small><b style="font-size:13px">' + (nx ? me.pdate(nx) : '-') + '</b></div></div>';
            h += '<table><tr><th>UR #</th><th>GROUP NO.</th><th>AGENT</th><th>GROUP</th><th>PACKAGE</th><th>ON HOLD</th><th>PASSENGERS</th><th>TIME LEFT</th><th>STATUS</th></tr>' + (rows.length ? rows.map(function (b) {
                var st = me.state(b);
                return '<tr class="r" data-id="' + e(b.id) + '" data-st="' + e(b.stage) + '"><td>' + e(b.name) + ((b.tbaProofId || b.tbaPdf) ? ' <i class="fas fa-eye" title="View package" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package hold &middot; UR# ' + e(b.name) + '" style="color:#b8892b;cursor:pointer;margin-left:6px"></i>' : '') + '</td><td>' + (b.tbaNo || '-') + '</td><td>' + e(b.agentName || '') + '</td><td>' + e(b.tbaName || '') + '</td><td>' + e(b.packageName || '') + '</td><td>' + e(b.seats) + '</td><td>' + me.got(b) + '</td><td class="tl" data-b="' + e(b.id) + '">' + me.left(b) + '</td><td><span class="pill ' + st[1] + '">' + st[0] + '</span></td></tr>';
            }).join('') : '<tr><td colspan="9" style="text-align:center;padding:24px;color:#64748b">No group reservations yet. Press + New Group Reservation to hold seats.</td></tr>') + '</table>';
            this.$el.find('.hk-tba').html(h);
            this.$el.find('[data-new]').on('click', function () { window.HKTBAADD = null; /* HKTBA292 */ window.HKTBAMODE = Date.now(); /* HKTBA274 */ window.location.hash = '#CPackage/live'; });
            this.$el.find('[data-viewpdf]').on('click', function (ev) { ev.stopPropagation(); window.HKVIEWPDF($(this).attr('data-viewpdf'), $(this).attr('data-title')); }); /* HKTBA296 */
            this.$el.find('tr.r').on('click', function () { var $r = $(this); window.location.hash = ($r.data('st') === 'UR' ? '#CPackageBooking/confirm/id=' : '#CPackageBooking/receipt/id=') + $r.data('id'); });
        },
        pdate: function (iso) { var d = new Date(String(iso).replace(' ', 'T') + 'Z'), o = {timeZone: 'Asia/Karachi'}, f = function (v) { return d.toLocaleString('en-GB', Object.assign({}, o, v)); }; return f({weekday: 'short'}) + ' | ' + f({day: '2-digit', month: 'short', year: 'numeric'}) + ' &middot; ' + f({hour: '2-digit', minute: '2-digit', hour12: false}); },
        tick: function () {
            var me = this; clearInterval(this._t);
            this._t = setInterval(function () { var $t = me.$el.find('.tl'); if (!$t.length) { clearInterval(me._t); return; } $t.each(function () { var id = $(this).data('b'), b = (me.rows || []).filter(function (x) { return x.id === id; })[0]; if (b) { $(this).text(me.left(b)); } }); }, 1000);
        },
        onRemove: function () { clearInterval(this._t); }
    });
});

/* HKTBA294 */

/* HKTBA296 */

/* HKTBA301 */

/* HKPH380 */

/* HKHD409 */
