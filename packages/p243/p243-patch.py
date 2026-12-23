import sys
p=sys.argv[1]; s=open(p).read()
if 'HKBIG243' in s: print('already'); sys.exit(0)
a="/* HKBOX242 */"
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
s=s.replace(a,a+"#hk-pd table td.p{padding:6px 7px}#hk-pd table td.p .bk{padding:14px 2px;border-radius:12px}#hk-pd table td.p .bk b{font-size:17px;line-height:1.1}#hk-pd table td.p .bk small{font-size:11px}/* HKBIG243 */")
open(p,'w').write(s); print('patched')
