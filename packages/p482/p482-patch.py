#!/usr/bin/env python3
# p482 (HKNB482): no Download Voucher / print button on the approved booking document itself; the Download Voucher button of the Bookings list
# still prints it (autoPrint now prints the card directly instead of clicking that button)
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKNB482' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'list':
    rep("var n = 0, t = setInterval(function () { n++; var $p = $('[data-act=\"print\"]:visible').first(); if ($p.length) { clearInterval(t); setTimeout(function () { $p.trigger('click'); }, 1800); } else if (n > 40) { clearInterval(t); } }, 250);",
        "var n = 0, t = setInterval(function () { n++; var $p = $('.hk-rc:visible').first(); if ($p.length) { clearInterval(t); setTimeout(function () { if (window.hkPrintCard) { window.hkPrintCard($p[0]); } else { window.print(); } }, 1800); } else if (n > 40) { clearInterval(t); } }, 250); /* HKNB482: prints the card itself, the approved document has no print button */")
elif mode == 'receipt':
    rep("<button class=\"pb\" data-act=\"print\">' + (b.stage === 'TV' ? '<i class=\"fas fa-ticket-alt\"></i> Download Voucher' : '<i class=\"fas fa-print\"></i> Print / Save PDF') + '</button></div>';",
        "' + (b.stage === 'TV' ? '' : '<button class=\"pb\" data-act=\"print\"><i class=\"fas fa-print\"></i> Print / Save PDF</button>') + '</div>'; /* HKNB482 */")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
