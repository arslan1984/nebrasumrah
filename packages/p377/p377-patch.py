#!/usr/bin/env python3
# p377 (HKTD377): Reservations list: no gaps between the action buttons (right-aligned), smaller $ PACKAGES box and "N UR" button, "14 on hold" wording. usage: p377-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKTD377' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)

# no empty slots between the buttons
rep("sp = '<span class=\"ib sp\"></span>';", "sp = ''; /* HKTD377 */")

# wording: on hold, one short line each
rep("return (left + bk) + ' held &middot; ' + bk + ' booked &middot; ' + left + ' still held';",
    "return '<div>' + (left + bk) + ' on hold</div><div class=\"sm2\">' + bk + ' booked</div><div class=\"sm2\">' + left + ' still on hold</div>'; /* HKTD377 */")

# styles: buttons packed to the right edge, smaller boxes
rep(".hk-rb .hh b{color:#0b2a5b;font-weight:700}",
    ".hk-rb .hh b{color:#0b2a5b;font-weight:700}.hk-rb .acs{justify-content:flex-end}.hk-rb .pkb{margin-left:6px;padding:0 5px;border-width:1px;border-radius:5px;line-height:1.05}.hk-rb .pkb b{font-size:11px}.hk-rb .pkb small{font-size:8px;letter-spacing:.2px}.hk-rb .kt{margin-top:3px;padding:0 8px;font-size:10px}.hk-rb .kt i{font-size:9px;margin-right:3px}")
s += "\n/* HKTD377 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
