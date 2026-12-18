import sys, os
A = os.environ.get('APP')
f = (A + '/client/custom/src/hk-login2.js') if A else sys.argv[1]
s = open(f, encoding='utf-8').read()
if 'HKP35' in s: print('SKIP'); sys.exit(0)
a = "#hk-bov .bkim i+i{border-radius:38px 16px 38px 16px;margin-top:16px}"
if s.count(a) != 1: print('ANCHOR-MISSING'); sys.exit(1)
b = "#hk-bov .bkim i+i{border-radius:38px 16px 38px 16px;margin-top:0}#hk-bov .bkim{align-items:center}#hk-bov .bkmain>.bkc{align-self:stretch;margin-bottom:0}/* HKP35 */"
s = s.replace(a, b)
open(f, 'w', encoding='utf-8').write(s); print('OK')
