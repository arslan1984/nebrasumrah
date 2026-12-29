#!/usr/bin/env python3
# p353 (HKHO353): the held-hotels pop-up is the live package hotel list (same icons, distance chips, filters, rate buttons) with the rates locked on the hold day; a rate can be clicked to choose that hotel and room. usage: p353-patch.py <lock|list|reserve> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKHO353' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'lock':
    i = s.find("    var hotels = function (c) { /* HKHO350 */")
    j = s.find("    return {\n        hotels: hotels,")
    if i < 0 or j < 0 or j < i:
        print('ANCHOR hotels function not found'); sys.exit(1)
    NEW = r"""    var hotels = function (c) { /* HKHO353 */
        var rooms = ['Sharing', 'Quad', 'Triple', 'Double'], n = function (v) { v = parseFloat(v); return v > 0 ? Math.round(v).toLocaleString('en-US') : ''; }, info = {}, fake = {esc: esc};
        var run = function (Live) {
            Live.prototype.css.call(fake); Live.prototype.hmCss.call(fake); X.css(); /* the live package screen's own styles and hotel cells */
            if (c.pick && !c.allowed && c.ownId) {
                c.allowed = function (o, d) { var own = info[c.ownId] || {}; return String(o.id) === String(c.ownId) || (!!own.umrahKey && !!(d || {}).umrahKey) || ((d || {}).status === 'Opened' && (parseInt((d || {}).seatsLeft, 10) || 0) >= (c.need || 1)); };
            }
            var rows = (c.opts || []).map(function (o) {
                var d = info[o.id] || {}, ok = !c.pick || !c.allowed || c.allowed(o, d), rt = o.rates || {};
                var hk = Live.prototype.hcell.call(fake, o.mk, o.mk2, (parseInt(o.mkN, 10) || 0) + (parseInt(o.mk2N, 10) || 0), 'mk', d.makkahDistance);
                var hd = Live.prototype.hcell.call(fake, o.md, '', parseInt(o.mdN, 10) || 0, 'md', d.madinahDistance);
                var cells = rooms.map(function (r) {
                    var v = n(rt['adult' + r]); if (!v) { return '<td class="p">-</td>'; }
                    var on = c.selId && String(c.selId) === String(o.id) && c.selRoom === r;
                    return '<td class="p"><button type="button" class="bk pbk' + (on ? ' sel' : '') + (c.pick && ok ? '' : ' ro') + '" data-b="' + esc(o.id) + '" data-room="' + r + '"><b>' + v + '</b></button></td>';
                }).join('');
                return '<tr class="' + (c.pick && !ok ? 'hko' : '') + '" data-dk="' + (/MARKAZIA/i.test(o.md || '') ? 1 : 0) + '"><td class="hn hb1">' + hk + '</td><td class="hn">' + hd + '</td>' + cells + '</tr>';
            }).join('');
            var inf = n(((c.opts || [])[0] || {}).rates && ((c.opts || [])[0] || {}).rates.infant), many = (c.opts || []).length > 5;
            var f1 = '<div class="hkf2" data-side="mk"><button class="on" data-f="all">All hotels</button><button data-f="750">Up to 750 M</button><button data-f="1200">Up to 1,200 M</button><button data-f="sh">Shuttle</button></div>', f2 = '<div class="hkf2" data-side="md"><button class="on" data-f="all">All hotels</button><button data-f="mz">Markazia</button><button data-f="650">Up to 650 M</button><button data-f="sh">Shuttle</button></div>';
            $('#hk-pd').remove();
            var $m = $('<div id="hk-pd"><div class="bx"><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 6px;flex-wrap:wrap"><h3 style="margin:0;color:#0b2a5b;font-size:20px;font-weight:800">Hotel packages locked for UR ' + esc(c.name) + '</h3><div style="display:flex;gap:8px">' + (c.pdf ? '<button type="button" class="hkp-g" data-pdf>View package PDF</button>' : '') + '<button type="button" class="hkp-b" data-c>Close</button></div></div>' +
                '<p style="margin:0 0 4px;color:#64748b;font-size:13px">Locked ' + esc(fd(c.lock)) + '.' + (c.pick ? ' Click a rate to choose that hotel and room type.' : '') + '</p>' +
                '<div class="ps"><span class="t">Per Person Price (Includes Visa, Ticket, Accommodation &amp; Transport)</span><span class="ln"></span>' + (inf ? '<span class="ch">Infant: ' + inf + '</span>' : '') + '</div>' +
                '<table><colgroup><col style="width:32%"><col style="width:32%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:9%"></colgroup><thead><tr><th>MAKKAH HOTEL' + (many ? f1 : '') + '</th><th>MADINAH HOTEL' + (many ? f2 : '') + '</th><th>SHARING</th><th>QUAD</th><th>TRIPLE</th><th>DOUBLE</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>').appendTo('body');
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
            $m.find('[data-pdf]').on('click', function () { if (window.HKVIEWPDF) { window.HKVIEWPDF(c.pdf, 'Package held \u00b7 UR ' + c.name); } });
            $m.on('click', '.pbk', function () { if ($(this).hasClass('ro') || !c.pick) { return; } var id = String($(this).data('b')), r = String($(this).data('room')); closeM(); c.pick(id, r); });
            $('#hk-hh-css').length || $('head').append('<style id="hk-hh-css">#hk-pd .bk.sel::after{background:linear-gradient(135deg,#d9b25f,#f3d98b)!important}#hk-pd .bk.sel b{color:#0b2a5b!important}#hk-pd .bk.ro{cursor:default}#hk-pd tr.hko{opacity:.45}#hk-pd .bx{border-radius:16px}</style>');
        };
        /* the distance chips and the seats of each hotel package are read once, then the pop-up opens */
        var ids = (c.opts || []).map(function (o) { return o.id; }).filter(Boolean), go = function () { require(['custom:views/c-package/live9'], run); };
        if (!ids.length) { go(); return; }
        Espo.Ajax.getRequest('CPackage', {select: 'makkahDistance,madinahDistance,seatsLeft,status,umrahKey', maxSize: 200, where: [{type: 'in', attribute: 'id', value: ids}]}).then(function (r) {
            (r.list || []).forEach(function (p) { info[p.id] = p; }); go();
        }, function (x) { if (x) { x.errorIsHandled = true; } go(); });
    };
"""
    s = s[:i] + NEW + s[j:]
    s += '\n// HKHO353\n'
