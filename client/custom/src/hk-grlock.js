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
            '<span>&#128274; HOLD RATES &middot; locked ' + esc(fd(iso)) + ' &middot; from hold UR ' + esc(name) + (extra ? ' &middot; ' + extra : '') + '</span>' +
            (pdf ? '<span data-grpdf="' + esc(pdf) + '" style="cursor:pointer;font-weight:600;color:#fff;font-size:13px"><i class="fas fa-eye"></i> View Package On Hold</span>' : '') + '</div>';
    };
    /* HKHO337: the hotel packages locked for a hold: hotel names, Sharing / Quad / Triple / Double, the rates held on the day. With pick() a rate is a button that chooses that hotel and room. */
    var hotels = function (c) { /* HKHO353 */
        var rooms = ['Sharing', 'Quad', 'Triple', 'Double'], n = function (v) { v = parseFloat(v); return v > 0 ? Math.round(v).toLocaleString('en-US') : ''; }, info = {}, fake = {esc: esc};
        var run = function (Live) {
            Live.prototype.css.call(fake); Live.prototype.hmCss.call(fake); X.css(); /* the live package screen's own styles and hotel cells */
            if (c.pick && !c.allowed && c.ownId) {
                c.allowed = function (o, d) { var own = info[c.ownId] || {}; return String(o.id) === String(c.ownId) || (!!own.umrahKey && !!(d || {}).umrahKey) || ((d || {}).status === 'Opened' && (parseInt((d || {}).seatsLeft, 10) || 0) >= (c.need || 1)); };
            }
            /* HKSO355: same order as the live package screen: Makkah hotels together, cheapest hotel first; inside a Makkah hotel the cheapest Madinah hotel first */
            var pr = function (o) { var r = o.rates || {}, v = [r.adultSharing, r.adultDouble, r.adultTriple, r.adultQuad].map(function (x) { return parseFloat(x) || 0; }).filter(function (x) { return x > 0; }); return v.length ? ((parseFloat(r.adultSharing) || 0) > 0 ? parseFloat(r.adultSharing) : Math.min.apply(null, v)) : 1e12; }, ky = function (o) { return String(o.mk || '').toUpperCase().replace(/\s+/g, ' ').trim(); }, low = {};
            c.opts = (c.opts || []).slice(); c.opts.forEach(function (o) { var k = ky(o); low[k] = Math.min(low[k] === undefined ? 1e12 : low[k], pr(o)); });
            c.opts.sort(function (x, y) { var kx = ky(x), kz = ky(y); if (kx !== kz) { return low[kx] - low[kz] || (kx < kz ? -1 : 1); } return pr(x) - pr(y) || (String(x.md) < String(y.md) ? -1 : 1); });
            var rows = (c.opts || []).map(function (o) {
                var anyB = false, mine = !!c.selId && String(c.selId) === String(o.id), d = info[o.id] || {}, ok = !c.pick || !c.allowed || c.allowed(o, d), rt = o.rates || {};
                var hk = Live.prototype.hcell.call(fake, o.mk, o.mk2, (parseInt(o.mkN, 10) || 0) + (parseInt(o.mk2N, 10) || 0), 'mk', d.makkahDistance);
                var hd = Live.prototype.hcell.call(fake, o.md, '', parseInt(o.mdN, 10) || 0, 'md', d.madinahDistance);
                var cells = rooms.map(function (r) {
                    var v = n(rt['adult' + r]); if (!v) { return '<td class="p">-</td>'; }
                    var on = c.selId && String(c.selId) === String(o.id) && c.selRoom === r, bn = (c.booked || {})[String(o.id) + '|' + r] || 0;
                    if (bn) { anyB = true; }
                    return '<td class="p"><button type="button" class="bk pbk' + ((on || bn) ? ' sel' : '') + ((on && r === 'Sharing' && c.selQuint) ? ' qn' : '') + (bn ? ' bkd' : '') + (c.pick && ok ? '' : ' ro') + '" data-b="' + esc(o.id) + '" data-room="' + r + '"' + (bn ? ' title="' + bn + ' booked from this hold"' : '') + '><b>' + v + '</b>' + (bn ? '<small>' + bn + ' booked</small>' : '') + ((on && r === 'Sharing' && c.selQuint) ? '<small class="qs">Quint Separate Room</small>' : '') + '</button></td>'; /* HKQV456 */
                }).join('');
                return '<tr class="' + (c.pick && !ok ? 'hko' : '') + ((anyB || mine) ? ' hkb' : '') + '" data-dk="' + (/MARKAZIA/i.test(o.md || '') ? 1 : 0) + '"><td class="hn hb1">' + hk + (anyB ? '<span class="hkbt">BOOKED</span>' : (mine ? '<span class="hkbt">This Booking</span>' + (c.selQuint ? '<span class="hkbt hkq">Quint Separate Room</span>' : '') : '')) + '</td><td class="hn">' + hd + '</td>' + cells + '</tr>';
            }).join('');
            var nm = {}; (c.opts || []).forEach(function (o) { nm[String(o.id)] = String(o.mk || '') + (o.md ? ' / ' + o.md : ''); });
            var blist = (c.bookedList || []).length ? '<div class="hkbl"><b>Booked from this hold</b>' + c.bookedList.map(function (z) { return '<div><span>' + esc(nm[z.pid] || 'Package') + ' \u00b7 ' + esc(z.room) + ' \u00b7 ' + z.seats + ' seat' + (z.seats === 1 ? '' : 's') + '</span><span>' + esc(z.num) + ' <i class="hkbs">' + esc(String(z.status).toUpperCase()) + '</i></span></div>'; }).join('') + '</div>' : '';
            var inf = n(((c.opts || [])[0] || {}).rates && ((c.opts || [])[0] || {}).rates.infant), many = (c.opts || []).length > 5;
            var f1 = '<div class="hkf2" data-side="mk"><button class="on" data-f="all">All hotels</button><button data-f="750">Up to 750 M</button><button data-f="1200">Up to 1,200 M</button><button data-f="sh">Shuttle</button></div>', f2 = '<div class="hkf2" data-side="md"><button class="on" data-f="all">All hotels</button><button data-f="mz">Markazia</button><button data-f="650">Up to 650 M</button><button data-f="sh">Shuttle</button></div>';
            $('#hk-pd').remove();
            var $m = $('<div id="hk-pd"><div class="bx"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 6px;flex-wrap:wrap"><h3 style="margin:0;color:#0b2a5b;font-size:20px;font-weight:800">Hotel Packages Locked For UR ' + esc(c.name) + '</h3><div style="display:flex;gap:8px">' + (c.pdf ? '<button type="button" class="hkp-g" data-pdf>View package PDF</button>' : '') + '<button type="button" class="hkp-b" data-c>Close</button></div></div>' +
                '<p style="margin:0 0 4px;color:#64748b;font-size:13px">Locked ' + esc(fd(c.lock)) + '.' + (c.pick ? ' Click a rate to choose that hotel and room type.' : '') + '</p>' +
                '<div class="ps"><span class="t">Per Person Price (Includes Visa, Ticket, Accommodation &amp; Transport)</span><span class="ln"></span>' + (inf ? '<span class="ch">Infant: ' + inf + '</span>' : '') + '</div>' +
                '<table><colgroup><col style="width:32%"><col style="width:32%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:9%"></colgroup><thead><tr><th>MAKKAH HOTEL' + (many ? f1 : '') + '</th><th>MADINAH HOTEL' + (many ? f2 : '') + '</th><th>SHARING</th><th>QUAD</th><th>TRIPLE</th><th>DOUBLE</th></tr></thead><tbody>' + rows + '</tbody></table>' + blist + '</div></div>').appendTo('body');
            $m.find('.hdet').remove();
            $m.find('tbody tr').each(function () { var $r = $(this), a = $r.find('td.hn').eq(0).find('.hd').first().text(), b = $r.find('td.hn').eq(1).find('.hd').first().text(); $r.data({sh: /shuttle/i.test(a) ? 1 : 0, m: parseInt(a.replace(/[^0-9]/g, ''), 10) || 0, dsh: /shuttle/i.test(b) ? 1 : 0, dm: parseInt(b.replace(/[^0-9]/g, ''), 10) || 0}); });
            var flM = 'all', flD = 'all', app = function () {
                $m.find('tbody tr').each(function () {
                    var $r = $(this), mm = +$r.data('m') || 0, sh = +$r.data('sh') || 0, dm = +$r.data('dm') || 0, dsh = +$r.data('dsh') || 0, dk = +$r.data('dk') || 0;
                    var okM = flM === 'all' || (flM === 'sh' && sh) || (flM === '750' && !sh && mm && mm <= 750) || (flM === '1200' && !sh && mm && mm <= 1200);
                    var okD = flD === 'all' || (flD === 'sh' && dsh) || (flD === 'mz' && dk) || (flD === '650' && !dsh && dm && dm <= 650);
                    $r.toggleClass('hkn', !(okM && okD));
                });
            };
            $m.on('click', '.hkf2 button', function () { var sd = String($(this).closest('.hkf2').data('side')), v = String($(this).data('f')); if (sd === 'mk') { flM = v; } else { flD = v; } $(this).siblings().removeClass('on'); $(this).addClass('on'); app(); });
            var prevOv = document.documentElement.style.overflow;
            document.documentElement.style.overflow = 'hidden';
            var closeM = function () { $(document).off('keydown.hkhot'); document.documentElement.style.overflow = prevOv; $m.remove(); };
            $(document).off('keydown.hkhot').on('keydown.hkhot', function (ev) { if (ev.key === 'Escape' && $.contains(document.body, $m[0]) && !$('#hk-pdfv').length) { closeM(); } });
            $m.on('click', function (ev) { if (ev.target === $m[0]) { closeM(); } });
            $m.find('[data-c]').on('click', closeM);
            $m.find('[data-pdf]').on('click', function () { if (window.HKVIEWPDF) { window.HKVIEWPDF(c.pdf, 'Package hold \u00b7 UR ' + c.name); } });
            $m.on('click', '.pbk', function () { if ($(this).hasClass('ro') || !c.pick) { return; } var id = String($(this).data('b')), r = String($(this).data('room')); closeM(); c.pick(id, r); });
            $('#hk-hh3-css').length || $('head').append('<style id="hk-hh3-css">#hk-pd{z-index:20150!important}#hk-pd .bk.bkd{height:auto!important;min-height:44px;padding:4px 0!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;line-height:1.15}#hk-pd .bk.bkd b{position:relative;display:block}#hk-pd .bk small{font-size:11px!important;font-weight:700;color:#0b2a5b;position:relative;margin-top:2px}</style>'); /* HKBF360 */
            $('#hk-qv-css').length || $('head').append('<style id="hk-qv-css">#hk-pd .bk.qn{box-shadow:0 0 0 3px #0b2a5b,0 0 12px rgba(11,42,91,.55)}#hk-pd .bk .qs{display:block;margin-top:2px;padding:1px 8px;border-radius:9px;background:#0b2a5b;color:#f5d98a;font-size:10px;font-weight:800;letter-spacing:.3px;white-space:nowrap}#hk-pd .hkbt.hkq{background:#0b2a5b;color:#f5d98a;margin-left:6px}</style>'); /* HKQV456 */ $('#hk-hh2-css').length || $('head').append('<style id="hk-hh2-css">#hk-pd tr.hkb td{background:#fff8e6}#hk-pd tr.hkb td.hb1{border-left:5px solid #d9b25f}#hk-pd .hkbt{display:inline-block;background:#d9b25f;color:#0b2a5b;font-size:10px;font-weight:700;padding:1px 7px;border-radius:10px;margin-left:6px;vertical-align:middle}#hk-pd .bk small{display:block;font-size:10px;font-weight:700;color:#0b2a5b;position:relative;line-height:1}#hk-pd .hkbl{margin-top:12px;border:1px solid #d9b25f;border-radius:12px;padding:8px 14px;font-size:13px;color:#0b2a5b}#hk-pd .hkbl>div{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px solid #eee3c8}#hk-pd .hkbl>div:last-child{border-bottom:0}#hk-pd .hkbs{font-style:normal;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:#fde7c3;color:#8a5200;margin-left:6px}#hk-pd .bk.sel::after{background:linear-gradient(135deg,#d9b25f,#f3d98b)!important}#hk-pd .bk.sel b{color:#0b2a5b!important}#hk-pd .bk.ro{cursor:default}#hk-pd tr.hko{opacity:.45}#hk-pd .bx{border-radius:16px}</style>');
        };
        /* the distance chips and the seats of each hotel package are read once, then the pop-up opens */
        var ids = (c.opts || []).map(function (o) { return o.id; }).filter(Boolean), go = function () { require(['custom:views/c-package/live9'], run); };
        if (!ids.length) { go(); return; }
        Espo.Ajax.getRequest('CPackage', {select: 'makkahDistance,madinahDistance,seatsLeft,status,umrahKey', maxSize: 200, where: [{type: 'in', attribute: 'id', value: ids}]}).then(function (r) {
            (r.list || []).forEach(function (p) { info[p.id] = p; }); go();
        }, function (x) { if (x) { x.errorIsHandled = true; } go(); });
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
                el.find('[data-grpdf]').on('click', function () { /* HKVH415 */
                    var pdf = $(this).attr('data-grpdf'), r0 = {}, room = '', px = [];
                    try { r0 = JSON.parse(p.tbaRates || '{}') || {}; } catch (x) {}
                    try { px = typeof b.passengers === 'string' ? JSON.parse(b.passengers || '[]') : (b.passengers || []); room = String((px[0] || {}).room || ''); } catch (x) {}
                    if (Array.isArray(r0.opts) && r0.opts.length) { hotels({opts: r0.opts, name: p.name, lock: p.createdAt, pdf: pdf, pick: null, selId: String(b.packageId || ''), selRoom: room, selQuint: px.some(function (z) { return !!(z && z.quint); })}); return; }
                    if (window.HKVIEWPDF) { window.HKVIEWPDF(pdf, 'Package hold \u00b7 UR ' + p.name); }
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

// HKHO353

// HKSO355

// HKBK356

// HKBF360

/* HKPH380 */

/* HKHD409 */
