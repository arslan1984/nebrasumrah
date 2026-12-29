#!/usr/bin/env python3
# p366 (HKUR366): new hold / reservation document (compact layout, our colours), Nebras watermark, NOT FOR TRAVELLING (UR) and APPROVED (UB) watermarks that also print. usage: p366-patch.py <receipt6.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKUR366' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)

CSS = r"""                '/*HKUR366*/.hk-rc *{-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
                '.hk-rc .hk-wm{position:absolute;left:0;right:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;pointer-events:none;overflow:hidden;z-index:1}' +
                '.hk-rc .hk-wm .wl{position:absolute;width:62%;max-width:430px;opacity:.07;left:50%;top:50%;transform:translate(-50%,-50%)}' +
                '.hk-rc .hk-wm .wt{position:relative;transform:rotate(-30deg);font:800 54px Arial,Helvetica,sans-serif;letter-spacing:4px;color:#b8862d;opacity:.16;white-space:nowrap;border:6px solid #b8862d;padding:6px 22px;border-radius:14px}' +
                '.hk-rc .hk-wm .wt.ap{color:#1b7a3a;border-color:#1b7a3a;opacity:.18}' +
                '.hk-rc .nt2{background:#fbf3e2;border:1px solid #d9b25f;border-radius:8px;padding:7px 12px;font-size:11.5px;color:#8a4f0c;font-weight:700;margin:0 0 12px}' +
                '.hk-rc .fr2{display:flex;align-items:center;gap:12px;padding:10px 14px;border:1px solid #efe6d2;border-top:0;font-size:13px}.hk-rc .fr2 b{font-size:17px;font-weight:700;min-width:96px}.hk-rc .fr2 .pl2{color:#d9b25f}.hk-rc .fr2 .dd{flex:1}.hk-rc .fr2 .al2 img{height:26px;max-width:90px;object-fit:contain}' +
                '.hk-rc .hr2{display:flex;align-items:center;gap:12px;padding:9px 14px;border:1px solid #efe6d2;border-top:0;font-size:13px}.hk-rc .hr2 .ct{width:66px;color:#7b86a0;font-size:11px;text-transform:uppercase}.hk-rc .hr2 .hn{flex:1;font-weight:700}.hk-rc .hr2 .hd2{width:130px}' +
                '.hk-rc .nts{background:#0b2a5b;color:#f3d98b;border-radius:12px;padding:2px 11px;font-size:11px;white-space:nowrap;min-width:60px;text-align:center}' +
                '.hk-rc .em{display:inline-block;min-width:80px;height:12px;border-bottom:1px dashed #cdbf9b;vertical-align:middle}.hk-rc .info .em{border-bottom-color:#8fa3cf}' +
                '.hk-rc .cps{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 0}.hk-rc .cps span{background:#f3ead9;border:1px solid #d9b25f;border-radius:14px;padding:3px 13px;font-size:12px;font-weight:600}' +
"""
rep("                '</style>');\n        },\n\n        esc:", CSS + "                '</style>');\n        },\n\n        esc:")

