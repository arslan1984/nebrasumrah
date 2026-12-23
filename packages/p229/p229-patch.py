import sys
p=sys.argv[1]; s=open(p).read()
a="'visaNumber!=' => [null, '']"
if 'HKMOFA229' in s: print('already'); sys.exit(0)
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
s=s.replace(a,"'visaNumber!=' => '' /* HKMOFA229 */")
open(p,'w').write(s); print('patched')
