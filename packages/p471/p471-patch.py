#!/usr/bin/env python3
# p471 (HKTV471): approved booking: no HOLD RATES bar, no "Umrah Package Invoice" title, top box says APPROVED FOR TRAVELLING
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKTV471' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("wm + '<h2>' + title + '</h2>' +", "wm + (fw.stage === 'TV' ? '' : '<h2>' + title + '</h2>') /* HKTV471 */ +")
rep("(fw.stage === 'TV' ? 'APPROVED' : 'ON ACCOUNT')", "(fw.stage === 'TV' ? 'APPROVED FOR TRAVELLING' : 'ON ACCOUNT')")
rep("require(['custom:hk-grlock'], function (L) { L.mark($r, b, {before: '.hk-rc', footer: st === 'final'}); }); /* HKGR318 */", "if (b.stage !== 'TV') { require(['custom:hk-grlock'], function (L) { L.mark($r, b, {before: '.hk-rc', footer: st === 'final'}); }); } /* HKGR318 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
