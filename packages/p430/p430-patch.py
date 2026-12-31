#!/usr/bin/env python3
# p430 (HKGN430): UR/UB document info box: Sector shows nights, new Guest Total (Adult / Child / Infant)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKGN430' in s: print('already patched'); sys.exit(2)
a = """</b></div>' : '') + '<div><span>Sector</span>' + e(sector) + '</div>' +"""
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
new = """</b></div>' : '') + '<div><span>Sector</span>' + e(sector) + (function () { /* HKGN430 */ var nn = (parseInt(g.makkahNights, 10) || 0) + (parseInt(g.madinahNights, 10) || 0) + (parseInt(g.makkahNights2, 10) || 0); if (!nn && legs.length > 1 && legs[0].arrDate && legs[legs.length - 1].depDate) { nn = Math.round((Date.parse(legs[legs.length - 1].depDate) - Date.parse(legs[0].arrDate || legs[0].depDate)) / 86400000) || 0; } return !hold && nn > 0 ? ' (' + nn + ' Nights)' : ''; })() + '</div>' +
                    (hold ? '' : (function () { var c = {Adult: 0, Child: 0, Infant: 0}; pax.forEach(function (x) { if (!x) { return; } var t = /inf/i.test(String(x.type)) ? 'Infant' : (/chi/i.test(String(x.type)) ? 'Child' : 'Adult'); c[t]++; }); var tot = c.Adult + c.Child + c.Infant; if (!tot) { return ''; } var parts = []; ['Adult', 'Child', 'Infant'].forEach(function (k) { if (c[k]) { parts.push(c[k] + ' ' + k); } }); return '<div><span>Guest Total</span>' + tot + ' (' + parts.join(', ') + ')</div>'; })()) +"""
s = s.replace(a, new) + "\n/* HKGN430 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
