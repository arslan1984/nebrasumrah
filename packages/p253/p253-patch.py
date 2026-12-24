import sys
p=sys.argv[1]; s=open(p).read()
if 'HKSORT253' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:70]); sys.exit(1)
    s=s.replace(a,b)
rep("                self.draw();\n                var bm = self.bedMsg(idxs);",
    "                if (!badI.length && !none.length) { var tch = idxs.map(function (i) { return self.pax[i]; }); self.sortPax(); idxs = tch.map(function (o) { return self.pax.indexOf(o); }); } /* HKSORT253 */\n                self.draw();\n                var bm = self.bedMsg(idxs);")
rep("        seatN: function () {",
    "        sortPax: function () { /* adults: men first, then women; then children; then infants (older reservations with a fixed gender per place keep their order) */\n            if (this.pax.some(function (p) { return p.slotSex; })) { return; }\n            var tr = {Adult: 0, Child: 1, Infant: 2}, sr = {M: 0, F: 1}, g = function (p) { return sr[p.sex] != null ? sr[p.sex] : 2; };\n            this.pax = this.pax.map(function (p, i) { return {p: p, i: i}; }).sort(function (x, y) { return ((tr[x.p.type] || 0) - (tr[y.p.type] || 0)) || (g(x.p) - g(y.p)) || (x.i - y.i); }).map(function (o) { return o.p; });\n        },\n\n        seatN: function () {")
open(p,'w').write(s); print('patched')
