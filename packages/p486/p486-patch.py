#!/usr/bin/env python3
# p486 (HKSH486): APPROVED stamp keeps its box in print; hotel row on one line (CITY : HOTEL | check-in | check-out | nights) under a header row;
# the p485 row rules did not win over older, later rules: raised specificity so labels/bars inside rows really go
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKSH486' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep(".hk-rc.tvd .hk-wm .wt{border:0;padding:0;font-size:64px}", ".hk-rc.tvd .hk-wm .wt{font-size:60px;opacity:.22}")
rep('<span class="hs">Hotel</span><span class="hc2">Check-In</span><span class="hc2">Check-Out</span></div><div data-hw',
    '<span class="hs hs2">Hotel</span><span class="hc2">Check-In</span><span class="hc2">Check-Out</span><span class="hn">Nights</span></div><div data-hw')
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '.hk-rc div.fr2 .fdl{display:none}.hk-rc div.fr2 .fdp{border-left:0;padding-left:0}.hk-rc div.fr2{padding:10px 14px}' + /* HKSH486 */\n"
    "                '.hk-rc div.fr2 b.fc1,.hk-rc div.fr2 b.fc2{flex:0 0 64px;min-width:0;font-size:19px}.hk-rc div.fr2 .pl2{flex:0 0 46px;text-align:center}.hk-rc div.fr2 .fn{flex:0 0 90px;font-size:15px;font-weight:600}' +\n"
    "                '.hk-rc div.fr2 .fdv{font-size:15px;font-weight:700;color:#0b2a5b}.hk-rc div.fr2:not(.hr3) .fdv{font-size:14px}' +\n"
    "                '.hk-rc div.fr2.hr3 .dd{flex:0 0 296px;flex-direction:row;align-items:baseline;gap:6px;white-space:nowrap}.hk-rc .hr3 .hc{font-size:14px;letter-spacing:.3px;color:#7b86a0;text-transform:uppercase;font-weight:700}.hk-rc .hr3 .hc::after{content:\" :\"}.hk-rc div.fr2.hr3 .hn3{font-size:15px}' +\n"
    "                '.hk-rc div.fr2.hr3 .nts{position:static;transform:none;flex:0 0 62px;text-align:center;padding:2px 0;font-size:11px}.hk-rc .fhd .hs2{flex:0 0 296px}.hk-rc .fhd .hn{flex:0 0 62px;text-align:center}' +\n"
    "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
