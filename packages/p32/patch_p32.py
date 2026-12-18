import sys, os
A = os.environ.get('APP')
f = (A + '/' if A else sys.argv[1] + '/') + 'client/custom/src/hk-badge.js'
s = open(f, encoding='utf-8').read()
if 'HKB32' in s: print('SKIP'); sys.exit(0)
i = s.find('/* HKB31')
if i < 0: print('ANCHOR-MISSING HKB31'); sys.exit(1)
s = s[:i] + open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hkb32.js'), encoding='utf-8').read()
open(f, 'w', encoding='utf-8').write(s); print('OK')
