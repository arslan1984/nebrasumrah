import sys
p=sys.argv[1]; s=open(p).read()
if 'HKBOX242' in s: print('already'); sys.exit(0)
a="#hk-pd table th:nth-child(n+3){background:#0b2a5b;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 4px #cfd8ea,0 4px 8px -4px rgba(7,29,66,.55)}"
if s.count(a)!=1: print('STOP anchor',s.count(a)); sys.exit(1)
s=s.replace(a,"#hk-pd table th:nth-child(n+3){background:#0b2a5b;border:1px solid #cfd8ea;box-shadow:0 4px 8px -4px rgba(7,29,66,.55)}#hk-pd table th:nth-child(n+4){border-left:0}/* HKBOX242 */")
b="#hk-pd table th:nth-child(3){border-left:10px solid #fff}"
if s.count(b)!=1: print('STOP anchor2',s.count(b)); sys.exit(1)
s=s.replace(b,"#hk-pd table th:nth-child(3){border-left:10px solid #fff;box-shadow:inset 1px 0 0 #cfd8ea,0 4px 8px -4px rgba(7,29,66,.55)}")
open(p,'w').write(s); print('patched')
