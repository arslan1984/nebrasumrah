import os,sys
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/hk-badge.js'
s=open(f,encoding='utf-8').read()
if 'HKB42' in s:
    print('already'); sys.exit(0)
def rep(old,new,cnt=None):
    global s
    if old not in s:
        print('ANCHOR-MISSING',old[:60]); sys.exit(2)
    s=s.replace(old,new)
# gate: only staff (non-portal) users run the block
i=s.rfind("(function () {\n    'use strict';")
j=s.find("'use strict';",i)+len("'use strict';")
gate="""
    /* HKB42 - agents (portal users) never run this block: no queries, no popup */
    var __ok = null, __ld = false;
    function allowed() {
        if (__ok !== null) { return __ok; }
        if (!__ld && window.Espo && Espo.Ajax) {
            __ld = true;
            Espo.Ajax.getRequest('App/user').then(function (r) { var u = r && r.user; __ok = !(u && u.type === 'portal'); }, function (x) { if (x) { x.errorIsHandled = true; } __ok = false; });
        }
        return false;
    }"""
s=s[:j]+gate+s[j:]
rep("if (busy || document.hidden || !window.Espo || !Espo.Ajax || !navLinks().length) { return; }","if (busy || document.hidden || !window.Espo || !Espo.Ajax || !navLinks().length || !allowed()) { return; }")
rep("function deco() {\n        if (!window.Espo || !Espo.Ajax) { return; }","function deco() {\n        if (!window.Espo || !Espo.Ajax || !allowed()) { return; }")
s=s.replace("function () { return 0; }","function (x) { if (x) { x.errorIsHandled = true; } return 0; }")
s=s.replace(".catch(function () {",".catch(function (x) { if (x) { x.errorIsHandled = true; }")
open(f,'w',encoding='utf-8').write(s)
print('OK p42')