NEW = r"""            /* HKUR366: the reservation (UR) document in the compact layout (hold of an Umrah package or of a group), the Nebras watermark, NOT FOR TRAVELLING on every UR and APPROVED on an approved booking; the watermarks print with the page */
            (function () {
                var lgM = card.match(/<img alt="Nebras" src="([^"]+)"/), lgS = lgM ? lgM[1] : '';
                var urDoc = (fw.stage === 'UR' || vur) && st !== 'final';
                var wmTxt = urDoc ? 'NOT FOR TRAVELLING' : (fw.stage === 'UB' && /approved/i.test(String(fw.status || b.status || '')) ? 'APPROVED' : '');
                var wm = '<div class="hk-wm">' + (lgS ? '<img class="wl" alt="" src="' + lgS + '">' : '') + (wmTxt ? '<span class="wt' + (wmTxt === 'APPROVED' ? ' ap' : '') + '">' + wmTxt + '</span>' : '') + '</div>';
                if (!urDoc) { card = card.replace('<div class="bd"><h2>', '<div class="bd" style="position:relative">' + wm + '<h2>'); return; }
                var em = function (w) { return '<span class="em" style="min-width:' + w + 'px"></span>'; }, up = function (x) { return e(String(x == null ? '' : x).toUpperCase()); };
                var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                var dAdd = function (d, n) { var p = String(d || '').split('-'); if (p.length < 3) { return null; } return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); };
                var sh = function (t) { return t ? ('0' + t.getUTCDate()).slice(-2) + ' ' + MON[t.getUTCMonth()] : ''; };
                var head0 = card.split('<div class="bd">')[0];
                var named = pax.filter(function (p) { return p && p.name; });
                var fam = b.familyHead || (named[0] ? named[0].name : '');
                var info = '<div class="info"><div><span>Sector</span>' + e(sector) + '</div>' +
                    (hold ? '<div><span>Seats Still Held</span>' + (parseInt(b.seats, 10) || 0) + '</div><div><span>Booked From This Hold</span><b data-gb>-</b></div><div><span>Deadline</span>' + e(self.fmtExpiry(b.tbaDeadline || b.holdExpiry)) + '</div>' : '') +
                    '<div><span>Family Head</span>' + (fam ? up(fam) : em(150)) + '</div>' +
                    '<div><span>Agent Name</span>' + up(self.agent.name || b.agentName || '') + '</div></div>';
                var fl = legs.map(function (l) {
                    return '<div class="fr2"><b>' + e(String(l.depCode || '').toUpperCase()) + '</b><span class="pl2"><i class="fas fa-plane"></i></span><b>' + e(String(l.destCode || '').toUpperCase()) + '</b><span class="dd">' + e(self.fmtDay(l.depDate)) + '</span><span>' + e(l.flightCode || '') + ' ' + e(l.flightNo || '') + ' &bull; ' + e(l.depTime || '') + ' - ' + e(l.arrTime || '') + '</span><span class="al2">' + airLogo(l) + '</span></div>';
                }).join('');
                var hrs = '';
                if (hold) {
                    hrs = ['Makkah', 'Madinah', 'Makkah'].map(function (c) { return '<div class="hr2"><span class="ct">' + c + '</span><span class="hn">' + em(200) + '</span><span class="hd2">' + em(100) + '</span><span class="nts" style="opacity:.35">&nbsp;</span></div>'; }).join('');
                } else {
                    var cur = 0, d0 = legs.length ? (legs[0].arrDate || legs[0].depDate) : '';
                    [['Makkah', g.makkahHotel, g.makkahNights], ['Madinah', g.madinahHotel, g.madinahNights], ['Makkah', g.makkahHotel2, g.makkahNights2]].forEach(function (h) {
                        var n = parseInt(h[2], 10) || 0; if (!h[1]) { return; }
                        var a = dAdd(d0, cur), z = dAdd(d0, cur + n); cur += n;
                        hrs += '<div class="hr2"><span class="ct">' + h[0] + '</span><span class="hn">' + up(h[1]) + ' / SIMILAR</span><span class="hd2">' + (a ? sh(a) + ' - ' + sh(z) : '') + '</span><span class="nts">' + n + ' nights</span></div>';
                    });
                }
                var prow = pax.map(function (p, i) { return '<tr><td>' + (i + 1) + '</td><td>' + (p.name ? up(p.name) : em(150)) + '</td><td>' + (p.passport ? e(p.passport) : em(90)) + '</td><td>' + e(p.type || 'Adult') + '</td><td>' + (p.room ? e(p.room) + (p.sharing ? ' <small>(' + e(p.sharing) + ')</small>' : '') : em(60)) + '</td></tr>'; }).join('');
                var inc = hold ? ['Air tickets'] : ['Air tickets', 'Umrah visa', 'Round trip bus transport', 'Accommodation', 'Ziyarat'];
                var note = vur ? 'THIS RESERVATION IS CONFIRMED. IT IS NOW BOOKING UB ' + e(b.name) + '. IT IS NOT A TICKET.' : (hold ? 'SEATS ONLY: THE HOTELS AND ROOMS ARE CHOSEN WHEN THE PASSENGERS ARE BOOKED FROM THIS HOLD. SEATS NOT BOOKED BY THE DEADLINE ARE RELEASED.' : 'RESERVATION ONLY: NOT CONFIRMED AND NOT VALID FOR TRAVEL. Please pay before the time limit to avoid cancellation.');
                card = head0 + '<div class="bd" style="position:relative">' + wm + '<h2>' + title + '</h2><div class="nt2">' + note + '</div>' + info +
                    '<div class="fh">Flights</div>' + fl +
                    '<div class="fh">Hotels' + (hold ? ' <small style="font-weight:400;font-size:12px">(chosen when booking from the hold)</small>' : '') + '</div>' + hrs +
                    '<div class="fh">Passengers</div><table><tr><th>Sr #</th><th>Passenger Name</th><th>Passport #</th><th>Type</th><th>Room</th></tr>' + prow + '</table>' +
                    '<div class="fh">Package Includes</div><div class="cps">' + inc.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
                    '<div class="ft">This is a computer-generated document by Nebras Al Fawz.</div></div></div>';
            }());

"""
rep("            var confirmed = b.status === 'Confirmed';\n            var usr = this.getUser", NEW + "            var confirmed = b.status === 'Confirmed';\n            var usr = this.getUser")
open(path, 'w', encoding='utf-8').write(s + '\n// HKUR366\n')
print('patched')
