import sys, re, base64, os
f = sys.argv[1]; d = sys.argv[2]
s = open(f).read()
if "HKSVG291" in s:
    sys.exit("already")
def uri(n):
    return "data:image/svg+xml;base64," + base64.b64encode(open(os.path.join(d, n), "rb").read()).decode()
n = 0
def rep(m):
    global n
    n += 1
    return m.group(1) + "'" + uri("logo-kaaba.svg" if m.group(2).endswith("LGK") else "logo-dome.svg") + "'"
s = re.sub(r"((\b(?:HK)?LG[KM])\s*=\s*)'data:image/png;base64,[A-Za-z0-9+/=]+'", rep, s)
if f.endswith("welcome/index.js") or f.endswith("index.js"):
    for a, b in (("logo-kaaba.png", "logo-kaaba.svg"), ("logo-dome.png", "logo-dome.svg")):
        if s.count(a) != 1:
            sys.exit("anchor not found: " + a)
        s = s.replace(a, b); n += 1
if n != 2:
    sys.exit("expected 2 replacements, got %d" % n)
s += "\n/* HKSVG291 */\n"
open(f, "w").write(s)
