import sys
f = sys.argv[1]
s = open(f).read()
if "HKTBA289" in s:
    sys.exit("already")
a = "left: function (b) { var ms ="
if s.count(a) != 1:
    sys.exit("anchor not found")
s = s.replace(a, "left: function (b) { if (b.stage !== 'UR' || b.status !== 'On Hold') { return '-'; } /* HKTBA289: no countdown once the group is confirmed or released */ var ms =")
open(f, 'w').write(s)
