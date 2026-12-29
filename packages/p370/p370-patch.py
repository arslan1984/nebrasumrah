#!/usr/bin/env python3
# p370 (HKUB370): the booking (UB) document uses the same compact layout, with prices and total, green APPROVED box, and the watermarks. usage: p370-patch.py <receipt6.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKUB370' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("var urDoc = (fw.stage === 'UR' || vur) && st !== 'final';", "var urDoc = (fw.stage === 'UR' || vur) && st !== 'final', ubDoc = fw.stage === 'UB' && st !== 'final'; /* HKUB370 */")
rep("if (!urDoc) { card = card.replace(", "if (!urDoc && !ubDoc) { card = card.replace(")
rep("var note = vur ?", "var note = ubDoc ? 'THIS BOOKING IS WITH THE NEBRAS TEAM FOR REVIEW. IT IS NOT A TICKET.' : vur ?")
rep("'</h2>' + (/^confirmed/i.test(String(fw.status || '')) ? '<div class=\"nt2 ok\"><span class=\"okp\">CONFIRMED</span></div>'",
    "'</h2>' + ((/^confirmed/i.test(String(fw.status || '')) || (ubDoc && /approved/i.test(String(fw.status || '')))) ? '<div class=\"nt2 ok\"><span class=\"okp\">' + (ubDoc ? 'APPROVED' : 'CONFIRMED') + '</span></div>'")
rep("<th>Room</th></tr>' + prow + '</table>'",
    "<th>Room</th>' + (ubDoc && showPrice ? '<th>Price</th>' : '') + '</tr>' + prow + (ubDoc && showPrice ? '<tr class=\"tt\"><td colspan=\"4\"></td><td style=\"text-align:right;font-weight:700\">Total</td><td class=\"am\">' + pk(b.totalAmount) + '<span class=\"aw\">RUPEES ' + words(b.totalAmount) + ' ONLY</span></td></tr>' : '') + '</table>'")
rep("em(60)) + '</td></tr>'; }).join('');", "em(60)) + '</td>' + (ubDoc && showPrice ? '<td>' + pk(p.price != null ? p.price : p.pkr) + '</td>' : '') + '</tr>'; }).join('');")
open(path, 'w', encoding='utf-8').write(s + '\n// HKUB370\n')
print('patched')
