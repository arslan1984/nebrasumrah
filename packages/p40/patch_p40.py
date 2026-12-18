import sys, os
A = os.environ.get('APP')
f = (A + '/client/custom/src/hk-login2.js') if A else sys.argv[1]
s = open(f, encoding='utf-8').read()
if 'HKP40' in s: print('SKIP'); sys.exit(0)
a = "#hk-bov .bkt{display:flex;gap:6px;flex-wrap:wrap;"
if s.count(a) != 1: print('ANCHOR-MISSING'); sys.exit(1)
css = "#hk-bov .bkhm a.mp{display:inline-block!important;align-self:flex-start!important;width:auto!important;max-width:max-content}/* HKP40: only the words View on map are the link, not the whole row */"
s = s.replace(a, css + a)
open(f, 'w', encoding='utf-8').write(s); print('OK')
