import sys
p=sys.argv[1]; s=open(p).read()
def sub(a,b):
    global s
    if s.count(a)!=1: sys.exit("anchor %d: %s"%(s.count(a),a[:60]))
    s=s.replace(a,b)
sub("<small>Pays the adult price' + (ad ? ' \\u00b7 ' + nf(ad) : '') + '</small>","<small>' + nf(ad || ch) + '</small><!-- HKKRT270 -->")
sub("<small>Pays the child price' + (ch ? ' \\u00b7 ' + nf(ch) : '') + '</small>","<small>' + nf(ch) + '</small>")
open(p,'w').write(s)
