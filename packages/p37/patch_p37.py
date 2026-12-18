import sys, os
A = os.environ.get('APP')
f = (A + '/client/custom/src/hk-login2.js') if A else sys.argv[1]
s = open(f, encoding='utf-8').read()
if 'HKP37' in s: print('SKIP'); sys.exit(0)
a = "#hk-bov .nn{display:inline-flex!important;align-items:center;gap:7px;float:right;font-size:13px}"
if s.count(a) != 1: print('ANCHOR-MISSING'); sys.exit(1)
s = s.replace(a, "#hk-bov .nn{display:flex!important;align-items:center;gap:7px;float:none!important;width:100%;justify-content:flex-end;margin:0 0 6px;font-size:13px}/* HKP37 */")
open(f, 'w', encoding='utf-8').write(s); print('OK')
