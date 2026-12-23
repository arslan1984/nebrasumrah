import sys
p=sys.argv[1]; s=open(p).read()
if 'HKRV236' in s: print('already'); sys.exit(0)
FD="""    function fday(v) { /* HKRV236 any date text -> Monday | 28 December 2026 */
        v = String(v || '').trim(); var m = /^(\\d{4})-(\\d{2})-(\\d{2})/.exec(v), d, mo, y;
        if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; } else { m = /^(\\d{1,2})[-\\/](\\d{1,2})[-\\/](\\d{4})/.exec(v); if (!m) { return v; } d = +m[1]; mo = +m[2]; y = +m[3]; }
        var dt = new Date(Date.UTC(y, mo - 1, d)), W = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        return W[dt.getUTCDay()] + ' | ' + (d < 10 ? '0' : '') + d + ' ' + M[mo - 1] + ' ' + y;
    }
"""
a="    function pd(v) {"
if s.count(a)!=1: print('STOP pd',s.count(a)); sys.exit(1)
s=s.replace(a,FD+a)
b="<div><small>' + e(dd.w) + '</small><b>' + e(dd.t) + '</b></div>"
if s.count(b)!=1: print('STOP row',s.count(b)); sys.exit(1)
s=s.replace(b,"<div><small>DATE</small><b>' + e(fday(l.depDate)) + '</b></div>")
c="return W[dt.getUTCDay()] + ' ' + (d < 10 ? '0' : '') + d + ' ' + M[mo - 1] + ' ' + y;"
if 'fdate: function' in s:
    if s.count(c)!=1: print('STOP fdate',s.count(c)); sys.exit(1)
    s=s.replace(c,c.replace("' ' + (d","' | ' + (d",1))
open(p,'w').write(s); print('patched')
