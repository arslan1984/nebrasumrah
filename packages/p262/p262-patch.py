import sys
p=sys.argv[1]; s=open(p).read()
a="(i !== 3 && i !== 6 && rs.mine.indexOf(i) >= 0 ?"
b="(i !== 6 ?"
if s.count(a)==1:
    s=s.replace(a,"(i !== 6 && rs.mine.indexOf(i) >= 0 ? /* HKHOT262: the Hotel line gets its workspace too (Mark booked by hand) */")
elif s.count(b)==1:
    s=s.replace("(i !== 3 && i !== 6 ?","(i !== 6 ? /* HKHOT262 */")
else:
    sys.exit(1)
open(p,'w').write(s)
