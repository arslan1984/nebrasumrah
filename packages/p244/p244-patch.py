import sys
p=sys.argv[1]; s=open(p).read()
a="<h3>Please choose the sharing type</h3><p>This is shown on the booking, the Kurki board and the hotel voucher.</p>"
if 'HKSHP244' in s: print('already'); sys.exit(0)
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
s=s.replace(a,"<h3>Please choose the sharing type</h3><!-- HKSHP244 -->")
open(p,'w').write(s); print('patched')