elif kind == 'list':
    rep("require(['custom:hk-grlock'], function (L) { L.hotels({opts: opts, name: b0.name, lock: b0.createdAt, pdf: b0.tbaProofId || b0.tbaPdf, pick: null}); });", """var seats0 = parseInt(b0.seats, 10) || 0, open0 = !dead(b0) && !b0.tbaClosed && seats0 > 0; /* HKHO353: on an open hold a rate can be clicked to book that hotel and room */
                    require(['custom:hk-grlock'], function (L) { L.hotels({opts: opts, name: b0.name, lock: b0.createdAt, pdf: b0.tbaProofId || b0.tbaPdf, ownId: String(b0.packageId), need: 1,
                        pick: open0 ? function (pid, room) { window.HKGR = {id: b0.id, name: b0.name, seats: seats0, pkg: String(pid), picked: true, t: Date.now()}; window.HKROOM = {id: String(pid), room: room, t: Date.now()}; me.popView('custom:views/c-package-booking/reserve7', {id: pid}, 'Book passengers from hold UR ' + b0.name, '1280px', false); } : null}); });""")
    s += '\n// HKHO353\n'
elif kind == 'reserve':
    rep("? window.HKGR : null; /* HKGS315: booking passengers from a hold */", "? window.HKGR : null; this.grPicked = !!(this.gr && this.gr.picked); /* HKGS315: booking passengers from a hold */ /* HKHO353: the hotel was chosen in the held-hotels pop-up of the list */")
    s += '\n/* HKHO353 */\n'
open(path, 'w', encoding='utf-8').write(s)
print('patched', kind)
