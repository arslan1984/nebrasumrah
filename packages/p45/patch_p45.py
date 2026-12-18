import os,sys
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/hk-agenthome.js'
s=open(f,encoding='utf-8').read()
if 'HKAH45' in s:
    print('already'); sys.exit(0)
old="    window.addEventListener('hashchange', function () { setTimeout(check, 60); });"
if s.count(old)!=1:
    print('ANCHOR-MISSING'); sys.exit(2)
new="""    /* HKAH45 - once signed in, the address bar must say /portal/ (not /agent-login): a reload on /agent-login is sent to the public website, which signs the agent out */
    setInterval(function () {
        if (!/\\/agent-login\\/?$/.test(window.location.pathname)) { return; }
        if (!document.querySelector('.navbar .nav-link, #navbar .nav-link')) { return; }
        try { history.replaceState(history.state, '', '/portal/' + (window.location.hash || '')); } catch (e) { /* ignore */ }
    }, 300);
"""
s=s.replace(old,new+old)
open(f,'w',encoding='utf-8').write(s)
print('OK p45')
