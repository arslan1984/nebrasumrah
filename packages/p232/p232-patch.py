import sys
p=sys.argv[1]; s=open(p).read()
if 'HKFULLDATE232' in s: print('already'); sys.exit(0)
R=[("e(fs(q.cd || today) + (q.cd && q.fx ? ' ±2 days' : ''))","e(fl(q.cd || today) + (q.cd && q.fx ? ' ±2 days' : '')) /* HKFULLDATE232 */"),
(".hk-up .mfb .dtb{width:100%;height:44px;border:1px solid #d9dfeb;border-radius:10px;padding:0 28px 0 10px;",".hk-up .mfb .dtb{width:100%;min-height:44px;border:1px solid #d9dfeb;border-radius:10px;padding:5px 28px 5px 10px;"),
("white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative}.hk-up .mfb .dtb:after{content:\"\";position:absolute;right:11px;top:17px;","white-space:normal;line-height:1.25;position:relative}.hk-up .mfb .dtb:after{content:\"\";position:absolute;right:11px;top:50%;margin-top:-6px;")]
for a,b in R:
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:60]); sys.exit(1)
    s=s.replace(a,b)
open(p,'w').write(s); print('patched')
