import sys
kind, f = sys.argv[1], sys.argv[2]
s = open(f).read()
if "HKTBA278" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:50])
    s = s.replace(a, b)
if kind == 'live':
    # the heavy PDF capture starts only after the Hold Seats screen is on the page, so the screen opens at once
    sub(".then(function () {\n                $('body').append($c);",
        ".then(function () { return new Promise(function (ok) { var n = 0, t = setInterval(function () { if (document.querySelector('[data-tbaname]') || ++n > 40) { clearInterval(t); setTimeout(ok, 250); } }, 100); }); }).then(function () { /* HKTBA278 */\n                $('body').append($c);")
else:
    # Back from the Hold Seats screen keeps the TBA mode on
    sub("$r.find('[data-act=\"back\"]').on('click', function () { window.location.hash = '#CPackage/live'; });",
        "$r.find('[data-act=\"back\"]').on('click', function () { if (self.tba) { window.HKTBAMODE = Date.now(); } /* HKTBA278 */ window.location.hash = '#CPackage/live'; });")
    s += "\n/* HKTBA278 */\n"
open(f, 'w').write(s)
