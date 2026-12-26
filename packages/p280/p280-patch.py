import sys
kind, f = sys.argv[1], sys.argv[2]
s = open(f).read()
if "HKTBA280" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:60])
    s = s.replace(a, b)

if kind == 'live':
    # the pop-up asks only the rooms; adults / children / infants are chosen on the UR
    a = s.find("'<div style=\"font-weight:700;color:#0b2a5b;margin:12px 0 2px\">PASSENGERS</div>' +")
    k = "stp('c', 'infant', st.infant)) +"
    b = s.find(k)
    if a < 0 or b < a:
        sys.exit("passenger block not found")
    s = s[:a] + s[b + len(k):].lstrip()
    sub("(b + st.infant) + ' &nbsp;(beds ' + b + ' + infants ' + st.infant + ')' + (b > 0 && ad < 1 ? '<br><span style=\"color:#b00020\">At least one adult is needed.</span>' : '')", "b + ' &nbsp;(passenger types are chosen on the UR)'")
    sub("ok = b > 0 && ad >= 1", "ok = b > 0")
    sub("How many of each room type, and how many children and infants?", "How many seats of each room type? Adults, children and infants are chosen on the UR when you add the passengers.")
    s += "\n/* HKTBA280 */\n"
elif kind == 'res':
    sub("line(cnt('Adult') + ' ADULTS &middot; ' + cnt('Child') + ' CHILDREN &middot; ' + cnt('Infant') + ' INFANTS', 'passengers are added later, with passports', '')",
        "line(self.pax.length + ' SEATS HELD', 'adults, children and infants are chosen on the UR, when you add the passengers with their passports', '')")
    s += "\n/* HKTBA280 */\n"
elif kind == 'confirm':
    sub("var ty = X.typeFromDob(d.dob, this.ref()), pax = this.pax, hit = -1;", "var ty = X.typeFromDob(d.dob, this.ref()), pax = this.pax, hit = -1, tb = !!(this.bk && this.bk.tba); /* HKTBA280 */")
    sub("&& p.type === ty && (exact", "&& (p.type === ty || tb) && (exact")
    sub("if (ty && ty !== p.type) { bad.push(", "if (ty && ty !== p.type && self.bk && self.bk.tba) { p.type = ty; } else if (ty && ty !== p.type) { bad.push(")
    s += "\n/* HKTBA280 */\n"
else:
    # server: a TBA seat takes an adult, a child or an infant: the type comes from the passport
    sub("if ($slot && $t && $t !== $slot) {", "if ($slot && $t && $t !== $slot && !$e->get('tba')) { /* HKTBA280 */")
    sub("if ($slot) {\n                $pax[$i]['type'] = $slot;", "if ($e->get('tba') && $t) {\n                $pax[$i]['type'] = $t;\n            } elseif ($slot) {\n                $pax[$i]['type'] = $slot;")
open(f, 'w').write(s)
