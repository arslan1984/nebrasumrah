#!/usr/bin/env python3
# p379 (HKPT379): the $ PACKAGES tag moves into the Group / Package column, next to GROUP, same gold. usage: p379-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKPT379' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)

rep("""'<span class="pkb" title="View package" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '"><b>$</b><small>PACKAGES</small></span>'""",
    """'<span class="gtag pkt" title="View package" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '"><i class="fas fa-dollar-sign"></i>PACKAGES</span>'""")
rep("((!par && ks.length) || eye ? '<div class=\"urs\">'", "((!par && ks.length) ? '<div class=\"urs\">'")
rep("' UR</span>' : '') + eye + '</div>' : ''), /* HKPK378 */", "' UR</span>' : '') + '</div>' : ''), /* HKPK378 HKPT379 */")
rep("pk, me.hotelCell(b),", "(eye ? pk.replace(/<\\/div>$/, eye + '</div>') : pk), me.hotelCell(b),")
rep(".hk-rb .urs{display:flex;", ".hk-rb .pkt{cursor:pointer}.hk-rb .pkt:hover{filter:brightness(1.08)}.hk-rb .urs{display:flex;")
s += "\n/* HKPT379 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
