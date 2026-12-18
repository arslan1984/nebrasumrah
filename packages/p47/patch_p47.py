import os,sys,re
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/hk-agenthome.js'
s=open(f,encoding='utf-8').read()
if 'HKAH47' in s:
    print('already'); sys.exit(0)
i=s.find('    /* HKAH45')
j=s.find("    window.addEventListener('hashchange'",i)
if i<0 or j<0:
    print('ANCHOR-MISSING'); sys.exit(2)
s=s[:i]+"    /* HKAH47: the address bar is no longer rewritten in the page (it stopped the page router after a login); the server now sends a signed-in agent from /agent-login to /portal/ */\n"+s[j:]
open(f,'w',encoding='utf-8').write(s)
print('OK p47')
