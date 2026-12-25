import sys
p=sys.argv[1]; s=open(p).read()
for a,b in [("Men with men, women with women","Men with Men, Women with Women"),("Family members together","Family with Family")]:
    if s.count(a)!=1: sys.exit(1)
    s=s.replace(a,b)
s=s.replace("Women with Women","Women with Women",1)
open(p,'w').write(s)
