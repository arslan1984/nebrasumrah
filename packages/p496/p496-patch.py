#!/usr/bin/env python3
# p496: (receipt) in print / PDF every section heading is a full-width gold bar and the airline logo sits in the middle of the Flights bar;
# (hklist) Download Voucher waits until the QR, hotels, transport and instructions are all loaded before it makes the PDF
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKDR496' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'receipt':
    css = ("@media print{.hk-rc.tvd .fh:not(.pki){display:block!important;width:auto!important;border-radius:0!important}"
           ".hk-rc.tvd .fh .fal{left:50%!important;transform:translate(-50%,-50%)!important}}")
    rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
        "                '" + css + "' + /* HKDR496 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
else:
    old = "var t = setInterval(function () { n++; var $c = $('.hk-rc:visible').first(); if ($c.length) { clearInterval(t); setTimeout(function () {"
    new = ("var t = setInterval(function () { n++; var $c = $('.hk-rc:visible').first(); /* HKDR496: wait for the QR, hotels, transport and instructions */ var rdy = $c.length && (!$c.find('[data-qr]').length || $c.find('[data-qr] svg').length) && !$c.find('[data-trw]').length && $c.find('.ihh').length; if ($c.length && (rdy || n > 64)) { clearInterval(t); setTimeout(function () {")
    rep(old, new)
    rep("'.pdf'); } else { window.hkPdfDone(false); } }, 1800); } else if (n > 40) {", "'.pdf'); } else { window.hkPdfDone(false); } }, 900); } else if (n > 80) {")
open(p, 'w', encoding='utf-8').write(s); print('patched')
