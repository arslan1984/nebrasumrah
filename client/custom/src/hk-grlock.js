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
    var hotels = function (c) { /* HKHO350 */
        var rooms = ['Sharing', 'Quad', 'Triple', 'Double'], n = function (v) { v = parseFloat(v); return v > 0 ? v.toLocaleString('en-US') : ''; }, dist = {};
        var GRID = 'display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1.15fr) repeat(4,104px);gap:8px;align-items:center';
        var chip = function (t) { t = String(t || '').trim(); return t ? '<span style="display:inline-block;background:#e3ebf7;color:#16438c;border-radius:10px;padding:2px 10px;font-size:11px;font-weight:700;letter-spacing:.4px">' + esc(t.toUpperCase()) + '</span>' : ''; };
        var hcell = function (name, nights, d, ic, col) { return '<div style="display:flex;align-items:center;gap:10px;min-width:0"><i class="fas ' + ic + '" style="font-size:22px;color:' + col + ';width:26px;text-align:center;flex:none"></i><div style="min-width:0"><div style="font-weight:700;font-size:13px;line-height:1.25;color:#0b2a5b">' + esc(name) + '</div><div style="margin-top:4px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">' + chip(d) + (parseInt(nights, 10) ? '<span style="font-size:11.5px;font-weight:700;color:#475569">' + parseInt(nights, 10) + ' NIGHTS</span>' : '') + '</div></div></div>'; };
        var hd = function (t) { return '<div style="background:#0b2a5b;color:#f3d98b;text-align:center;padding:11px 8px;font-size:12px;font-weight:800;letter-spacing:.8px;border-radius:6px">' + t + '</div>'; };
        var draw = function () {
            var rows = (c.opts || []).map(function (o) {
                var rt = o.rates || {}, ok = c.pick && (!c.allowed || c.allowed(o)), d = dist[o.id] || {};
                var cells = rooms.map(function (r) {
                    var v = n(rt['adult' + r]); if (!v) { return '<div style="text-align:center;color:#94a3b8">-</div>'; }
                    var on = String(c.selId) === String(o.id) && c.selRoom === r, st = 'display:block;width:100%;box-sizing:border-box;text-align:center;border-radius:8px;padding:10px 4px;font-weight:800;font-size:14px;border:1.5px solid ' + (on ? '#b8862d' : '#0b2a5b') + ';background:' + (on ? 'linear-gradient(135deg,#d9b25f,#f3d98b)' : 'linear-gradient(135deg,#0b2a5b,#16438c)') + ';color:' + (on ? '#0b2a5b' : '#fff');
                    return ok ? '<button type="button" data-o="' + esc(o.id) + '" data-r="' + r + '" style="cursor:pointer;' + st + '">' + v + '</button>' : '<div style="' + st + '">' + v + '</div>';
                }).join('');
                return '<div style="' + GRID + ';background:#f1f5fb;border-radius:10px;padding:8px 10px;margin-bottom:8px' + (c.pick && !ok ? ';opacity:.5' : '') + '"><div>' + hcell(o.mk, o.mkN, d.mk, 'fa-kaaba', '#111827') + (o.mk2 ? '<div style="margin-top:8px">' + hcell(o.mk2, o.mk2N, '', 'fa-kaaba', '#111827') + '</div>' : '') + '</div>' + hcell(o.md, o.mdN, d.md, 'fa-mosque', '#2e9e4f') + cells + '</div>';
            }).join('');
            var rt0 = ((c.opts || [])[0] || {}).rates || {}, inf = n(rt0.infant);
            X.css();
            X.modal('<h3>Hotel packages locked for UR ' + esc(c.name) + '</h3><p style="margin:0 0 8px;color:#64748b;font-size:13px">Locked ' + esc(fd(c.lock)) + '. Per person price (includes Visa, Ticket, Accommodation &amp; Transport).' + (inf ? ' Infant: ' + inf + '.' : '') + (c.pick ? ' Click a rate to choose that hotel and room type.' : '') + '</p><div style="max-height:62vh;overflow:auto;padding-right:4px"><div style="' + GRID + ';margin-bottom:8px;position:sticky;top:0;z-index:2;background:#fff;padding-bottom:2px">' + hd('MAKKAH HOTEL') + hd('MADINAH HOTEL') + rooms.map(function (r) { return hd(r.toUpperCase()); }).join('') + '</div>' + rows + '</div><div class="hkp-act">' + (c.pdf ? '<button class="hkp-g" data-pdf>View package PDF</button>' : '') + '<button class="hkp-b" data-c>Close</button></div>', function ($o, close) {
                $o.find('.hkp-box').css({maxWidth: '1180px', width: '96vw', padding: '24px 30px'});
                $o.find('[data-c]').on('click', function () { close(); });
                $o.find('[data-pdf]').on('click', function () { if (window.HKVIEWPDF) { window.HKVIEWPDF(c.pdf, 'Package held \u00b7 UR ' + c.name); } });
                $o.find('[data-o]').on('click', function () { var id = String($(this).data('o')), r = String($(this).data('r')); close(); c.pick(id, r); });
            });
        };
        /* the distance chips (SHUTTLE, 1,200 M ...) belong to the package, so they are read once, then the pop-up opens */
        var ids = (c.opts || []).map(function (o) { return o.id; }).filter(Boolean);
        if (!ids.length) { draw(); return; }
        Espo.Ajax.getRequest('CPackage', {select: 'makkahDistance,madinahDistance', maxSize: 200, where: [{type: 'in', attribute: 'id', value: ids}]}).then(function (r) {
            (r.list || []).forEach(function (p) { dist[p.id] = {mk: p.makkahDistance, md: p.madinahDistance}; }); draw();
        }, function (x) { if (x) { x.errorIsHandled = true; } draw(); });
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

// HKHO350
