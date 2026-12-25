import sys
p=sys.argv[1]; s=open(p).read()
def sub(a,b):
    global s
    if s.count(a)!=1: sys.exit("anchor %d: %s"%(s.count(a),a[:60]))
    s=s.replace(a,b)
sub("(pr ? pk(pr) + ' each' : '<em>no price for this room</em>')","(k[0] === 'Child' && self.kids.length ? self.kidPr(pk) : (pr ? pk(pr) + ' each' : '<em>no price for this room</em>'))")
sub("        kidTxt: function () {","""        kidPr: function (pk) { /* HKKPR269: the Children price follows the bed choice: with a bed = the adult price, without = the child price */
            var ad = (this.pr.Adult || {})[this.room] || 0, ch = (this.pr.Child || {})[this.room] || 0, w = this.kids.filter(function (z) { return z === 'With'; }).length, o = this.kids.length - w;
            if (w && !o) { return pk(ad || ch) + ' each'; }
            if (o && !w) { return pk(ch) + ' each'; }
            return pk(ad || ch) + ' With Bed<br>' + pk(ch) + ' Without Bed';
        },

        kidTxt: function () {""")
open(p,'w').write(s)
