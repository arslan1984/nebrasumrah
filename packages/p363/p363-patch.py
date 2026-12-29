#!/usr/bin/env python3
# p363 (HKHM363): the Home menu item no longer disappears for agents. usage: p363-patch.py <home|badge> <file>
import sys
mode, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKHM363' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'home':
    rep("        mine.classList.toggle('active', on);\n        var aa = mine.querySelector('a');",
        "        mine.classList.remove('hk-db-off', 'hk-lv-off', 'hk-pb-off', 'hk-gb-off', 'hk-py-off'); /* HKHM363: a Home copy made after the Dashboard item was hidden stayed hidden */\n        mine.classList.toggle('active', on);\n        var aa = mine.querySelector('a');")
elif mode == 'badge':
    rep("if (r && b) { return /UR/.test(r.textContent) && /UB/.test(b.textContent); }",
        "if (r && b) { return /UR/.test(r.textContent) && /UB/.test(b.textContent) && (!!document.querySelector('#navbar li[data-hkhome]') || Date.now() - nfT > 2000); } /* HKHM363 */")
else:
    sys.exit(1)
open(path, 'w', encoding='utf-8').write(s + '\n// HKHM363\n')
print('patched')
