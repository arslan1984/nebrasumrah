import os,sys
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/hk-agenthome.js'
s=open(f,encoding='utf-8').read()
if 'HKAH49' in s:
    print('already'); sys.exit(0)
old="    window.addEventListener('hashchange', function () { setTimeout(check, 60); });"
if s.count(old)!=1:
    print('ANCHOR-MISSING'); sys.exit(2)
new="""    /* HKAH49 - signed in on the /agent-login address: that page is the public website, whose menu links open the website and drop the session. Move to the real portal page once, with a full page load. */
    var movedP = false;
    setInterval(function () {
        if (movedP || !/\\/agent-login\\/?$/.test(window.location.pathname)) { return; }
        if (!document.querySelector('.navbar .nav-link, #navbar .nav-link')) { return; }
        try { if (!localStorage.getItem('espo-user-auth')) { return; } } catch (e) { return; }
        movedP = true;
        window.location.replace('/portal/' + (window.location.hash || ''));
    }, 150);
"""
s=s.replace(old,new+old)
open(f,'w',encoding='utf-8').write(s)
print('OK p49')
