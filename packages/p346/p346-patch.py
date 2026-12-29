#!/usr/bin/env python3
# p346 (HKVB346): the rows of Reservations and Bookings are no longer clickable; a View button at the end of each row opens the invoice. usage: p346-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKVB346' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("tr.r{cursor:pointer}", "tr.r{cursor:default}")
rep("tr.r:hover td{background:#fff8e6}", ".hk-rb .vwb{border:1px solid #c9a646;border-radius:8px;padding:6px 16px;font-weight:700;font-size:13px;cursor:pointer;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b}.hk-rb .vwb:hover{filter:brightness(1.15)}")
rep("['UR #', 'AGENT', 'GROUP / PACKAGE', 'SEATS', 'TIME LEFT', 'STATUS', 'CREATED']", "['UR #', 'AGENT', 'GROUP / PACKAGE', 'SEATS', 'TIME LEFT', 'STATUS', 'CREATED', 'ACTION']")
rep("'STAGE', 'STATUS', 'CREATED']", "'STAGE', 'STATUS', 'CREATED', 'ACTION']")
rep("[10, 11, 32, 12, 12, 12, 11]", "[9, 10, 28, 11, 11, 11, 10, 10]")
rep("[9, 11, 30, 6, 11, 6, 13, 14]", "[8, 10, 26, 6, 10, 6, 12, 13, 9]")
rep("var row = k === 'res' ? [", "var vb = '<button type=\"button\" class=\"vwb\" data-vw>View</button>'; /* HKVB346 */ var row = k === 'res' ? [")
rep("st, pdate(b.createdAt)] : [e(b.name)", "st, pdate(b.createdAt), vb] : [e(b.name)")
rep("/* HKTG327 */, pdate(b.createdAt)];", "/* HKTG327 */, pdate(b.createdAt), vb];")
rep("this.$el.find('tr.r').on('click', function () { var $r = $(this),", "this.$el.find('[data-vw]').on('click', function () { var $r = $(this).closest('tr.r'),")
open(path, 'w', encoding='utf-8').write(s + '\n// HKVB346\n')
print('patched')
