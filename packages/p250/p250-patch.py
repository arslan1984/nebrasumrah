import sys
p=sys.argv[1]; s=open(p).read()
if 'HKURS250' in s: print('already'); sys.exit(0)
a="<div><small>Available seats</small><b class=\"big\">' + this.avail + '</b></div>"
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
s=s.replace(a,"<div><small>Reserved seats</small><b class=\"big\">' + (parseInt((this.bk || {}).seats, 10) || this.pax.length) + '</b></div><!--HKURS250-->")
open(p,'w').write(s); print('patched')
