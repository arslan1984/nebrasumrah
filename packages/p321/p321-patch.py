#!/usr/bin/env python3
# p321 (HKWB321): "WHAT WAS BOOKED" box on a UB (hotels, room, rate per person, total). usage: p321-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKWB321' in s:
    print('already patched'); sys.exit(2)
a = "flights + pkgBlock + '<table>' + head"
if s.count(a) != 1:
    print('ANCHOR card found %d times' % s.count(a)); sys.exit(1)
b = "wbox + flights + pkgBlock + '<table>' + head"
s = s.replace(a, b)
a2 = "            var head = '<tr><th>Sr #</th>"
if s.count(a2) != 1:
    print('ANCHOR head found %d times' % s.count(a2)); sys.exit(1)
box = r"""            /* HKWB321: what was booked, in one box: the hotels, the rooms and the rate per person (the ones saved on the booking) */
            var wbox = '';
            if (fw.stage === 'UB' && pax.length) {
                var grp = {}, order = [];
                pax.forEach(function (p) {
                    var t = p.type || 'Adult', bed = t === 'Child' ? (p.childBed === 'Without' ? ' (without bed)' : (p.childBed === 'With' ? ' (with bed)' : '')) : '', rm = t === 'Infant' ? '-' : (p.room || '-') + (p.sharing ? ' &middot; ' + e(p.sharing) : '');
                    var pr = Number(p.price != null ? p.price : p.pkr) || 0, k = t + '|' + bed + '|' + rm + '|' + pr;
                    if (!grp[k]) { grp[k] = {n: 0, t: t, bed: bed, rm: rm, pr: pr}; order.push(k); }
                    grp[k].n++;
                });
                var hs = function (nm, nt) { return nm ? '<b>' + e(nm) + '</b>' + (nt ? ' &middot; ' + nt + ' nights' : '') : ''; };
                var mk = [hs(g.makkahHotel, parseInt(g.makkahNights, 10) || 0), hs(g.makkahHotel2, parseInt(g.makkahNights2, 10) || 0)].filter(Boolean).join(' + ');
                var usr0 = this.getUser && this.getUser(), forReview = fw.status === 'Pending Review' && usr0 && !usr0.isPortal();
                wbox = '<style>@media print{.hk-wbox{display:none!important}}</style><div class="hk-wbox" style="background:#fff;border:2px solid #d9b25f;border-radius:12px;padding:12px 16px;margin:0 0 12px;position:relative;color:#0b2a5b">' +
                    (forReview ? '<span style="position:absolute;right:14px;top:10px;background:#fff4d6;border:1px solid #d9b25f;color:#7a5200;border-radius:20px;padding:2px 12px;font-weight:700;font-size:12px">FOR REVIEW</span>' : '') +
                    '<div style="font-weight:800;letter-spacing:.5px;font-size:14px;margin-bottom:8px">WHAT WAS BOOKED</div>' +
                    '<div style="display:flex;gap:28px;flex-wrap:wrap;font-size:14px"><div><small style="display:block;color:#64748b;font-size:11px;letter-spacing:.8px">MAKKAH HOTEL</small>' + (mk || '-') + '</div><div><small style="display:block;color:#64748b;font-size:11px;letter-spacing:.8px">MADINAH HOTEL</small>' + (hs(g.madinahHotel, parseInt(g.madinahNights, 10) || 0) || '-') + '</div></div>' +
                    '<table style="width:100%;border-collapse:collapse;margin-top:10px;font-size:13px"><tr style="background:#0b2a5b;color:#f3d98b;text-align:left"><th style="padding:5px 10px;font-size:11px">PASSENGERS</th><th style="padding:5px 10px;font-size:11px">ROOM</th><th style="padding:5px 10px;font-size:11px">RATE PER PERSON</th><th style="padding:5px 10px;font-size:11px">SUBTOTAL</th></tr>' +
                    order.map(function (k) { var x = grp[k]; return '<tr><td style="padding:5px 10px;border-bottom:1px solid #eadfc2">' + x.n + ' ' + x.t + (x.n > 1 ? 's' : '') + e(x.bed) + '</td><td style="padding:5px 10px;border-bottom:1px solid #eadfc2">' + x.rm + '</td><td style="padding:5px 10px;border-bottom:1px solid #eadfc2">' + pk(x.pr) + '</td><td style="padding:5px 10px;border-bottom:1px solid #eadfc2">' + pk(x.pr * x.n) + '</td></tr>'; }).join('') + '</table>' +
                    '<div style="text-align:right;font-weight:800;font-size:16px;margin-top:6px">Total ' + pk(b.totalAmount) + '</div></div>';
            }
"""
s = s.replace(a2, box + a2)
s += "\n/* HKWB321 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
