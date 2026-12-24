import sys
p=sys.argv[1]; s=open(p).read()
a="var pre = null; if (pk) {"
if s.count(a)!=1: sys.exit(1)
s=s.replace(a,"var pre = null; if (pk && acl.checkScope('CPackageLot', 'read') && acl.checkScope('CFlight', 'read')) { /* HKWLC259: preload only when the person may read all of it, so staff never get an Access denied pop-up */")
open(p,'w').write(s)
