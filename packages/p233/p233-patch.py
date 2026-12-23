import sys,re
p=sys.argv[1]; s=open(p).read()
if 'HKFILT233' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
# 1 default duration range
rep("return ds[21] ? 21 : mx; }","return '18-22'; /* HKFILT233 */ }")
# 2 duration filter
rep("if (q.n && g.days !== q.n) { return false; }","if (q.n) { var rg = ({'18-22': [18, 22], '14-17': [14, 17], '28-29': [28, 29]})[q.n]; if (rg && (g.days < rg[0] || g.days > rg[1])) { return false; } }")
rep("if (['p', 'n', 'dist'].indexOf(k) > -1)","if (['p', 'dist'].indexOf(k) > -1)")
# 3 duration dropdown
m=re.search(r"var dh2 = Object\.keys\(dset\).*?\.join\(''\);",s)
assert m and len(re.findall(r"var dh2 = Object\.keys\(dset\)",s))==1
s=s.replace(m.group(0),"var dh2 = [['18-22', '18 \u2013 22 days'], ['14-17', '14 \u2013 17 days'], ['28-29', '28 \u2013 29 days'], ['all', 'All durations']].map(function (x) { return op(x[0], x[1], q.n); }).join('');")
rep("sel('n', 'PACKAGES', dh2, 0)","sel('n', 'PACKAGE DURATION', dh2, 0)")
rep("if (q.n) { bits.push(q.n + ' days'); }","if (q.n) { bits.push(q.n === 'all' ? 'all durations' : q.n.replace('-', ' \u2013 ') + ' days'); }")
# 4 cities in full
rep("FSD: 'Faisalabad'},","FSD: 'Faisalabad', LYP: 'Faisalabad', DXB: 'Dubai', SHJ: 'Sharjah', AUH: 'Abu Dhabi', DOH: 'Doha', JED: 'Jeddah', MED: 'Madinah', RUH: 'Riyadh', DMM: 'Dammam', KWI: 'Kuwait', BAH: 'Bahrain', MCT: 'Muscat', IST: 'Istanbul', SKZ: 'Sukkur', GWD: 'Gwadar', RYK: 'Rahim Yar Khan', BHV: 'Bahawalpur'},\n        cityName: function (k) { var self = this; return String(k).split('-').map(function (c) { return (self.CITY[c] || c) + ' (' + c + ')'; }).join(' - '); },")
rep("op(k, (self.CITY[k] || k) + ' (' + k + ')', q.city)","op(k, self.cityName(k), q.city)")
# 5 airlines
rep("var as = {}, ms = {}, mdd = {}; self.cards.forEach(function (g) { as[g.airline] = 1;","var as = {}, ac = {}, ms = {}, mdd = {}; self.cards.forEach(function (g) { as[g.airline] = 1; if (!ac[g.airline]) { ac[g.airline] = (g.out[0] || {}).flightCode || ''; }")
rep("hItems[0].name = 'Any hotel'; this._cm = cm;","hItems[0].name = 'Any hotel'; this._cm = cm;\n            var aname = function (k) { return (/^PAKISTAN INTERNATIONAL/.test(k) ? 'PIA' : k) + (ac[k] ? ' (' + ac[k] + ')' : ''); }, arank = function (k) { return /^SAUDI/.test(k) ? 0 : (/^PAKISTAN INTERNATIONAL/.test(k) ? 1 : 2); };")
rep("Object.keys(as).sort().map(function (k) { return op(k, k, q.a); }).join('')","Object.keys(as).sort(function (x, y) { return arank(x) - arank(y) || (aname(x) < aname(y) ? -1 : 1); }).map(function (k) { return op(k, aname(k), q.a); }).join('')")
# 6 shuttle chip same colour as the metre chip
rep(".hk-up .ri .ch.sh{background:#0b2a5b;color:#d9b25f}",".hk-up .ri .ch.sh{background:#f6e7c1}")
open(p,'w').write(s); print('patched')
