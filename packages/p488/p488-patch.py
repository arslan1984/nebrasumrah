#!/usr/bin/env python3
# p488 (HKBF488): flights use the same readable size as hotels: date on one line and the 24-hour time under it (16 px), flight number 16 px, airport codes 20 px
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKBF488' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("' &bull; ' + e(l.depTime || '')", "'<br>' + e(l.depTime || '')")
rep("' &bull; ' + e(l.arrTime || '')", "'<br>' + e(l.arrTime || '') /* HKBF488 */")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '.hk-rc div.fr2:not(.hr3) .fdv{font-size:16px;line-height:1.3}.hk-rc div.fr2 b.fc1,.hk-rc div.fr2 b.fc2{font-size:20px}.hk-rc div.fr2 .fn{font-size:16px;min-width:64px;margin-left:1.5%}' +\n"
    "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
