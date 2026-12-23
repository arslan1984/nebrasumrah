define('custom:views/c-package-booking/track1', ['view'], function (Dep) {

    var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var LAB = {done: 'DONE', prog: 'IN PROGRESS', wait: 'WAITING', act: 'ACTION NEEDED'};

    return Dep.extend({

        templateContent: '<div class="hk-trk"></div>',

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },

        niceDate: function (s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? (m[3] + ' ' + MN[+m[2] - 1] + ' ' + m[1]) : ''; },

        css: function () {
            if ($('#hk-trk-css').length) { return; }
            $('head').append('<style id="hk-trk-css">' +
                '.hk-trk{max-width:1200px;margin:0 auto;padding:6px 0 30px;font-size:13px;color:#0b2a5b}' +
                '.hk-trk .hd{background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#f3d98b;border-radius:10px 10px 0 0;padding:12px 16px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;font-weight:700}' +
                '.hk-trk .hd small{font-weight:400;color:#fff}.hk-trk .bd{background:#fff;border:1px solid #e3cf9a;border-top:0;border-radius:0 0 10px 10px;padding:14px 16px}' +
                '.hk-trk .bar{height:8px;background:#eee4c8;border-radius:6px;overflow:hidden;margin:6px 0 14px}.hk-trk .bar i{display:block;height:100%;background:#d9b25f;transition:width .4s}' +
                '.hk-trk .steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}' +
                '.hk-trk .s{border:1px solid #ece2c2;border-radius:8px;padding:10px;background:#fffdf6}.hk-trk .s b{display:block}.hk-trk .s span{display:inline-block;margin-top:6px;border-radius:12px;padding:2px 10px;font-size:11px;font-weight:700}' +
                '.hk-trk .s.done{background:#f3fbf5;border-color:#bfe5c9}.hk-trk .s.done span{background:#dcfce7;color:#166534}.hk-trk .s.wait span{background:#eceff3;color:#64748b}' +
                '.hk-trk .s.prog{border-color:#d9b25f}.hk-trk .s.prog span{background:#e0e7ff;color:#1e3a8a}.hk-trk .s.act{background:#fffaf0;border-color:#d9b25f}.hk-trk .s.act span{background:#fef3c7;color:#b45309}' +
                '.hk-trk .s p{margin:6px 0 0;font-size:12px;color:#475569}' +
                '.hk-trk .act{margin-top:12px;border:1px dashed #d9b25f;background:#fffaf0;border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}' +
                '.hk-trk .btn2{background:#0b2a5b;color:#f3d98b;border-radius:8px;padding:8px 16px;font-weight:700;text-decoration:none}.hk-trk a.back{color:#0b2a5b;font-weight:700;text-decoration:none}' +
                '</style>');
        },

        afterRender: function () {
            var me = this;
            this.css();
            this.load();
            this.timer = setInterval(function () { if (!$('.hk-trk').length) { clearInterval(me.timer); return; } me.load(true); }, 30000);
        },

        onRemove: function () { clearInterval(this.timer); },

        load: function (quiet) {
            var me = this;
            Espo.Ajax.getRequest('CPackageBooking/action/track', {id: this.options.id}).then(function (r) { me.r = r; me.draw(); }).catch(function (x) {
                if (x) { x.errorIsHandled = true; }
                if (!quiet) { me.$el.find('.hk-trk').html('<div class="bd" style="border-radius:10px">This booking cannot be tracked. <a class="back" href="#CPackageBooking">Back to bookings</a></div>'); }
            });
        },

        draw: function () {
            var r = this.r, e = this.esc.bind(this), me = this;
            var h = '<div style="margin-bottom:8px"><a class="back" href="#CPackageBooking"><i class="fas fa-arrow-left"></i> My bookings</a></div>';
            h += '<div class="hd"><span>UB# ' + e(r.name) + (r.package ? ' &middot; ' + e(r.package) : '') + '</span><small>' + (r.depart ? 'Departs ' + e(this.niceDate(r.depart)) : '') + (r.route ? ' &middot; ' + e(r.route) : '') + ' &middot; ' + r.pax + ' passenger' + (r.pax === 1 ? '' : 's') + '</small></div><div class="bd">';
            h += '<b>' + r.done + ' of ' + r.total + ' steps done</b><div class="bar"><i style="width:' + Math.round(r.done * 100 / r.total) + '%"></i></div><div class="steps">';
            r.steps.forEach(function (s) { h += '<div class="s ' + s.st + '"><b>' + e(s.name) + '</b><span>' + LAB[s.st] + '</span><p>' + e(s.text) + '</p></div>'; });
            h += '</div>';
            if (r.action) { h += '<div class="act"><span><b>Please send the corrected details.</b> The booking continues as soon as you send them.</span><a class="btn2" href="#CPackageBooking/confirm/id=' + e(r.id) + '">Send correction</a></div>'; }
            if (r.voucherNo) { h += '<div class="act"><span><b>Travel voucher ' + e(r.voucherNo) + ' is ready.</b></span><a class="btn2" href="#CPackageBooking/receipt/id=' + e(r.id) + '">Open voucher</a></div>'; }
            h += '</div>';
            this.$el.find('.hk-trk').html(h);
        }
    });
});
