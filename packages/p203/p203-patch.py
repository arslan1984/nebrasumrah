import sys
p = sys.argv[1]
s = open(p).read()
if 'padding:78px 7vw 36px 18px' in s:
    print('already patched'); sys.exit(0)
reps = [
 ("align-items:center;justify-content:flex-end;padding:18px 7vw 18px 18px;overflow:auto;",
  "align-items:flex-start;justify-content:flex-end;padding:78px 7vw 36px 18px;overflow:auto;"),
 ("#hk-ov2{justify-content:center;padding:18px}",
  "#hk-ov2{justify-content:center;padding:78px 18px 24px}"),
]
for a, b in reps:
    if s.count(a) != 1:
        print('STOP: file not as expected: ' + a[:40]); sys.exit(1)
    s = s.replace(a, b)
k = "'#hk-ov2 .msg{margin-top:12px;font-size:14px;min-height:18px}' +"
if s.count(k) != 1:
    print('STOP: msg rule not found'); sys.exit(1)
add = k + "\n        '#hk-ov2 .bx{margin:auto 0;padding:22px 28px 24px}#hk-ov2 h3{font-size:26px}#hk-ov2 label{margin:8px 0 3px}#hk-ov2 input{height:40px}#hk-ov2 .go{margin-top:14px;height:44px}#hk-ov2 .msg{margin-top:6px}' +"
s = s.replace(k, add)
open(p, 'w').write(s)
print('patched')
