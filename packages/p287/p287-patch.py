import sys
f = sys.argv[1]
s = open(f).read()
if "HKTBA287" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:70])
    s = s.replace(a, b)
# 1. prices for the child pop-up, and the hold screen code is loaded already while the agent answers the pop-ups
sub("rooms.forEach(function (r) { st.rooms[r] = 0; });\n            if (!$('#hk-ovz')",
    "var pk = function (v) { v = $.trim(v || ''); return v && v !== '-' ? 'PKR ' + v : ''; }, adP = pk($b.find('b').first().text()), chP = '', rmN = String($b.attr('data-room') || '').toUpperCase(); /* HKTBA287: the child pop-up shows the prices like the Umrah package */\n            $m.find('.ps .ch').each(function () { var t = $(this).text(); if (/Child Without Bed/i.test(t)) { chP = pk(t.replace(/^[^:]*:/, '')); } });\n            try { require(['custom:views/c-package-booking/reserve7'], function () {}); } catch (x) {} /* the hold screen code loads while the pop-ups are answered */\n            rooms.forEach(function (r) { st.rooms[r] = 0; });\n            if (!$('#hk-ovz')")
sub("CHILD WITH BED<small>adult room price</small></button><button data-v=\"Without\">CHILD WITHOUT BED<small>child price</small></button>",
    "CHILD WITH BED<small>' + (adP || 'adult room price') + '</small></button><button data-v=\"Without\">CHILD WITHOUT BED<small>' + (chP || 'child price') + '</small></button>")
h = "<h3>Child ' + (st.childWith + st.childWo + 1) + ': Please Choose</h3>"
sub(h, h + "' + (rmN ? '<p style=\"margin:0 0 6px;color:#6b6b6b;font-size:12px\">Prices for the ' + rmN + ' room</p>' : '') + '")
# 2. Continue: a message while the hold screen opens, and it always opens
sub("window.location.hash = '#CPackageBooking/book/id=' + id + '&tba=1'; close(); closeM();",
    "var tg = '#CPackageBooking/book/id=' + id + '&tba=1'; /* HKTBA287 */\n                            $('#hk-tbaload').remove(); $('body').append('<div id=\"hk-tbaload\" style=\"position:fixed;left:0;top:0;right:0;bottom:0;z-index:20200;background:rgba(11,42,91,.45);display:flex;align-items:center;justify-content:center\"><div style=\"background:#fff;border:2px solid #d9b25f;border-radius:12px;padding:18px 28px;font:700 15px Arial,sans-serif;color:#0b2a5b;text-align:center\">OPENING THE HOLD SCREEN...<br><small style=\"font-weight:400;color:#6b6b6b\">Please wait a moment</small></div></div>');\n                            var tn = 0, tv = setInterval(function () { if (document.querySelector('[data-tbaname]') || ++tn > 120) { clearInterval(tv); $('#hk-tbaload').remove(); } }, 250);\n                            if (window.location.hash === tg) { window.location.hash = '#CPackage/live'; setTimeout(function () { window.location.hash = tg; }, 40); } else { window.location.hash = tg; }\n                            close(); closeM();")
s += "\n/* HKTBA287 */\n"
open(f, 'w').write(s)
