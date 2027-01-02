#!/usr/bin/env python3
# p504 (HKHV504): Download Voucher makes the PDF without showing the voucher pop-up (it is hidden while it is prepared and closed when the file is saved)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKHV504' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("$st = $('<style>.modal,.modal-backdrop{opacity:0!important}</style>').appendTo('body')",
    "$st = $('<style>.modal,.modal-backdrop,.hkp-ov{opacity:0!important;pointer-events:none!important}</style>').appendTo('body') /* HKHV504 */")
rep("$me.data('busy', 0); $('.modal.in [data-dismiss=\"modal\"]",
    "$me.data('busy', 0); $('.hkp-ov [data-pvx]').first().trigger('click'); $('.modal.in [data-dismiss=\"modal\"]")
open(p, 'w', encoding='utf-8').write(s); print('patched')
