#!/usr/bin/env python3
# p360 (HKBF360): bug fixes found in the group hold test. usage: p360-patch.py <list|lock|popview|confirm> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKBF360' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'list':
    rep("if (b.tba && /seatHold/.test(String(b.passengers || ''))) {", "if (b.tba && (/seatHold/.test(String(b.passengers || '')) || b.tbaClosed)) { /* HKBF360 */")
    rep("(live && b.status === 'On Hold' && por ? ab('cancel', 'Cancel hold', 'r', 'fa-times-circle') : '')", "(live && b.status === 'On Hold' && por && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? ab('cancel', 'Cancel hold', 'r', 'fa-times-circle') : '')")
    rep("""(b.tbaLineOf && b.stage !== 'UR' ? '<div style="font-size:12px;color:#64748b;margin-top:4px">Booking UB ' + e(b.name)""", """(b.tbaLineOf ? '<div style="font-size:12px;color:#64748b;margin-top:4px">Booking ' + (b.stage !== 'UR' ? 'UB ' : '') + e(b.name)""")
elif kind == 'lock':
    rep("((on || bn) ? ' sel' : '') +", "((on || bn) ? ' sel' : '') + (bn ? ' bkd' : '') +")
    rep("$('#hk-hh2-css').length ||", """$('#hk-hh3-css').length || $('head').append('<style id="hk-hh3-css">#hk-pd{z-index:20150!important}#hk-pd .bk.bkd{height:auto!important;min-height:44px;padding:4px 0!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;line-height:1.15}#hk-pd .bk.bkd b{position:relative;display:block}#hk-pd .bk small{font-size:11px!important;font-weight:700;color:#0b2a5b;position:relative;margin-top:2px}</style>'); /* HKBF360 */
            $('#hk-hh2-css').length ||""")
elif kind == 'popview':
    rep(".hk-pv .pvh{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 8px}", ".hk-pv .pvh{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 8px;position:sticky;top:0;z-index:60;background:#fff;padding:6px 0 8px;border-bottom:1px solid #eadfc0}#notification{z-index:20400!important}")
elif kind == 'confirm':
    rep("'Confirm Reservation &middot; UR# ') + e(this.bk.name) + '</h4>'", "'Confirm Reservation &middot; UR# ') + e(!this.corr() && this.bk.tbaLineOf ? String(this.bk.name).replace(/-\\d+$/, '') : this.bk.name) + (!this.corr() && this.bk.tbaLineOf ? ' <small style=\"font-size:12px;color:#64748b;font-weight:600\">Booking ' + e(this.bk.name) + '</small>' : '') + '</h4>'")
else:
    print('unknown kind'); sys.exit(1)
open(path, 'w', encoding='utf-8').write(s + '\n// HKBF360\n')
print('patched')
