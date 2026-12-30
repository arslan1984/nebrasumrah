#!/usr/bin/env python3
# p378 (HKPK378): the $ PACKAGES box becomes a small $ icon with PACKAGES under it, placed next to the "N UR" drop-down under the UR number. usage: p378-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKPK378' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)

rep("""+ '</span>' + eye + '</div>' + (!por && b.agentName ? '<div class="sm2">' + e(b.agentName) + '</div>' : '') + (!par && ks.length ? '<div><span class="kt" data-kt="' + e(b.id) + '" title="Show or hide the bookings of this UR"><i class="fas fa-chevron-' + (op ? 'down' : 'right') + '"></i>' + ks.length + ' UR</span></div>' : ''),""",
    """+ '</span></div>' + (!por && b.agentName ? '<div class="sm2">' + e(b.agentName) + '</div>' : '') + ((!par && ks.length) || eye ? '<div class="urs">' + (!par && ks.length ? '<span class="kt" data-kt="' + e(b.id) + '" title="Show or hide the bookings of this UR"><i class="fas fa-chevron-' + (op ? 'down' : 'right') + '"></i>' + ks.length + ' UR</span>' : '') + eye + '</div>' : ''), /* HKPK378 */""")
rep(".hk-rb .hh:first-child{margin-top:0}</style>');",
    ".hk-rb .hh:first-child{margin-top:0}.hk-rb .urs{display:flex;align-items:flex-start;gap:6px;margin-top:3px}.hk-rb .urs .kt{margin-top:0}.hk-rb .pkb{display:inline-flex;flex-direction:column;align-items:center;margin:0;padding:0;border:0;background:none;border-radius:0;line-height:1;cursor:pointer}.hk-rb .pkb b{width:22px;height:22px;display:flex;align-items:center;justify-content:center;background:#fff6e0;border:1.5px solid #b8923a;border-radius:6px;font-size:12px;color:#0b2a5b}.hk-rb .pkb small{font-size:8px;font-weight:700;letter-spacing:.2px;color:#8a6a1d;margin-top:2px}</style>'); /* HKPK378 */")
s += "\n/* HKPK378 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
