#!/usr/bin/env python3
# p489 (HKRD489): flights date and time sit on one line when the width allows (wrap only when narrow); in print / PDF the flights and hotels rows
# use bigger text (19 px, codes 23 px) and the section headings take less height, so the printed voucher is more readable
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKRD489' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("e(fd(d1)) + '<br>' + e(l.depTime || '')", "'<span>' + e(fd(d1)) + '</span><span class=\"tm\">' + e(l.depTime || '') + '</span>'")
rep("e(fd(d2)) + '<br>' + e(l.arrTime || '') /* HKBF488 */", "'<span>' + e(fd(d2)) + '</span><span class=\"tm\">' + e(l.arrTime || '') + '</span>' /* HKRD489 */")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '.hk-rc div.fr2:not(.hr3) .fdv{display:flex;flex-wrap:wrap;column-gap:14px}' +\n"
    "                '@media print{.hk-rc.tvd div.fr2 .fdv,.hk-rc.tvd div.fr2.hr3 .hn3{font-size:19px!important}.hk-rc.tvd div.fr2 b.fc1,.hk-rc.tvd div.fr2 b.fc2{font-size:23px}.hk-rc.tvd div.fr2 .fn{font-size:18px}.hk-rc.tvd .fhd{font-size:14px}.hk-rc.tvd .fh:not(.pki){margin-top:12px;padding:6px 16px}}' +\n"
    "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
