define('custom:views/c-package-booking/queue1', ['view'], function (Dep) {

    var SH = ['Finance', 'Visa', 'Passports', 'Hotel', 'Flight', 'Transport', 'Final ops'];
    var LB = ['Pending', 'In progress', 'Done'];
    var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    return Dep.extend({

        templateContent: '<div class="hk-qw"></div>',

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },

        day: function (d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? m[3] + ' ' + MN[+m[2] - 1] + ' ' + m[1] : '-'; },

        ago: function (s) {
            var t = Date.parse(String(s || '').replace(' ', 'T') + 'Z'); if (!t) { return '-'; }
            var m = Math.max(0, Math.round((Date.now() - t) / 60000));
            return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' hours' : Math.round(m / 1440) + ' days';
        },

        css: function () {
            if ($('#hk-q-css').length) { return; }
            $('head').append('<style id="hk-q-css">' +
                '.hk-qw{max-width:1280px;margin:0 auto;padding:6px 0 30px;font-size:13px;color:#0b2a5b}' +
                '.hk-q .bar{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#f3d98b;border-radius:10px 10px 0 0;padding:10px 16px;font-weight:700}' +
                '.hk-q .bd{background:#fff;border:1px solid #e3cf9a;border-top:0;border-radius:0 0 10px 10px;padding:12px 16px;overflow-x:auto;margin-bottom:12px}' +
                '.hk-q .sw{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.hk-q .sw span{padding:5px 12px;border-radius:14px;background:#f1ead6;cursor:pointer;font-weight:700;font-size:12px}.hk-q .sw span.on{background:#0b2a5b;color:#f3d98b}' +
                '.hk-q .cd{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px}.hk-q .cd div{flex:1;min-width:120px;background:#fdf8ea;border:1px solid #e3cf9a;border-radius:8px;padding:6px 10px}.hk-q .cd b{display:block;font-size:20px}.hk-q .cd .r b{color:#c0392b}.hk-q .cd .g b{color:#166534}' +
                '.hk-q table{width:100%;border-collapse:collapse}.hk-q th{background:#fdf3d8;color:#0b2a5b;font-size:12px;padding:8px;text-align:left;border-bottom:1px solid #e3cf9a;white-space:nowrap}.hk-q td{padding:8px;border-bottom:1px solid #f1ead6;vertical-align:middle}.hk-q tr.r:hover td{background:#fffaf0}' +
                '.hk-q .ub{color:#c0392b;font-weight:700;text-decoration:none}.hk-q .pl{display:inline-block;border-radius:11px;padding:2px 10px;font-size:11px;font-weight:700;white-space:nowrap}' +
                '.hk-q .s0{background:#eceff3;color:#556}.hk-q .s1{background:#fdf0d5;color:#b36b00}.hk-q .s2{background:#dcfce7;color:#166534}.hk-q .s3{background:#fde2de;color:#b42318}' +
                '.hk-q .go{background:#d9b25f;color:#111;border:0;border-radius:6px;padding:5px 12px;font-weight:700;cursor:pointer;text-decoration:none;font-size:12px}' +
                '.hk-q .nt{color:#64748b;font-size:11px;margin-top:8px}.hk-q a.back{color:#0b2a5b;font-weight:700;text-decoration:none}.hk-q td.c,.hk-q th.c{text-align:center}.hk-q th,.hk-q td{vertical-align:middle}/* HKQAL260 */' +
                '</style>');
        },

        afterRender: function () {
            var me = this;
            this.css();
            this.tab = this.tab || '';
            this.load();
            this.iv = setInterval(function () { if (!$('.hk-qw').length) { clearInterval(me.iv); return; } me.load(true); }, 30000);
        },

        onRemove: function () { clearInterval(this.iv); },

        load: function (quiet) {
            var me = this;
            Espo.Ajax.getRequest('CPackageBooking/action/queue').then(function (r) {
                me.r = r;
                if (me.tab === '') { me.tab = r.mine.length ? 'L' + r.mine[0] : 'all'; }
                me.draw();
            }).catch(function (x) {
                if (x) { x.errorIsHandled = true; }
                if (!quiet) { me.$el.find('.hk-qw').html('<div class="hk-q"><div class="bd">The department queue is only for the Nebras team. <a class="back" href="#CPackageBooking">Back to Package Bookings</a></div></div>'); }
            });
        },

        draw: function () {
            var me = this, r = this.r, e = this.esc.bind(this), h = '<div class="hk-q"><div style="margin-bottom:8px;display:flex;justify-content:space-between"><a class="back" href="#CPackageBooking"><i class="fas fa-arrow-left"></i> Package Bookings</a>' + (r.canDelegate ? '<a class="back" href="#CPackageBooking/rights"><i class="fas fa-user-shield"></i> Staff rights</a>' : '') + '</div>';
            /* HKAMEND225: amendments waiting for this login to decide */
            if ((r.amend || []).length) {
                h += '<div class="bar"><span>Amendments waiting for your approval</span><span>' + r.amend.length + '</span></div><div class="bd" style="margin-bottom:12px"><table><thead><tr><th>UB#</th><th>Agent</th><th>Type</th><th>Amount</th><th>Reason</th><th>Asked by</th><th></th></tr></thead><tbody>' + r.amend.map(function (a) {
                    return '<tr class="r"><td><a class="ub" href="#CPackageBooking/dept/id=' + e(a.id) + '&line=0">UB# ' + e(a.ub) + '</a></td><td>' + e(a.agent) + '</td><td>' + e(a.type) + '</td><td>' + (a.delta < 0 ? '- ' : '+ ') + 'PKR ' + Math.round(Math.abs(a.delta)).toLocaleString('en-US') + '</td><td>' + e(a.reason) + '</td><td>' + e(a.by) + '</td><td><button class="bt" data-ad="approve" data-u="' + e(a.id) + '" data-a="' + e(a.aid) + '">Approve</button> <button class="bt n" data-ad="reject" data-u="' + e(a.id) + '" data-a="' + e(a.aid) + '">Reject</button></td></tr>';
                }).join('') + '</tbody></table></div>';
            }
            h += '<div class="bar"><span>Department Queue</span><span>' + r.items.length + ' open UB' + (r.items.length === 1 ? '' : 's') + '</span></div><div class="bd"><div class="sw">';
            r.mine.forEach(function (i) {
                var n = r.items.filter(function (x) { return x.lines[i] !== 2; }).length;
                h += '<span data-t="L' + i + '" class="' + (me.tab === 'L' + i ? 'on' : '') + '">' + SH[i].toUpperCase() + ' (' + n + ')</span>';
            });
            h += '<span data-t="all" class="' + (me.tab === 'all' ? 'on' : '') + '">STATUS CHART (ALL UBs)</span></div>';
            h += me.tab === 'all' ? me.chart() : me.queue(+me.tab.slice(1));
            h += '</div></div>';
            this.$el.find('.hk-qw').html(h);
            this.$el.find('[data-ad]').on('click', function () {
                Espo.Ajax.postRequest('CPackageBooking/action/amendDecide', {id: $(this).attr('data-u'), aid: $(this).attr('data-a'), decision: $(this).attr('data-ad')}).then(function () { Espo.Ui.success('Done.'); me.load ? me.load() : 0; }).catch(function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not save.'); });
            });
            this.$el.find('[data-t]').on('click', function () { me.tab = $(this).attr('data-t'); me.draw(); });
        },

        queue: function (i) {
            var me = this, r = this.r, e = this.esc.bind(this);
            var L = r.items.filter(function (x) { return x.lines[i] !== 2; });
            var blocked = L.filter(function (x) { return i === 2 && x.blockedDocs; }).length;
            var soon = L.filter(function (x) { return x.depart && (Date.parse(x.depart) - Date.now()) < 14 * 86400000; }).length;
            var done = r.items.filter(function (x) { return x.lines[i] === 2; }).length;
            var h = '<div class="cd"><div><small>Waiting for you</small><b>' + L.length + '</b></div><div class="r"><small>Blocked</small><b>' + blocked + '</b></div><div><small>Departing within 14 days</small><b>' + soon + '</b></div><div class="g"><small>Done (open UBs)</small><b>' + done + '</b></div></div>';
            if (!L.length) { return h + '<p class="nt">Nothing is waiting on ' + SH[i] + '.</p>'; }
            h += '<table><thead><tr><th>UB#</th><th>Agent</th><th>Pax</th><th>Departure</th><th>Waiting since</th><th>Line</th><th>What is missing</th><th></th></tr></thead><tbody>';
            L.forEach(function (x) {
                var st = (i === 2 && x.blockedDocs) ? 3 : x.lines[i];
                var href = i === 3 ? '#CPackageBooking/review/id=' + x.id : '#CPackageBooking/dept/id=' + x.id + '&line=' + i;
                h += '<tr class="r"><td><a class="ub" href="#CPackageBooking/review/id=' + x.id + '">UB# ' + e(x.name) + '</a></td><td>' + e(x.agent) + '</td><td>' + x.pax + '</td><td>' + me.day(x.depart) + '</td><td>' + me.ago(x.since) + '</td><td><span class="pl s' + st + '">' + (st === 3 ? 'Blocked' : LB[st]) + '</span></td><td>' + e((x.wait && x.wait[i]) || '') + '</td><td><a class="go" href="' + href + '">Open</a></td></tr>';
            });
            return h + '</tbody></table><p class="nt">Nearest departure first. This list refreshes by itself every 30 seconds.</p>';
        },

        chart: function () {
            var me = this, r = this.r, e = this.esc.bind(this);
            var h = '<table><thead><tr><th>UB#</th><th>Agent</th><th>Pax</th><th>Departure</th>' + SH.map(function (s) { return '<th class="c">' + s + '</th>'; }).join('') + '<th>Status</th></tr></thead><tbody>';
            r.items.forEach(function (x) {
                h += '<tr class="r"><td><a class="ub" href="#CPackageBooking/review/id=' + x.id + '">UB# ' + e(x.name) + '</a></td><td>' + e(x.agent) + '</td><td>' + x.pax + '</td><td>' + me.day(x.depart) + '</td>';
                x.lines.forEach(function (s, i) { var st = (i === 2 && x.blockedDocs && s !== 2) ? 3 : s; h += '<td class="c"><span class="pl s' + st + '">' + (st === 3 ? 'Blocked' : LB[st]) + '</span></td>'; });
                h += '<td>' + e(x.flow) + '</td></tr>';
            });
            if (!r.items.length) { h += '<tr><td colspan="12">No open UBs.</td></tr>'; }
            return h + '</tbody></table><p class="nt">One chart for everyone: each UB with the state of all seven department lines. Click a UB# for its full history.</p>';
        }
    });
});
