import os,sys
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/hk-agenthome.js'
s=open(f,encoding='utf-8').read()
if 'HKAH43' in s:
    print('already'); sys.exit(0)
def rep(old,new):
    global s
    if s.count(old)!=1:
        print('ANCHOR-MISSING',old[:70]); sys.exit(2)
    s=s.replace(old,new)
rep("if (!document.querySelector('.navbar .nav-link, #navbar .nav-link')) { return; } /* not signed in yet */",
    "try { if (!localStorage.getItem('espo-user-auth')) { return; } } catch (e) { return; } /* not signed in yet (HKAH43: no wait for the menu) */")
rep("if (ST === -1 || !onHome()) { return false; }",
    "if (ST === -1 || !(onHome() || (window.location.hash || '') === '#Welcome')) { return false; } /* HKAH43: stay hidden until the cards are shown */")
rep("    setInterval(pend, 80);",
    "    setInterval(pend, 40);\n    setInterval(function () { if (ST === 0) { load(); } }, 40); /* HKAH43: ask who is signed in at once */")
open(f,'w',encoding='utf-8').write(s)
print('OK p43')
