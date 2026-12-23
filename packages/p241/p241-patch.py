import sys
p=sys.argv[1]; s=open(p).read()
if 'HKRATE241' in s: print('already'); sys.exit(0)
def rep(a,b,n=1):
    global s
    if s.count(a)!=n: print('STOP anchor',s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
# 1 no seats on the rate cards
rep("'<small class=\"sx\">' + o.seats + ' seat' + (o.seats === 1 ? '' : 's') + '</small></button></td>'; };","'</button></td>'; }; /* HKRATE241 */")
# 2 no Show more: all rows are shown
rep("cap = 8, flM = 'all'","cap = 1e9, flM = 'all'")
rep("else { flD = v; } cap = 8;","else { flD = v; } cap = 1e9;")
rep("showAll = !showAll; cap = 8;","showAll = !showAll; cap = 1e9;")
# 3 gap before the price columns, each price heading in its own boxed card
rep("/* HKCHIP235 */","/* HKCHIP235 */#hk-pd table th:nth-child(n+3){background:#0b2a5b;box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 4px #cfd8ea,0 4px 8px -4px rgba(7,29,66,.55)}#hk-pd table th:nth-child(3){border-left:10px solid #fff}#hk-pd table td.hn + td.p{border-left:10px solid #fff}")
open(p,'w').write(s); print('patched')
