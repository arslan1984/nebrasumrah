import sys
kind, f = sys.argv[1], sys.argv[2]
s = open(f).read()
if "HKTBA281" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:60])
    s = s.replace(a, b)
if kind == 'live':
    sub("onRemove: function () { window.HKTBAON = false; $('#hk-tba-bar').remove(); },", "onRemove: function () { window.HKTBAON = false; $('#hk-tba-bar').remove(); $('.hkp-ov').remove(); /* HKTBA281: no pop-up is left over the next screen */ },")
    sub("$m.on('click', '.bk', function () { if (window.HKTBAON) {", "$m.on('click', '.bk', function () { $('.hkp-ov').remove(); if (window.HKTBAON) {")
else:
    sub("if (this.room === 'Sharing' && !this.share && !this.askedShare) {", "if (!this.tba && this.room === 'Sharing' && !this.share && !this.askedShare) {")
    sub("\n        tbaProof: function () {", "\n        onRemove: function () { $('.hkp-ov').remove(); /* HKTBA281: a pop-up of this screen never stays over the packages page */ },\n\n        tbaProof: function () {")
s += "\n/* HKTBA281 */\n"
open(f, 'w').write(s)
