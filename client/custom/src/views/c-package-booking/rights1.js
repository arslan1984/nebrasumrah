define('custom:views/c-package-booking/rights1', ['view'], function (Dep) {

    var SHORT = ['Finance', 'Visa', 'Documents', 'Hotels', 'Tickets', 'Transport', 'Operations'];

    return Dep.extend({

        templateContent: '<div class="hk-rtw"></div>',

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },

        css: function () {
            if ($('#hk-rt-css').length) { return; }
            $('head').append('<style id="hk-rt-css">' +
                '.hk-rtw{max-width:1100px;margin:0 auto;padding:6px 0 30px;font-size:13px;color:#0b2a5b}' +
                '.hk-rt .bar{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#f3d98b;border-radius:10px 10px 0 0;padding:12px 18px;font-weight:700;border-bottom:4px solid #d9b25f}' +
                '.hk-rt .bd{background:#fff;border:1px solid #e3cf9a;border-top:0;border-radius:0 0 10px 10px;padding:14px 18px;overflow-x:auto}' +
                '.hk-rt table{width:100%;border-collapse:collapse}.hk-rt th{background:#fdf3d8;color:#0b2a5b;font-size:12px;padding:9px 8px;text-align:center;border-bottom:1px solid #e3cf9a}' +
                '.hk-rt th:first-child,.hk-rt td:first-child{text-align:left}.hk-rt td{padding:9px 8px;border-bottom:1px solid #f1ead6;text-align:center}' +
                '.hk-rt .chip{display:inline-block;border-radius:12px;padding:3px 12px;font-weight:700;font-size:12px;cursor:pointer;min-width:44px}.hk-rt .chip.y{background:#dcfce7;color:#166534}.hk-rt .chip.n{background:#eef2f7;color:#64748b}.hk-rt .chip.all{background:#fff3cd;color:#8a5a00;cursor:default}' +
                '.hk-rt a.back{color:#0b2a5b;font-weight:700;text-decoration:none}.hk-rt .nb{margin-top:10px;border:1px dashed #c9a646;border-radius:8px;padding:10px 12px;background:#fffaf0}' +
                '</style>');
        },

        afterRender: function () {
            this.css();
            this.load();
        },

        load: function () {
            var me = this;
            Espo.Ajax.getRequest('CPackageBooking/action/staffRights').then(function (r) { me.data = r; me.draw(); }).catch(function (x) {
                if (x) { x.errorIsHandled = true; }
                me.$el.find('.hk-rtw').html('<div class="hk-rt"><div class="bd">Only the admin can open this screen. <a class="back" href="#CPackageBooking">Back to Package Bookings</a></div></div>');
            });
        },

        draw: function () {
            var me = this, d = this.data, e = this.esc.bind(this);
            var h = '<div class="hk-rt"><div style="margin-bottom:8px"><a class="back" href="#CPackageBooking"><i class="fas fa-arrow-left"></i> Package Bookings</a></div><div class="bar"><span>Staff rights</span><span style="font-weight:400">signed in as admin</span></div><div class="bd"><table><tr><th>User</th><th>Confirm for Travelling</th>' + SHORT.map(function (n) { return '<th>' + n + '</th>'; }).join('') + '</tr>';
            d.users.forEach(function (u) {
                h += '<tr><td><b>' + e(u.name || u.userName) + '</b><br><small style="color:#64748b">' + (u.admin ? 'Admin' : 'Staff') + ' · ' + e(u.userName) + '</small></td>';
                if (u.admin) {
                    h += '<td colspan="8"><span class="chip all">All rights as admin</span></td></tr>';
                    return;
                }
                h += '<td><span class="chip ' + (u.confirm ? 'y' : 'n') + '" data-u="' + u.id + '" data-w="confirm">' + (u.confirm ? 'YES' : 'NO') + '</span></td>';
                d.keys.forEach(function (k) { var on = u.depts.indexOf(k) >= 0; h += '<td><span class="chip ' + (on ? 'y' : 'n') + '" data-u="' + u.id + '" data-w="dept" data-k="' + k + '">' + (on ? 'YES' : 'NO') + '</span></td>'; });
                h += '</tr>';
            });
            h += '</table><div class="nb">Click YES or NO to switch it. A staff user changes only the department lines marked YES for him. The admin can change every line. Every user with a line or the confirm right is told when a booking is submitted or a line changes.</div></div></div>';
            this.$el.find('.hk-rtw').html(h);
            this.$el.find('.chip[data-u]').on('click', function () {
                var $c = $(this), u = d.users.filter(function (x) { return x.id === $c.attr('data-u'); })[0], w = $c.attr('data-w'), k = $c.attr('data-k');
                var on = w === 'confirm' ? !u.confirm : u.depts.indexOf(k) < 0;
                Espo.Ajax.postRequest('CPackageBooking/action/setRight', {userId: u.id, what: w, key: k, on: on}).then(function () {
                    if (w === 'confirm') { u.confirm = on; } else { u.depts = on ? u.depts.concat([k]) : u.depts.filter(function (x) { return x !== k; }); }
                    me.draw();
                });
            });
        }
    });
});
