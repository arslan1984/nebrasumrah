#!/usr/bin/env python3
# p387 (HKAN387): the airline name fits in two lines in the airline box (smaller text, balanced, slightly smaller logo). usage: p387-patch.py <reserve7.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKAN387' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a)); sys.exit(1)
    s = s.replace(a, b)
rep(".hk-bk .sum .al b{font-size:16px}", ".hk-bk .sum .al b{font-size:14px;line-height:1.2;text-wrap:balance}")
rep("height:34px;max-width:80px", "height:32px;max-width:70px")
s += "\n/* HKAN387 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
