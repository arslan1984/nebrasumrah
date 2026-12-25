import sys
p=sys.argv[1]; s=open(p).read()
def sub(a,b):
    global s
    if s.count(a)!=1: sys.exit("anchor %d: %s"%(s.count(a),a[:50]))
    s=s.replace(a,b)
sub("fdate: function (v) {","fdateH: function (v) { /* HKPIPE265: weekday in a fixed column so the | and the dates line up */ var t = this.fdate(v), q = String(t).split(' | '), x = function (z) { return String(z).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }; return q.length === 2 ? '<span class=\"wd\">' + x(q[0]) + '</span> | ' + x(q[1]) : x(t); },\n        fdate: function (v) {")
sub("'<em><u>DEPARTURE</u>' + e(self.fdate(g.departureDate)) + '</em>' + (rv ? '<em><u>RETURN</u>' + e(self.fdate(inb[0].depDate)) + '</em>' : '')",
    "'<em><u>DEPARTURE</u>' + self.fdateH(g.departureDate) + '</em>' + (rv ? '<em><u>RETURN</u>' + self.fdateH(inb[0].depDate) + '</em>' : '')")
sub(".hk-bk .sum em u{text-decoration:none;",".hk-bk .sum em .wd{display:inline-block;min-width:5.3em;text-align:right}.hk-bk .sum em u{text-decoration:none;")
open(p,'w').write(s)
