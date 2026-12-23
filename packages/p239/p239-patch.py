import sys,os
p=sys.argv[1]; s=open(p).read(); name=os.path.basename(p)
if 'HKPIPE239' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',name,s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
FPD="        fpd: function (d) { /* HKPIPE239 Monday | 28 December 2026 */ if (!d) { return ''; } var p = String(d).split('-'); if (p.length < 3) { return String(d); } return this.wday(d) + ' | ' + p[2].slice(0, 2) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+p[1] - 1] + ' ' + p[0]; },\n"
if name=='live9.js':
    rep("        wday: function (d) { if (!d) { return ''; } var p = d.split('-'); return ['Sunday'", FPD+"        wday: function (d) { if (!d) { return ''; } var p = d.split('-'); return ['Sunday'")
    rep("var dl = function (d) { return self.wday(d).slice(0, 3) + ' ' + d.slice(8) + ' ' + MN[+d.slice(5, 7) - 1]; };","var dl = function (d) { return self.fpd(d); };")
    rep("var fl = function (d) { return self.wday(d) + ' ' + d.slice(8) + ' ' + MF[+d.slice(5, 7) - 1] + ' ' + d.slice(0, 4); },","var fl = function (d) { return self.fpd(d); },")
    rep("bits.push(this.wday(q.d) + ' ' + q.d.slice(8) + ' ' + MN[+q.d.slice(5, 7) - 1]);","bits.push(this.fpd(q.d));")
elif name=='live3.js':
    rep("        dlab: function (d) { return this.wday(d).slice(0, 3).toUpperCase() + ' ' + this.fd(d); },",
        FPD+"        dlab: function (d) { return this.fpd(d); },")
elif name=='receipt6.js':
    rep("[dt.getDay()] + ' ' + p[2] + ' ' + ['January'","[dt.getDay()] + ' | ' + p[2] + ' ' + ['January'")
    s=s.replace("var p = d.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);","var p = d.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]); /* HKPIPE239 */",1)
else: print('STOP name'); sys.exit(1)
open(p,'w').write(s); print('patched',name)
