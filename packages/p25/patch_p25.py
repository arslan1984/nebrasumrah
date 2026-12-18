import sys, os
f = sys.argv[1] if len(sys.argv) > 1 else os.environ['APP'] + '/client/custom/src/hk-login2.js'
s = open(f, encoding='utf-8').read()
if 'HKP25' in s:
    print('SKIP'); sys.exit(0)
a = "if (hc) { hkHotels(hc.getAttribute('data-city')); return; }"
if s.count(a) != 1:
    print('ANCHOR-MISSING'); sys.exit(1)
s = s.replace(a, "if (hc && !e.target.closest('#main, .record, .modal-dialog, .navbar')) { /* HKP25: public site only, never inside the CRM */ hkHotels(hc.getAttribute('data-city')); return; }")
open(f, 'w', encoding='utf-8').write(s); print('OK')
