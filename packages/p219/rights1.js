define('custom:views/c-package-booking/rights1', ['view'], function (Dep) {

    var SHORT = ['Finance', 'Visa', 'Passports', 'Hotel', 'Flight', 'Transport', 'Final ops'];
    var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    return Dep.extend({

        templateContent: '<div class="hk-rtw"></div>',

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },

        stamp: function (s) { var m = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})/.exec(s || ''); if (!m) { return ''; } var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) + 5 * 3600000); return ('0' + d.getUTCDate()).slice(-2) + ' ' + MN[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ', ' + ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); },

        css: function () {
            if ($('#hk-rt-css2').length) { return; }
            $('head').append('<style id="hk-rt-css2">' +
                '.hk-rtw{max-width:1200px;margin:0 auto;padding:6px 0 30px;font-size:13px;color:#0b2a5b}' +
                '.hk-rt .bar{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#f3d98b;border-radius:10px 10px 0 0;padding:10px 16px;font-weight:700}' +
                '.hk-rt .bd{background:#fff;border:1px solid #e3cf9a;border-top:0;border-radius:0 0 10px 10px;padding:12px 16px;overflow-x:auto;margin-bottom:12px}' +
                '.hk-rt table{width:100%;border-collapse:collapse}.hk-rt th{background:#fdf3d8;color:#0b2a5b;font-size:12px;padding:9px 8px;text-align:center;border-bottom:1px solid #e3cf9a}' +
                '.hk-rt th:first-child,.hk-rt td:first-child{text-align:left}.hk-rt td{padding:8px;border-bottom:1px solid #f1ead6;text-align:center}' +
                '.hk-rt .chip{display:inline-block;border-radius:12px;padding:3px 12px;font-weight:700;font-size:12px;cursor:pointer;min-width:46px}.hk-rt .chip.y{background:#dcfce7;color:#166534}.hk-rt .chip.n{background:#eceff3;color:#556}.hk-rt .chip.lk{background:#f5f5f5;color:#aaa;cursor:not-allowed;border:1px dashed #ccc}' +
                '.hk-rt .ind{padding-left:24px!important}.hk-rt a.back{color:#0b2a5b;font-weight:700;text-decoration:none}.hk-rt .nb{margin-top:10px;border:1px dashed #c9a646;border-radius:8px;padding:9px 12px;background:#fffaf0;font-size:12px}' +
                '.hk-rt td.l{text-align:left}.hk-rt small{color:#64748b}' +
                '</style>');
        },

        afterRender: function () { this.css(); this.load(); },

        load: function () {
            var me = this;
            Promise.all([Espo.Ajax.getRequest('CPackageBooking/action/staffRights'), Espo.Ajax.getRequest('CPackageBooking/action/rightsLog')]).then(function (r) { me.data = r[0]; me.log = r[1].log || []; me.draw(); }).catch(function (x) {
                if (x) { x.errorIsHandled = true; }
                me.$el.find('.hk-rtw').html('<div class="hk-rt"><div class="bd">Only the admin or a sub admin can open this screen. <a class="back" href="#CPackageBooking/queue">Back to the queue</a></div></div>');
            });
        },

        draw: function () {
            var me = this, d = this.data, e = this.esc.bind(this), adm = d.isAdmin, cap = d.ceiling || {depts: [], confirm: false};
            var byId = {}; d.users.forEach(function (u) { byId[u.id] = u; });
            /* order: admin first, then every sub admin followed by his own staff */
            var rows = [];
            if (adm) {
                d.users.filter(function (u) { return !byId[u.boss] || u.admin; }).forEach(function (u) { rows.push([u, 0]); d.users.filter(function (s) { return s.boss === u.id && !s.admin; }).forEach(function (s) { rows.push([s, 1]); }); });
            } else {
                d.users.forEach(function (u) { rows.push([u, 1]); });
            }
            var h = '<div class="hk-rt"><div style="margin-bottom:8px"><a class="back" href="#CPackageBooking/queue"><i class="fas fa-arrow-left"></i> Department Queue</a></div>';
            h += '<div class="bar"><span>' + (adm ? 'Staff rights · all offices' : 'My staff rights · ' + e(d.office)) + '</span><span style="font-weight:400">' + (adm ? 'signed in as admin' : 'only my own staff are listed') + '</span></div><div class="bd"><table><tr><th>Person</th><th>Confirm for Travelling</th>' + SHORT.map(function (n) { return '<th>' + n + '</th>'; }).join('') + '</tr>';
            rows.forEach(function (r) {
                var u = r[0], ind = r[1], boss = byId[u.boss], bcap = (boss && u.level === 'Office Staff') ? {depts: boss.depts, confirm: boss.confirm} : null;
                if (!adm) { bcap = cap; }
                h += '<tr><td class="l' + (ind ? ' ind' : '') + '"><b>' + e(u.name || u.userName) + '</b><br><small>' + e(u.admin ? 'Admin' : u.level) + ' · ' + e(u.userName) + '</small></td>';
                if (u.admin) { h += '<td colspan="8">All rights as admin</td></tr>'; return; }
                var chip = function (on, lock, w, k) { return '<td><span class="chip ' + (lock ? 'lk' : on ? 'y' : 'n') + '"' + (lock ? ' title="Not given to the office by the admin"' : ' data-u="' + u.id + '" data-w="' + w + '"' + (k ? ' data-k="' + k + '"' : '')) + '>' + (lock ? '&#128274;' : on ? 'YES' : 'NO') + '</span></td>'; };
                h += chip(u.confirm, bcap && !bcap.confirm && !u.confirm, 'confirm');
                d.keys.forEach(function (k) { var on = u.depts.indexOf(k) >= 0; h += chip(on, bcap && bcap.depts.indexOf(k) < 0 && !on, 'dept', k); });
                h += '</tr>';
            });
            h += '</table><div class="nb">' + (adm ? 'A sub admin row is the ceiling for his office. His staff rows can use only what he holds; taking a line from a sub admin takes it from his staff too.' : 'You can switch a line on only if the admin gave it to you. A padlock means it is not available to your office. Every change is saved at once and written to the log below.') + '</div></div>';
            h += '<div class="bar"><span>Rights log</span><span style="font-weight:400">' + (adm ? 'all offices' : 'only you and the admin can see this') + '</span></div><div class="bd"><table><tr><th>When</th><th>Changed by</th><th>Staff member</th><th class="l">Change</th></tr>';
            if (!me.log.length) { h += '<tr><td colspan="4">No changes yet.</td></tr>'; }
            me.log.forEach(function (l) { h += '<tr><td>' + me.stamp(l.at) + '</td><td>' + e(l.actor) + '</td><td>' + e(l.target) + '</td><td class="l">' + e(l.text) + '</td></tr>'; });
            h += '</table></div></div>';
            this.$el.find('.hk-rtw').html(h);
            this.$el.find('.chip[data-u]').on('click', function () {
                if (me.busy) { return; }
                var $c = $(this), u = d.users.filter(function (x) { return x.id === $c.attr('data-u'); })[0], w = $c.attr('data-w'), k = $c.attr('data-k');
                var on = w === 'confirm' ? !u.confirm : u.depts.indexOf(k) < 0;
                me.busy = true;
                Espo.Ajax.postRequest('CPackageBooking/action/setRight', {userId: u.id, what: w, key: k, on: on}).then(function () { me.busy = false; me.load(); }).catch(function () { me.busy = false; me.load(); });
            });
        }
    });
});
