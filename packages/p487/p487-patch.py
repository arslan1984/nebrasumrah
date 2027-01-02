#!/usr/bin/env python3
# p487 (HKSP487): flights and hotels columns spread over the full width and aligned (Check-In under Departure, Check-Out under Arrival,
# flight number in its own column, nights at the end after Check-Out); hotel and flight text a little bigger
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKSP487' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("'<div class=\"fr2 fhd\"><span class=\"hs\">Flight</span>", "'<div class=\"fr2 fhd fhf\"><span class=\"hs\">Flight</span>")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '.hk-rc div.fr2,.hk-rc .fhd{gap:8px}.hk-rc div.fr2:not(.hr3):not(.fhd)::after,.hk-rc .fhf::after{content:\"\";flex:0 0 62px}.hk-rc div.fr2 .fdp,.hk-rc .fhd .hc2{flex:0 0 24%;min-width:0}' + /* HKSP487 */\n"
    "                '.hk-rc div.fr2 b.fc1,.hk-rc div.fr2 b.fc2{flex:0 0 52px;font-size:18px}.hk-rc div.fr2 .pl2{flex:0 0 44px}.hk-rc div.fr2 .fn{flex:1 1 0;min-width:54px;margin-left:3%;font-size:13px}' +\n"
    "                '.hk-rc div.fr2.hr3 .dd{flex:1 1 0;min-width:0;white-space:normal}.hk-rc .fhd .hs,.hk-rc .fhd .hs2{flex:1 1 0;min-width:0}.hk-rc .fhd .hn{flex:0 0 62px}' +\n"
    "                '.hk-rc div.fr2:not(.hr3) .fdv{font-size:13px}.hk-rc div.fr2.hr3 .fdv,.hk-rc div.fr2.hr3 .hn3{font-size:16px}' +\n"
    "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
