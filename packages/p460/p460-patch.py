#!/usr/bin/env python3
# p460 (HKPX460): Passengers table of the UR / UB document follows the travel voucher guest table: Sr # | Passport | Name (Head) | Gender | Type | Room | Bed | Group No | Price.
# Bed: Yes for adults and children with a bed, No for infants and children without a bed. Group No stays empty until the visa group number exists.
# A gap + gold dividing line, then the Total box. Price column and Total show only until the booking is confirmed for travelling (final).
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPX460' in s: print('already patched'); sys.exit(2)
a = "var prow = pax.map(function (p, i) {"
if s.count(a) != 1: print('ANCHOR prow %d' % s.count(a)); sys.exit(1)
i = s.index(a); j = s.index("}).join('');", i) + len("}).join('');")
new_prow = ("var fin0 = b.stage === 'TV' || b.flowStatus === 'Confirmed for Travel', priceOn = ubDoc && showPrice && !fin0; /* HKPX460 */ "
 "var prow = pax.map(function (p, i) { var sx = String(p.sex || '').toUpperCase(), gd = sx === 'M' ? 'Male' : (sx === 'F' ? 'Female' : (p.sex ? e(p.sex) : '')), nb = p.bed === 'No' || p.type === 'Infant' || (p.type === 'Child' && /without/i.test(String(p.childBed || ''))), hd = (i === 0 && p.name && !hold) ? ' <small style=\"color:#8a6d1f\">(Head)</small>' : ''; "
 "return '<tr><td>' + (i + 1) + '</td><td>' + (p.passport ? e(p.passport) : em(90)) + '</td><td>' + (p.name ? '<b style=\"font-weight:700\">' + up(p.name) + '</b>' + hd : '<span class=\"tb2\" style=\"color:#8a93a8;font-weight:600\">To Be Advised</span>') + '</td><td>' + (p.name && gd ? e(gd) : em(50)) + '</td><td>' + e(p.type || 'Adult') + '</td><td>' + (p.room && !hold && !p.seatHold ? e(p.quint ? 'Quint' : p.room) + (p.sharing ? ' <small>(' + e(p.sharing) + ')</small>' : '') : em(60)) + '</td><td>' + (p.name && !hold ? (nb ? 'No' : 'Yes') : em(30)) + '</td><td>' + (p.groupNo ? e(p.groupNo) : em(60)) + '</td>' + (priceOn ? '<td style=\"text-align:right\">' + pk(p.price != null ? p.price : p.pkr) + '</td>' : '') + '</tr>'; }).join('');")
s = s[:i] + new_prow + s[j:]
a2 = "'<div class=\"fh\">Passengers</div><table><tr><th>Sr #</th>"
if s.count(a2) != 1: print('ANCHOR tbl %d' % s.count(a2)); sys.exit(1)
i = s.index(a2); j = s.index("'</table>' +", i) + len("'</table>' +")
new_tbl = ("'<div class=\"fh\">Passengers</div><table><tr><th>Sr #</th><th>Passport #</th><th>Passenger Name</th><th>Gender</th><th>Type</th><th>Room</th><th>Bed</th><th>Group No</th>' + (priceOn ? '<th style=\"text-align:right\">Price</th>' : '') + '</tr>' + prow + '</table>' + "
 "(priceOn ? '<div class=\"pt\"><span>Total</span><div class=\"am\">' + pk(b.totalAmount) + '<span class=\"aw\">RUPEES ' + words(b.totalAmount) + ' ONLY</span></div></div>' : '') +")
s = s[:i] + new_tbl + s[j:]
a3 = "'.hk-rc .tt .am{background:#fbf3dc;border-radius:6px}' +"
if s.count(a3) != 1: print('ANCHOR css %d' % s.count(a3)); sys.exit(1)
s = s.replace(a3, a3 + "\n                '.hk-rc .pt{margin-top:18px;padding-top:12px;border-top:2px solid #d9b25f;display:flex;justify-content:flex-end;align-items:center;gap:16px}.hk-rc .pt>span{font-weight:800;color:#0b2a5b;font-size:14px}.hk-rc .pt .am{background:#fbf3dc;border-radius:6px;padding:8px 16px;font-weight:800;color:#0b2a5b;font-size:14px}.hk-rc .pt .aw{display:block;margin-top:4px;font-size:11px;font-weight:700;max-width:260px;line-height:1.35}' + /* HKPX460 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
