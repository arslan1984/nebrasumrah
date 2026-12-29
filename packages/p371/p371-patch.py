#!/usr/bin/env python3
# p371 (HKAL371): hotel rows and flight rows aligned in columns; "/ SIMILAR" no longer doubled. usage: p371-patch.py <receipt6.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKAL371' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep(".hk-rc .hr2 .ct{width:66px;", ".hk-rc .hr2 .ct{flex:0 0 66px;")
rep(".hk-rc .hr2 .hn{flex:1;font-weight:700}", ".hk-rc .hr2 .hn{flex:1 1 0;min-width:0;font-weight:700}")
rep(".hk-rc .hr2 .hd2{width:130px}", ".hk-rc .hr2 .hd2{flex:0 0 150px;text-align:center}")
rep("white-space:nowrap;min-width:60px;text-align:center}", "white-space:nowrap;flex:0 0 86px;min-width:86px;box-sizing:border-box;text-align:center}")
rep("up(h[1]) + ' / SIMILAR</span>", "up(h[1]) + (/SIMILAR/i.test(String(h[1])) ? '' : ' / SIMILAR') + '</span>")
rep(".hk-rc .fr2 .dd{flex:1}", ".hk-rc .fr2 .dd{flex:1 1 0;min-width:0}.hk-rc .fr2 b{flex:0 0 auto}.hk-rc .fr2 .al2{flex:0 0 90px;text-align:right}")
open(path, 'w', encoding='utf-8').write(s + '\n// HKAL371\n')
print('patched')
