import sys, os
A = os.environ.get('APP')
f = (A + '/client/custom/src/hk-login2.js') if A else sys.argv[1]
s = open(f, encoding='utf-8').read()
if 'HKP39' in s: print('SKIP'); sys.exit(0)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR-MISSING: ' + a[:70]); sys.exit(1)
    s = s.replace(a, b)
css = ("#hk-bov .bkt button{flex:1 1 0!important;min-width:max-content!important;justify-content:center!important}"
       "#hk-bov .bkt button small{display:inline-block!important;min-width:50px;text-align:center}"
       "#hk-bov .bkt .tot{flex:none!important;min-width:210px;text-align:center;margin-left:0!important}/* HKP39 */")
rep("#hk-bov .bkt{display:flex;gap:6px;flex-wrap:wrap;", css + "#hk-bov .bkt{display:flex;gap:6px;flex-wrap:wrap;")
rep("(C.promo ? C.promo.disc : 0))) + '</span>' : '';", "(C.promo ? C.promo.disc : 0))) + '</span>' : (C.gid ? '<span class=\"tot\" style=\"visibility:hidden\">&nbsp;</span>' : '');")
open(f, 'w', encoding='utf-8').write(s); print('OK')
