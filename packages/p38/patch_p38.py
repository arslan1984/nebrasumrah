import sys, os
A = os.environ.get('APP')
f = (A + '/client/custom/src/hk-login2.js') if A else sys.argv[1]
s = open(f, encoding='utf-8').read()
if 'HKP38' in s: print('SKIP'); sys.exit(0)
a = "if ((b = t.closest('[data-cstep]'))) { S.cu.step = b.getAttribute('data-cstep'); drawCustom(); return; }"
if s.count(a) != 1: print('ANCHOR-MISSING'); sys.exit(1)
n = "if ((b = t.closest('[data-cstep]'))) { /* HKP38: keep the step bar where it is, no jump to the top */ var kb0 = ov.querySelector('.bkt'), ky0 = kb0 ? kb0.getBoundingClientRect().top : null; S.cu.step = b.getAttribute('data-cstep'); drawCustom(); if (ky0 !== null) { var kb1 = ov.querySelector('.bkt'); if (kb1) { ov.scrollTop += kb1.getBoundingClientRect().top - ky0; } } return; }"
s = s.replace(a, n)
open(f, 'w', encoding='utf-8').write(s); print('OK')
