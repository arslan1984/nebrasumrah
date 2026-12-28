/* HKGR318: marks bookings that use the rates locked on the day of a group hold (strip, lock tag, invoice footer). */
define('custom:hk-grlock', ['custom:views/c-package-booking/tba1'], function () {
    var esc = function (t) { return $('<div>').text(t == null ? '' : String(t)).html(); };
    var fd = function (iso) {
        if (!iso) { return '-'; }
        var d = new Date(String(iso).replace(' ', 'T') + 'Z'), f = function (o) { return d.toLocaleString('en-GB', Object.assign({timeZone: 'Asia/Karachi'}, o)); };
        return f({weekday: 'long'}) + ' | ' + f({day: 'numeric', month: 'long', year: 'numeric'});
    };
    var strip = function (name, iso, extra, pdf) {
        return '<div class="hk-grstrip" style="background:linear-gradient(135deg,#0b2a5b,#16438c);border:1.5px solid #d9b25f;border-radius:10px;padding:9px 16px;color:#f3d98b;font-weight:700;margin:0 0 10px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">' +
            '<span>&#128274; HELD RATES &middot; locked ' + esc(fd(iso)) + ' &middot; from hold UR ' + esc(name) + (extra ? ' &middot; ' + extra : '') + '</span>' +
            (pdf ? '<span data-grpdf="' + esc(pdf) + '" style="cursor:pointer;font-weight:600;color:#fff;font-size:13px"><i class="fas fa-eye"></i> View package as held</span>' : '') + '</div>';
    };
    return {
        fd: fd,
        strip: strip,
        /* a batch booked from a group hold: show the strip and, on the invoice, the footer line */
        mark: function ($root, b, o) {
            o = o || {};
            if (!b || b.tba || !b.tbaLineOf) { return; }
            Espo.Ajax.getRequest('CPackageBooking/' + b.tbaLineOf).then(function (p) {
                $root.find('.hk-grstrip, .hk-grfoot').remove();
                var el = $(strip(p.name, p.createdAt, '', p.tbaProofId || p.tbaPdf)), at = o.before ? $root.find(o.before).first() : $root.find('h4').first();
                if (at.length) { if (o.before) { at.before(el); } else { at.after(el); } } else { $root.prepend(el); }
                el.find('[data-grpdf]').on('click', function () {
                    if (window.HKVIEWPDF) { window.HKVIEWPDF($(this).attr('data-grpdf'), 'Package held \u00b7 UR ' + p.name); }
                });
                if (o.footer) {
                    $root.find('.hk-rc').first().append('<div class="hk-grfoot" style="margin:12px 0 0;padding:9px 12px;background:#fff4d6;border:1px solid #d9b25f;border-radius:8px;color:#7a5200;font-weight:700;font-size:13px">Rates locked on ' + esc(fd(p.createdAt)) + ' under group hold UR ' + esc(p.name) + '. These are not the current package rates.</div>');
                }
            }, function () {});
        }
    };
});
