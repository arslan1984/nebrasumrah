import sys,re
p=sys.argv[1]; s=open(p).read()
if 'hk-agentfix.js' in s: print('already'); sys.exit(0)
a='"client/custom/src/hk-staffhome.js"'
if a not in s: print('anchor missing'); sys.exit(1)
if a not in s: print('anchor missing'); sys.exit(1)
s=s.replace(a, a+',\n  "client/custom/src/hk-agentfix.js"',1)
open(p,'w').write(s); print('patched')
