#!/usr/bin/env python3
# p459 (HKUD459): Bookings (UB) list groups the bookings taken from one group hold the same way Reservations does: one main row (UB 200007) with a "2 UB" drop-down, the bookings 200007-1, 200007-2 ... under it (hidden until opened).
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKUD459' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("byId = {}, kidsOf = {};", "byId = {}, kidsOf = {}, kidsBk = {};")
rep("list.sort(function (a, b) { var x = sf(a), y = sf(b); return x < y ? -dir : (x > y ? dir : 0); });",
    "list.sort(function (a, b) { var x = sf(a), y = sf(b); return x < y ? -dir : (x > y ? dir : 0); });\n"
    "            if (k === 'bk') { /* HKUD459 */ var seenP = {}, lst2 = []; list.forEach(function (b) { var pr = b.tbaLineOf && byId[b.tbaLineOf]; if (!pr) { lst2.push(b); return; } (kidsBk[pr.id] = kidsBk[pr.id] || []).push(b); if (!seenP[pr.id]) { seenP[pr.id] = 1; lst2.push(pr); } }); list = lst2; }")
rep("var ks = k === 'res' ? (kidsOf[b0.id] || [])", "var ks = (k === 'res' || k === 'bk') ? ((k === 'bk' ? kidsBk : kidsOf)[b0.id] || [])")
rep("if (ks.length === 1 && b0.tba && !(parseInt(b0.seats, 10) > 0))",
    "if (k === 'bk' && kidsBk[b0.id]) { /* HKUD459 */ var u3 = me.getUser && me.getUser(), por3 = !!(u3 && u3.isPortal && u3.isPortal()), pt = 0, tt = 0, cc = {}, first = ''; ks.forEach(function (x) { pt += parseInt(x.seats, 10) || 0; tt += Number(x.totalPkr || 0); var c3 = cls.bk(x); cc[c3] = (cc[c3] || 0) + 1; if (!first || String(x.createdAt || '') < first) { first = String(x.createdAt || ''); } }); var CH = {pending: ['PENDING', '#fef3c7', '#b45309'], approved: ['APPROVED', '#dcfce7', '#166534'], rejected: ['REJECTED', '#fee2e2', '#991b1b'], cancelled: ['CANCELLED', '#e5e7eb', '#374151']}, ck3 = Object.keys(cc), stc = ck3.length === 1 ? chip(CH[ck3[0]][0], CH[ck3[0]][1], CH[ck3[0]][2]) : ck3.map(function (c3) { return '<div style=\"margin:2px 0\">' + chip(cc[c3] + ' ' + CH[c3][0], CH[c3][1], CH[c3][2]) + '</div>'; }).join(''); var pp3 = me.pparts(b0); var cells = ['<div class=\"urc\"><span>' + e(b0.name) + '</span></div>' + (!por3 && b0.agentName ? '<div class=\"sm2\">' + e(b0.agentName) + '</div>' : '') + '<div class=\"urs\"><span class=\"kt\" data-kt=\"' + e(b0.id) + '\" title=\"Show or hide the bookings of this group hold\"><i class=\"fas fa-chevron-' + (op ? 'down' : 'right') + '\"></i>' + ks.length + ' UB</span></div>', '<div>' + e(pp3[0]) + '</div>' + (pp3[1] ? '<div class=\"sm2\">' + e(pp3[1]) + '</div>' : '') + '<div style=\"margin-top:5px;line-height:2\"><span class=\"gtag\"><i class=\"fas fa-users\"></i>GROUP</span></div>', '-', String(pt), 'PKR ' + tt.toLocaleString('en-US', {maximumFractionDigits: 0}), stc, pdate2(first), '']; acc.push('<tr class=\"r gr\" data-id=\"' + e(b0.id) + '\" data-st=\"UB\">' + cells.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'); ks.forEach(function (x) { acc.push(rowOf(x, b0.id, op)); }); return acc; }\n"
    "            if (ks.length === 1 && b0.tba && !(parseInt(b0.seats, 10) > 0))")
rep("[e(b.name) + ((function () { var u2", "[(par ? 'UB ' : '') + e(b.name) + ((function () { var u2")
open(p, 'w', encoding='utf-8').write(s); print('patched')
