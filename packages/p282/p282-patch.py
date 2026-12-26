import sys
f = sys.argv[1]
s = open(f).read()
if "HKTBA282" in s:
    sys.exit("already")
a = "require(['custom:hk-pax3'], function (X) {\n                var beds = function"
if s.count(a) != 1:
    sys.exit("anchor not found")
s = s.replace(a, "if (!$('#hk-ovz').length) { $('head').append('<style id=\"hk-ovz\">.hkp-ov{z-index:20100!important}</style>'); } /* HKTBA282: the pop-up always sits above the options screen, even if that screen is redrawn by the live refresh */\n            " + a)
s += "\n/* HKTBA282 */\n"
open(f, 'w').write(s)
