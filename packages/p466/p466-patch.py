#!/usr/bin/env python3
# p466 (HKAS466): the top box of an approved booking says APPROVED, not ON ACCOUNT / Charged to agent account
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKAS466' in s: print('already patched'); sys.exit(2)
a = "'<div class=\"stamp ok\"><b>' + (paidIn ? 'PAID' : 'ON ACCOUNT') + '</b><small>' + (paidIn ? 'Visa, ticket &amp; hotels confirmed' : 'Charged to agent account') + '</small></div>'"
b = "'<div class=\"stamp ok\"><b>' + (paidIn ? 'PAID' : (fw.stage === 'TV' ? 'APPROVED' : 'ON ACCOUNT')) + '</b>' + (paidIn ? '<small>Visa, ticket &amp; hotels confirmed</small>' : (fw.stage === 'TV' ? '' : '<small>Charged to agent account</small>')) + '</div>' /* HKAS466 */"
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('patched')
