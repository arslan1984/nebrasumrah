import sys
def sub(s, a, b):
    if s.count(a) != 1: sys.exit("anchor count %d: %s" % (s.count(a), a[:60]))
    return s.replace(a, b)
kind, p = sys.argv[1], sys.argv[2]
s = open(p).read()
if kind == 'badge':
    s = sub(s, "function navLinks() { return document.querySelectorAll('#navbar a[href=\"#CPackageBooking\"], .navbar a[href=\"#CPackageBooking\"]'); }",
      "function navLinks() { return document.querySelectorAll('#navbar a[href=\"#CPackageBooking\"], .navbar a[href=\"#CPackageBooking\"], .popover a[href=\"#CPackageBooking\"], .dropdown-menu a[href=\"#CPackageBooking\"]'); } /* HKBDG257 */\n    var lastGo = 0, navReady = function () { return navLinks().length || document.querySelector('#navbar, .navbar'); };")
    s = sub(s, "/^\\s*Manage Packages\\s*$/i", "/^\\s*(Manage|Umrah) Packages\\s*$/i")
    s = sub(s, "!Espo.Ajax || !navLinks().length || !allowed()) { return; }\n        busy = true;\n        var a = Espo.Ajax.getRequest('CPackageBooking'",
               "!Espo.Ajax || !navReady() || !allowed() || Date.now() - lastGo < 4000) { return; }\n        lastGo = Date.now(); busy = true;\n        var a = Espo.Ajax.getRequest('CPackageBooking'")
    s = sub(s, "new MutationObserver(function () { if (navLinks().length && !document.querySelector('.hk-bn')) { paint(); refresh(); } })",
               "new MutationObserver(function () { if (navReady() && !document.querySelector('.hk-bn')) { paint(); refresh(); } })")
else:
    s = sub(s, "return null; })\n            ]).then(function (r) { this.paint({team: r[0], req: r[1], log: r[2]}); }.bind(this));",
      "return null; }),\n                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 1, select: 'id', where: [{type: 'isNull', attribute: 'seenAt'}]}).catch(function (x) { if (x) { x.errorIsHandled = true; } return null; }), /* HKSAD257 */\n                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 1, select: 'id', where: [{type: 'equals', attribute: 'status', value: 'On Hold'}]}).catch(function (x) { if (x) { x.errorIsHandled = true; } return null; })\n            ]).then(function (r) { this.paint({team: r[0], req: r[1], log: r[2], nb: r[3], hold: r[4]}); }.bind(this));")
    s = sub(s, "'<div class=\"sad-tiles\">' + tile('fa-user-tie'",
      "((d && ((d.nb && +d.nb.total) || (d.hold && +d.hold.total))) ? '<a href=\"#CPackageBooking\" style=\"display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:9px 14px;border-radius:10px;background:#fde8e8;border:1px solid #e11d2e;color:#b42323;font-weight:800;text-decoration:none\"><span style=\"background:#e11d2e;color:#fff;border-radius:99px;min-width:22px;height:22px;line-height:22px;text-align:center;padding:0 6px\">' + ((d.nb && +d.nb.total) || 0) + '</span> NEW PACKAGE BOOKING(S) FROM YOUR AGENTS' + ((d.hold && +d.hold.total) ? ' &middot; ' + (+d.hold.total) + ' ON HOLD' : '') + '<span style=\"margin-left:auto\">OPEN &rsaquo;</span></a>' : '') +\n                '<div class=\"sad-tiles\">' + tile('fa-user-tie'")
open(p, 'w').write(s)
