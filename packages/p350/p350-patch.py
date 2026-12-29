#!/usr/bin/env python3
# p350 (HKHO350): the held-hotels pop-up looks like the hotel list of the live package card (hotel cards with icon, distance and nights, navy rate buttons). usage: p350-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO350' in s:
    print('already patched'); sys.exit(2)
i = s.find("    var hotels = function (c) {")
j = s.find("    return {\n        hotels: hotels,")
if i < 0 or j < 0 or j < i or s.count("    var hotels = function (c) {") != 1:
    print('ANCHOR hotels function not found'); sys.exit(1)
NEW = r"""    var hotels = function (c) { /* HKHO350 */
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
"""
s = s[:i] + NEW + s[j:]
open(path, 'w', encoding='utf-8').write(s + '\n// HKHO350\n')
print('patched')
