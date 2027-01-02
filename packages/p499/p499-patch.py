#!/usr/bin/env python3
# p499 (HKAP499): the CRM print (Download Voucher print / autoPrint) waits for the QR, hotels, transport and instructions exactly like the PDF download, so both give the same page
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKAP499' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("var $p = $('.hk-rc:visible').first(); if ($p.length) { clearInterval(t); setTimeout(function () { if (window.hkPrintCard) { window.hkPrintCard($p[0]); } else { window.print(); } }, 1800); } else if (n > 40) { clearInterval(t); }",
    "var $p = $('.hk-rc:visible').first(); /* HKAP499 */ var rdy = $p.length && (!$p.find('[data-qr]').length || $p.find('[data-qr] svg').length) && !$p.find('[data-trw]').length && $p.find('.ihh').length; if ($p.length && (rdy || n > 64)) { clearInterval(t); setTimeout(function () { if (window.hkPrintCard) { window.hkPrintCard($p[0]); } else { window.print(); } }, 900); } else if (n > 80) { clearInterval(t); }")
open(p, 'w', encoding='utf-8').write(s); print('patched')
