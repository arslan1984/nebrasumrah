#!/usr/bin/env python3
# p456 (HKQV456): in the "Hotel Packages Locked For UR" view a Quint booking shows "Quint Separate Room" on its Sharing price and next to "This Booking", highlighted. Rate is the Sharing rate. Only for Quint.
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKQV456' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("selRoom: room}", "selRoom: room, selQuint: px.some(function (z) { return !!(z && z.quint); })}")
rep("(bn ? '<small>' + bn + ' booked</small>' : '') + '</button></td>';", "(bn ? '<small>' + bn + ' booked</small>' : '') + ((on && r === 'Sharing' && c.selQuint) ? '<small class=\"qs\">Quint Separate Room</small>' : '') + '</button></td>'; /* HKQV456 */")
rep("((on || bn) ? ' sel' : '') + (bn ? ' bkd' : '')", "((on || bn) ? ' sel' : '') + ((on && r === 'Sharing' && c.selQuint) ? ' qn' : '') + (bn ? ' bkd' : '')")
rep("(mine ? '<span class=\"hkbt\">This Booking</span>' : '')", "(mine ? '<span class=\"hkbt\">This Booking</span>' + (c.selQuint ? '<span class=\"hkbt hkq\">Quint Separate Room</span>' : '') : '')")
rep("$('#hk-hh2-css').length ||", "$('#hk-qv-css').length || $('head').append('<style id=\"hk-qv-css\">#hk-pd .bk.qn{box-shadow:0 0 0 3px #0b2a5b,0 0 12px rgba(11,42,91,.55)}#hk-pd .bk .qs{display:block;margin-top:2px;padding:1px 8px;border-radius:9px;background:#0b2a5b;color:#f5d98a;font-size:10px;font-weight:800;letter-spacing:.3px;white-space:nowrap}#hk-pd .hkbt.hkq{background:#0b2a5b;color:#f5d98a;margin-left:6px}</style>'); /* HKQV456 */ $('#hk-hh2-css').length ||")
open(p, 'w', encoding='utf-8').write(s); print('patched')
