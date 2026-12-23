import sys
p=sys.argv[1]; s=open(p).read()
if 'HKCITY240' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
# 1 departing city = first departure only (LYP-DXB counts as LYP)
rep("if (skip !== 'city' && q.city && ((g.out[0] || {}).depCode || '') !== q.city) { return false; }",
    "if (skip !== 'city' && q.city && String((g.out[0] || {}).depCode || '').split('-')[0] !== q.city) { return false; } /* HKCITY240 */")
rep("var c = (g.out[0] || {}).depCode; if (c) { ct[c] = (ct[c] || 0) + 1; } });",
    "var c = String((g.out[0] || {}).depCode || '').split('-')[0]; if (c) { ct[c] = (ct[c] || 0) + 1; } });")
# 2 airline names with a space: FLY DUBAI, FLY NAS
rep("var aname = function (k) { return (/^PAKISTAN INTERNATIONAL/.test(k) ? 'PIA' : k) + (ac[k] ? ' (' + ac[k] + ')' : ''); },",
    "var aname = function (k) { return (/^PAKISTAN INTERNATIONAL/.test(k) ? 'PIA' : String(k).replace(/^FLY(DUBAI|NAS)$/i, 'FLY $1').toUpperCase()) + (ac[k] ? ' (' + ac[k] + ')' : ''); },")
# 3 Madinah hotels: Markazia first, then by metres, shuttle last
rep("Object.keys(ms).sort().map(function (k) { return {v: k, name: ms[k], ch: mch(k)}; })",
    "Object.keys(ms).sort(function (x, y) { var rk = function (k) { var m = hm(ms[k]), mt = (m && m.m) || parseInt(String(mdd[k] || '').replace(/[^\\d]/g, ''), 10) || 0, sh = m && m.shuttle; return [/MARKAZIA/i.test(ms[k]) ? 0 : (sh ? 3 : (mt ? 1 : 2)), mt]; }, a = rk(x), b = rk(y); return a[0] - b[0] || a[1] - b[1] || (ms[x] < ms[y] ? -1 : 1); }).map(function (k) { return {v: k, name: ms[k], ch: mch(k)}; })")
open(p,'w').write(s); print('patched')
