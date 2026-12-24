import sys
p=sys.argv[1]; s=open(p).read()
a=".hk-q td.c{text-align:center}"
if s.count(a)!=1: sys.exit(1)
s=s.replace(a,".hk-q td.c,.hk-q th.c{text-align:center}.hk-q th,.hk-q td{vertical-align:middle}/* HKQAL260 */")
open(p,'w').write(s)
