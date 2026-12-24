import sys
p=sys.argv[1]; s=open(p).read()
if 'HKSEC252' in s: print('already'); sys.exit(0)
a="'<div class=\"pk\"><small>Package' + (nts ? '<span class=\"chip\">' + nts + ' NIGHTS</span>' : '') + (visa"
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
s=s.replace(a,"'<div class=\"pk\"><small>Sector &amp; Travel Date' /* HKSEC252 */ + (visa")
open(p,'w').write(s); print('patched')
