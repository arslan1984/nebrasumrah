#!/usr/bin/env python3
# p414 (HKPH414): the hold-rates lock moves from the tags to the end of the action icons; hover shows "Price Hold"
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPH414' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("'<span class=\"gtag\" style=\"background:#0b2a5b;color:#f3d98b;padding-left:7px;padding-right:7px\" title=\"Hold Rates: booked at the rates locked on the hold day\"><i class=\"fas fa-lock\"></i></span>' /* HKLK411 */",
    "'' /* HKPH414 */")
rep("vb = '<div class=\"acs\">' + vb + '</div>'; var row = k === 'res' ?",
    "if (k === 'res' && !b.tba && b.tbaLineOf) { vb += '<span class=\"ib\" title=\"Price Hold\" style=\"cursor:default;color:#f3d98b\"><i class=\"fas fa-lock\"></i></span>'; } /* HKPH414 */ vb = '<div class=\"acs\">' + vb + '</div>'; var row = k === 'res' ?")
open(p, 'w', encoding='utf-8').write(s); print('patched')
