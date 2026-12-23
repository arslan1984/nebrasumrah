import sys
p=sys.argv[1]; s=open(p).read()
a=".hk-bk .fr .bg2{font-size:12px;color:#64748b;font-weight:600}"
b=".hk-bk .fr .bg2{font-size:15px;color:#0b2a5b;font-weight:800;background:#f6ecd2;border-radius:99px;padding:3px 12px;white-space:nowrap}/* HKBAG231 */"
if 'HKBAG231' in s: print('already'); sys.exit(0)
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
open(p,'w').write(s.replace(a,b)); print('patched')
