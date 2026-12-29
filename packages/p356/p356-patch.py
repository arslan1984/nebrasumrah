#!/usr/bin/env python3
# p356 (HKBK356): held-hotels pop-up highlights the hotel + room type already booked from the hold (gold cell with seat count, gold row edge, BOOKED tag, "Booked from this hold" list). usage: p356-patch.py <lock|list> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKBK356' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'list':
    rep("require(['custom:hk-grlock'], function (L) { L.hotels({opts: opts, name: b0.name, lock:",
        "var bkd = {}, bkl = []; /* HKBK356: seats booked from this hold, per hotel package and room type */\n"
        "                    (me.rows || []).forEach(function (x) { if (x.tbaLineOf === b0.id && !dead(x)) { var ps = []; try { ps = JSON.parse(x.passengers || '[]') || []; } catch (er) {} var cnt = {}; ps.forEach(function (p) { var rm = p.room || 'Sharing'; cnt[rm] = (cnt[rm] || 0) + 1; }); Object.keys(cnt).forEach(function (rm) { var k = String(x.packageId) + '|' + rm; bkd[k] = (bkd[k] || 0) + cnt[rm]; bkl.push({num: x.name, status: x.status || '', pid: String(x.packageId), room: rm, seats: cnt[rm]}); }); } });\n"
        "                    require(['custom:hk-grlock'], function (L) { L.hotels({booked: bkd, bookedList: bkl, opts: opts, name: b0.name, lock:")
else:
    rep("""                    var on = c.selId && String(c.selId) === String(o.id) && c.selRoom === r;
                    return '<td class="p"><button type="button" class="bk pbk' + (on ? ' sel' : '') + (c.pick && ok ? '' : ' ro') + '" data-b="' + esc(o.id) + '" data-room="' + r + '"><b>' + v + '</b></button></td>';""",
        """                    var on = c.selId && String(c.selId) === String(o.id) && c.selRoom === r, bn = (c.booked || {})[String(o.id) + '|' + r] || 0;
                    if (bn) { anyB = true; }
                    return '<td class="p"><button type="button" class="bk pbk' + ((on || bn) ? ' sel' : '') + (c.pick && ok ? '' : ' ro') + '" data-b="' + esc(o.id) + '" data-room="' + r + '"' + (bn ? ' title="' + bn + ' booked from this hold"' : '') + '><b>' + v + '</b>' + (bn ? '<small>' + bn + ' booked</small>' : '') + '</button></td>';""")
    rep("                var d = info[o.id] || {}, ok =", "                var anyB = false, d = info[o.id] || {}, ok =")
    rep("""return '<tr class="' + (c.pick && !ok ? 'hko' : '') + '" data-dk="' + (/MARKAZIA/i.test(o.md || '') ? 1 : 0) + '"><td class="hn hb1">' + hk + '</td>""",
        """return '<tr class="' + (c.pick && !ok ? 'hko' : '') + (anyB ? ' hkb' : '') + '" data-dk="' + (/MARKAZIA/i.test(o.md || '') ? 1 : 0) + '"><td class="hn hb1">' + hk + (anyB ? '<span class="hkbt">BOOKED</span>' : '') + '</td>""")
    rep("            var inf = n(((c.opts || [])[0] || {}).rates",
        """            var nm = {}; (c.opts || []).forEach(function (o) { nm[String(o.id)] = String(o.mk || '') + (o.md ? ' / ' + o.md : ''); });
            var blist = (c.bookedList || []).length ? '<div class="hkbl"><b>Booked from this hold</b>' + c.bookedList.map(function (z) { return '<div><span>' + esc(nm[z.pid] || 'Package') + ' \\u00b7 ' + esc(z.room) + ' \\u00b7 ' + z.seats + ' seat' + (z.seats === 1 ? '' : 's') + '</span><span>' + esc(z.num) + ' <i class="hkbs">' + esc(String(z.status).toUpperCase()) + '</i></span></div>'; }).join('') + '</div>' : '';
            var inf = n(((c.opts || [])[0] || {}).rates""")
    rep("rows + '</tbody></table></div></div>').appendTo('body');", "rows + '</tbody></table>' + blist + '</div></div>').appendTo('body');")
    rep("""$('#hk-hh-css').length || $('head').append('<style id="hk-hh-css">""",
        """$('#hk-hh2-css').length || $('head').append('<style id="hk-hh2-css">#hk-pd tr.hkb td{background:#fff8e6}#hk-pd tr.hkb td.hb1{border-left:5px solid #d9b25f}#hk-pd .hkbt{display:inline-block;background:#d9b25f;color:#0b2a5b;font-size:10px;font-weight:700;padding:1px 7px;border-radius:10px;margin-left:6px;vertical-align:middle}#hk-pd .bk small{display:block;font-size:10px;font-weight:700;color:#0b2a5b;position:relative;line-height:1}#hk-pd .hkbl{margin-top:12px;border:1px solid #d9b25f;border-radius:12px;padding:8px 14px;font-size:13px;color:#0b2a5b}#hk-pd .hkbl>div{display:flex;justify-content:space-between;gap:10px;padding:4px 0;border-bottom:1px solid #eee3c8}#hk-pd .hkbl>div:last-child{border-bottom:0}#hk-pd .hkbs{font-style:normal;font-size:10px;font-weight:700;padding:2px 8px;border-radius:10px;background:#fde7c3;color:#8a5200;margin-left:6px}""")
open(path, 'w', encoding='utf-8').write(s + '\n// HKBK356\n')
print('patched')
