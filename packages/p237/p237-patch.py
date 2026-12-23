import sys
p=sys.argv[1]; s=open(p).read()
if 'HKSEAT237' in s: print('already'); sys.exit(0)
a="</b>) &nbsp;of <b>' + this.avail + '</b> available</div>"
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
s=s.replace(a,"</b>)</div><!-- HKSEAT237 -->")
open(p,'w').write(s); print('patched')
