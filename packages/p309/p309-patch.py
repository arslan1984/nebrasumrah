import sys
p = sys.argv[1]; s = open(p, encoding='utf8').read()
if 'HKGR309' in s: sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:70]))
    s = s.replace(a, b)
if 'HKGR307' not in s: sys.exit("p307 is not installed")
# 1. the group-mode bar becomes a method that the header button can also call
i = s.index("            window.HKTBAON = false; $('#hk-tba-bar').remove();\n            if (window.HKTBAMODE && Date.now() - window.HKTBAMODE < 600000) {")
j = s.index("            var hkRj = function (done)", i)
block = s[i:j]
assert block.count("$('#hk-tba-bar [data-x]')") == 1
s = s[:i] + "            /* HKGR309 */ this.tbaBar();\n" + s[j:]
meth = "        /* HKGR309: the group reservation bar, shown when the agent starts a group reservation (list button or the header button of this page) */\n        tbaBar: function () {\n" + block.replace("            window.HKTBAON = false", "            window.HKTBAON = false", 1) + "            $('.hk-up [data-act=\"grb\"]').toggleClass('on', !!window.HKTBAON);\n        },\n\n"
sub("        afterRender: function () {\n            var self = this; this.css(); this.load();", meth + "        afterRender: function () {\n            var self = this; this.css(); this.load();")
# 2. the header button starts a group reservation here, on this page, instead of opening the list
sub("$r.find('[data-act=\"grb\"]').on('click', function () { window.location.hash = '#CPackageBooking/tba'; });",
    "$r.find('[data-act=\"grb\"]').toggleClass('on', !!window.HKTBAON).on('click', function () { if (window.HKTBAON) { window.HKTBAADD = null; window.HKTBAON = false; $('#hk-tba-bar').remove(); $(this).removeClass('on'); return; } window.HKTBAADD = null; window.HKTBAMODE = Date.now(); self.tbaBar(); /* HKGR309: start here, no trip to the list and back */ });")
sub(".hk-up .hk-grb:hover{filter:brightness(1.06)}", ".hk-up .hk-grb:hover{filter:brightness(1.06)}.hk-up .hk-grb.on{background:#fff;color:#0b2a5b;box-shadow:inset 0 0 0 2px #d9b25f}")
s = s.replace("define(", "/* HKGR309 */\ndefine(", 1)
open(p, 'w', encoding='utf8').write(s); print("patched")
