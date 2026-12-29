/* HKGR318: marks bookings that use the rates locked on the day of a group hold (strip, lock tag, invoice footer). */
define('custom:hk-grlock', ['custom:views/c-package-booking/tba1', 'custom:hk-pax3'], function (T, X) {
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
    /* HKHO337: the hotel packages locked for a hold: hotel names, Sharing / Quad / Triple / Double, the rates held on the day. With pick() a rate is a button that chooses that hotel and room. */
    var hotels = function (c) {
        var rooms = ['Sharing', 'Quad', 'Triple', 'Double'], n = function (v) { v = parseFloat(v); return v > 0 ? v.toLocaleString('en-US') : ''; };
        var th = 'style="background:#0b2a5b;color:#f3d98b;text-align:left;padding:10px 14px;font-size:12px;letter-spacing:.8px;white-space:nowrap;position:sticky;top:0"', td = 'style="padding:10px 14px;vertical-align:middle;border-bottom:1px solid #eadfc2"';
        var rows = (c.opts || []).map(function (o) {
            var rt = o.rates || {}, ok = c.pick && (!c.allowed || c.allowed(o)), cells = rooms.map(function (r) {
                var v = n(rt['adult' + r]); if (!v) { return '<td ' + td + '>-</td>'; }
                var on = String(c.selId) === String(o.id) && c.selRoom === r;
                return '<td ' + td + '>' + (ok ? '<button type="button" data-o="' + esc(o.id) + '" data-r="' + r + '" style="cursor:pointer;border-radius:8px;padding:7px 16px;font-size:15px;white-space:nowrap;font-weight:700;border:1.5px solid #d9b25f;background:' + (on ? 'linear-gradient(135deg,#d9b25f,#f3d98b)' : '#fff') + ';color:#0b2a5b">' + v + '</button>' : v) + '</td>';
            }).join('');
            return '<tr' + (c.pick && !ok ? ' style="opacity:.5"' : '') + '><td ' + td + '>' + esc(o.mk) + (o.mkN ? ' &middot; ' + o.mkN + ' n' : '') + (o.mk2 ? ' + ' + esc(o.mk2) + (o.mk2N ? ' &middot; ' + o.mk2N + ' n' : '') : '') + '</td><td ' + td + '>' + esc(o.md) + (o.mdN ? ' &middot; ' + o.mdN + ' n' : '') + '</td>' + cells + '</tr>';
        }).join('');
        X.css();
        X.modal('<h3>Hotel packages locked for UR ' + esc(c.name) + '</h3><p style="margin:0 0 8px;color:#64748b;font-size:13px">Locked ' + esc(fd(c.lock)) + '. Rates are per adult.' + (c.pick ? ' Click a rate to choose that hotel and room type.' : '') + '</p><div style="max-height:62vh;overflow:auto"><table style="width:100%;border-collapse:collapse;font-size:14.5px;line-height:1.4"><tr><th ' + th + '>MAKKAH HOTEL</th><th ' + th + '>MADINAH HOTEL</th>' + rooms.map(function (r) { return '<th ' + th + '>' + r.toUpperCase() + '</th>'; }).join('') + '</tr>' + rows + '</table></div><div class="hkp-act">' + (c.pdf ? '<button class="hkp-g" data-pdf>View package PDF</button>' : '') + '<button class="hkp-b" data-c>Close</button></div>', function ($o, close) {
            $o.find('.hkp-box').css({maxWidth: '1180px', width: '96vw', padding: '24px 30px'}); /* HKHO338 */
            $o.find('[data-c]').on('click', function () { close(); });
            $o.find('[data-pdf]').on('click', function () { if (window.HKVIEWPDF) { window.HKVIEWPDF(c.pdf, 'Package held \u00b7 UR ' + c.name); } });
            $o.find('[data-o]').on('click', function () { var id = String($(this).data('o')), r = String($(this).data('r')); close(); c.pick(id, r); });
        });
    };
    return {
        hotels: hotels,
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

// HKHO337

// HKHO338
