#!/usr/bin/env python3
# p479 (HKUN479): UV hotels: the nights badge sits at the end of the row, after Check-out
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKUN479' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'receipt':
    rep("<span class=\"fn\"><span class=\"nts\">' + n + ' nights</span></span><span class=\"fdp\"><span class=\"fdl\">CHECK-IN</span>", "<span class=\"fdp\"><span class=\"fdl\">CHECK-IN</span>")
    rep("(a ? fdt(z) : '') + '</span></span></div>';", "(a ? fdt(z) : '') + '</span></span><span class=\"nts\">' + n + ' nights</span></div>'; /* HKUN479 */")
    rep("<span class=\"fn\"><span class=\"nts\">' + h.nights + ' nights</span></span><span class=\"fdp\"><span class=\"fdl\">CHECK-IN</span>", "<span class=\"fdp\"><span class=\"fdl\">CHECK-IN</span>")
    rep("hdt(h.to) + '</span></span></div>'; ", "hdt(h.to) + '</span></span><span class=\"nts\">' + h.nights + ' nights</span></div>'; ")
    rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
        "                '.hk-rc .fr2.hr3{position:relative}.hk-rc .fr2.hr3 .dd{flex:0 0 300px}.hk-rc .fr2.hr3 .nts{position:absolute;right:14px;top:50%;transform:translateY(-50%);flex:none;min-width:0;padding:2px 9px;font-size:11px}' + /* HKUN479 */\n"
        "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
