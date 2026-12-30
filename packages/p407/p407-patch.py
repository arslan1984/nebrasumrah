#!/usr/bin/env python3
# p407 (HKSR407): a hold whose seats are all booked in ONE booking shows as a single row (no dropdown)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKSR407' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("var rowOf = function (b, par, show) {", "var rowOf = function (b, par, show, main) { var mb = main || b; /* HKSR407 */")
rep("eye = (b.tba && (b.tbaProofId || b.tbaPdf)) ? '<span class=\"gtag pkt\" title=\"View package\" data-viewpdf=\"' + e(b.tbaProofId || b.tbaPdf) + '\" data-title=\"Package hold &middot; UR# ' + e(b.name) +",
    "eye = (mb.tba && (mb.tbaProofId || mb.tbaPdf)) ? '<span class=\"gtag pkt\" title=\"View package\" data-viewpdf=\"' + e(mb.tbaProofId || mb.tbaPdf) + '\" data-title=\"Package hold &middot; UR# ' + e(mb.name) +")
rep("'<div class=\"urc\"><span>' + (b.tbaLineOf ? 'UR ' + e(b.name) : e(b.name)) + '</span></div>'",
    "'<div class=\"urc\"><span>' + (main ? e(main.name) : (b.tbaLineOf ? 'UR ' + e(b.name) : e(b.name))) + '</span></div>' + (main ? '<div class=\"sm2\">UR ' + e(b.name) + '</div>' : '')")
rep("((!par && ks.length) ? '<div class=\"urs\">'", "((!par && !main && ks.length) ? '<div class=\"urs\">'")
rep("acc.push(rowOf(b0, '', true)); ks.forEach(", "if (ks.length === 1 && b0.tba && !(parseInt(b0.seats, 10) > 0)) { acc.push(rowOf(ks[0], '', true, b0)); return acc; } acc.push(rowOf(b0, '', true)); ks.forEach(")
s += "\n/* HKSR407 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
