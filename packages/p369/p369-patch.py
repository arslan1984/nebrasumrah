#!/usr/bin/env python3
# p369 (HKCF369): a confirmed reservation (UR) shows the green CONFIRMED box like the confirmed PDF, with no "reservation only" text. usage: p369-patch.py <receipt6.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKCF369' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("'</h2><div class=\"nt2\">' + note + '</div>' + info +",
    "'</h2>' + (/^confirmed/i.test(String(fw.status || '')) ? '<div class=\"nt2 ok\"><span class=\"okp\">CONFIRMED</span></div>' : '<div class=\"nt2\">' + note + '</div>') + info + /* HKCF369 */")
rep("'.hk-rc .fr2{display:flex;", "'.hk-rc .nt2.ok{background:#eaf6ee;border-color:#1f8f4e;padding:9px 14px}.hk-rc .okp{background:#1f7a4a;color:#fff;border-radius:16px;padding:5px 18px;font-weight:700;font-size:12px;letter-spacing:.5px}' +\n                '.hk-rc .fr2{display:flex;")
open(path, 'w', encoding='utf-8').write(s + '\n// HKCF369\n')
print('patched')
