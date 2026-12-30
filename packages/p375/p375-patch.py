#!/usr/bin/env python3
# p375 (HKCL375): Reservations list columns: no Agent column, PAX, ACTIONS, created day over date, airline under sector, hotels under the group, $ PACKAGES box, no "book passengers" button on the group row. usage: p375-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKCL375' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)

# package parts: sector + date on the top line, airline under it
rep("me.pkm[p.id] = [codes.length > 1 ? codes.join('-') : (p.route || ''), d, p.airlineName].filter(function (x) { return x; }).join(' \\u00b7 ');",
    "me.pkm[p.id] = [codes.length > 1 ? codes.join('-') : (p.route || ''), d, p.airlineName].filter(function (x) { return x; }).join(' \\u00b7 '); me.pkp = me.pkp || {}; me.pkp[p.id] = [[codes.length > 1 ? codes.join('-') : (p.route || ''), d].filter(function (x) { return x; }).join(' \\u00b7 '), p.airlineName || '']; /* HKCL375 */")
rep("        left: function (b) {",
    """        pparts: function (b) { var q = (this.pkp || {})[b.packageId]; return (q && (q[0] || q[1])) ? q : [b.packageName || '', '']; }, /* HKCL375 */
        hotelsTxt: function (b) { /* HKCL375: the hotels picked for a group hold, under the group */
            if (!b.tba) { return ''; } var r = {}, o, h = ''; try { r = JSON.parse(b.tbaRates || '{}') || {}; } catch (x) {} o = Array.isArray(r.opts) ? r.opts : [];
            o.slice(0, 3).forEach(function (p) { var t = [p.mk ? 'MAKKAH ' + p.mk : '', p.md ? 'MADINAH ' + p.md : ''].filter(function (x) { return x; }).join(' \\u00b7 '); if (t) { h += '<div class="hh">' + e(t) + '</div>'; } });
            return h + (o.length > 3 ? '<div class="hh">+ ' + (o.length - 3) + ' MORE</div>' : '');
        },
        left: function (b) {""")

# created: the day on top, the date under it
rep("    var chip = function", "    var pdate2 = function (iso) { return '<div>' + pdate(iso).replace(' | ', '</div><div>') + '</div>'; }; /* HKCL375 */\n    var chip = function")
rep("pdate(b.createdAt)", "pdate2(b.createdAt)", 2)

# columns
rep("['UR #', 'AGENT', 'GROUP / PACKAGE', 'SEATS', 'TIME LEFT', 'STATUS', 'CREATED', 'ACTION']", "['UR #', 'GROUP / PACKAGE', 'PAX', 'TIME LEFT', 'STATUS', 'CREATED', 'ACTIONS']")
rep("['UB #', 'AGENT', 'GROUP / PACKAGE', 'SEATS', 'TOTAL', 'STAGE', 'STATUS', 'CREATED', 'ACTION']", "['UB #', 'AGENT', 'GROUP / PACKAGE', 'PAX', 'TOTAL', 'STAGE', 'STATUS', 'CREATED', 'ACTIONS']")
rep("var W = k === 'res' ? [12, 9, 24, 11, 10, 10, 10, 14]", "var W = k === 'res' ? [12, 30, 13, 10, 11, 11, 13]")
rep("['name', 'agent', 'pkg', 'seats', 'left', 'status', 'createdAt', '']", "['name', 'pkg', 'seats', 'left', 'status', 'createdAt', '']")

# group / package cell
rep("pk = e(me.plabel(b)) + (tag ? '<div style=\"margin-top:5px;white-space:nowrap\">' + tag + '</div>' : ''),",
    "pk = '<div>' + e(me.pparts(b)[0]) + '</div>' + (me.pparts(b)[1] ? '<div class=\"sm2\">' + e(me.pparts(b)[1]) + '</div>' : '') + (tag ? '<div style=\"margin-top:5px;white-space:nowrap\">' + tag + '</div>' : '') + me.hotelsTxt(b),")

# $ PACKAGES box instead of the eye beside the number
rep("""' <i class="fas fa-eye" title="View package" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '" style="color:#b8892b;cursor:pointer;margin-left:6px"></i>'""",
    """'<span class="pkb" title="View package" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '"><b>$</b><small>PACKAGES</small></span>'""")

# first cell: number + box on one line; the agent name under the number for the office (agents only see their own)
rep("[(b.tbaLineOf ? 'UR ' + e(b.name) : e(b.name)) + eye + (!par",
    "['<div class=\"urc\"><span>' + (b.tbaLineOf ? 'UR ' + e(b.name) : e(b.name)) + '</span>' + eye + '</div>' + (!por && b.agentName ? '<div class=\"sm2\">' + e(b.agentName) + '</div>' : '') + (!par")
rep("e(b.agentName || ''), pk, me.seatsTxt(b),", "pk, me.seatsTxt(b),")

# no "book passengers" button on the group row (its slot stays empty so the other buttons stay in line)
rep("(live && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? ab('book', 'Book passengers', 'g', 'fa-user-plus') : sp)", "sp")

rep(".hk-rb .ib.sp{visibility:hidden;pointer-events:none}</style>'); /* HKNU374 */",
    ".hk-rb .ib.sp{visibility:hidden;pointer-events:none}.hk-rb .pkb{display:inline-flex;flex-direction:column;align-items:center;margin-left:8px;border:1.5px solid #b8923a;background:#fff6e0;border-radius:7px;padding:1px 6px;cursor:pointer;line-height:1.15}.hk-rb .pkb b{font-size:14px;color:#0b2a5b}.hk-rb .pkb small{font-size:9px;font-weight:700;letter-spacing:.5px;color:#8a6a1d}.hk-rb .urc{display:flex;align-items:center}.hk-rb .sm2{color:#475a7a;margin-top:2px;font-weight:400}.hk-rb .hh{font-size:11px;color:#475a7a;margin-top:3px;white-space:normal;font-weight:400}</style>'); /* HKNU374 HKCL375 */")
open(path, 'w', encoding='utf-8').write(s)
print('patched')
