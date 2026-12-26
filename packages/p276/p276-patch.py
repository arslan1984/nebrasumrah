import sys
f, snap = sys.argv[1], open(sys.argv[2]).read()
s = open(f).read()
a = s.find("        tbaSnap: function")
b = s.find("        details: function (key) {")
assert a > 0 and b > a and s.count("        tbaSnap: function") == 1 and s.count("        details: function (key) {") == 1, "anchors"
s = s[:a] + snap + s[b:]
s += "" if "HKTBA276" in s else "\n/* HKTBA276 */\n"
open(f, 'w').write(s)
