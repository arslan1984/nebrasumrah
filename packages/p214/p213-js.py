import sys,re
kind,p=sys.argv[1],sys.argv[2]; s=open(p).read()
if kind=='route':
    if 'HKDEPT213' in s: print('route: already'); sys.exit(0)
    a="action === 'review' || action === 'rights')"
    if s.count(a)!=1: print('STOP route anchor',s.count(a)); sys.exit(1)
    s=s.replace(a,"action === 'review' || action === 'rights' || action === 'queue' || action === 'dept')")
    b="        actionRights: function () {"
    if s.count(b)!=1: print('STOP route anchor2'); sys.exit(1)
    s=s.replace(b,"        /* HKDEPT213 */\n        actionQueue: function () {\n            this.main('custom:views/c-package-booking/queue1', {});\n        },\n\n        actionDept: function (options) {\n            this.main('custom:views/c-package-booking/dept1', {id: (options || {}).id, line: (options || {}).line});\n        },\n\n"+b)
elif kind=='review':
    if 'HKDEPT213' in s: print('review: already'); sys.exit(0)
    a="'</small></div></div>';\n                if (i === 3) { h += me.holdHtml(rs); }"
    if s.count(a)!=1: print('STOP review anchor',s.count(a)); sys.exit(1)
    b="'</small>' + (i !== 3 && i !== 6 ? ' <a href=\"#CPackageBooking/dept/id=' + me.bid + '&line=' + i + '\" style=\"font-weight:700;color:#0b2a5b\">Open workspace</a>' : '') + '</div></div>'; /* HKDEPT213 */\n                if (i === 3) { h += me.holdHtml(rs); }"
    s=s.replace(a,b)
open(p,'w').write(s); print(kind,'patched')
