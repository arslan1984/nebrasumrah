import os,sys
A=os.environ.get('APP','/var/www/espocrm')
f=A+'/client/custom/src/hk-agenthome.js'
s=open(f,encoding='utf-8').read()
if 'HKAH44' in s:
    print('already'); sys.exit(0)
old="if (ST !== 1 || !onHome()) { return; }\n        var s = sig(), seen = '';"
if s.count(old)!=1:
    print('ANCHOR-MISSING'); sys.exit(2)
s=s.replace(old,"if (ST !== 1 || !onHome()) { return; }\n        if (!document.querySelector('.navbar .nav-link, #navbar .nav-link')) { return; } /* HKAH44: the page router is not ready until the menu is drawn */\n        var s = sig(), seen = '';")
open(f,'w',encoding='utf-8').write(s)
print('OK p44')
