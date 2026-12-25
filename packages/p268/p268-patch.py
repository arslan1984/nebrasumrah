import sys
p=sys.argv[1]; s=open(p).read()
a="Sector &amp; Travel Date'"
if s.count(a)!=1: sys.exit(1)
s=s.replace(a,"Sector &amp; Travel Dates'")
open(p,'w').write(s)
