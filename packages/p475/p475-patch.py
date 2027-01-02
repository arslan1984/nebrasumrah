#!/usr/bin/env python3
# p475 (HKCV475): the approved UV keeps its own compact layout when printed / downloaded (not the Travel Voucher format);
# the button on the approved booking says "Download Voucher"
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKCV475' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'list':
    rep("if ($(this).attr('data-dl')) { window.open('?entryPoint=hotelVoucherPrint&bk=' + encodeURIComponent(id) + '&uv=1', '_blank'); return; } /* HKUV473: the voucher opens in the Travel Voucher format */\n                me.popInv(id, k === 'res' ? 'ur' : ''); /* HKTH344: a hold opens as the UR invoice too */",
        "me.popInv(id, k === 'res' ? 'ur' : ''); /* HKTH344: a hold opens as the UR invoice too */ if ($(this).attr('data-dl')) { me.autoPrint(); } /* HKCV475: Download Voucher opens the compact UV and prints it */")
elif mode == 'receipt':
    rep("if (b.stage === 'TV' && b.id) { window.open('?entryPoint=hotelVoucherPrint&bk=' + encodeURIComponent(b.id) + '&uv=1', '_blank'); return; } /* HKUV473 */ ", "/* HKCV475 */ ")
    rep("<button class=\"pb\" data-act=\"print\"><i class=\"fas fa-print\"></i> Print / Save PDF</button></div>';",
        "<button class=\"pb\" data-act=\"print\">' + (b.stage === 'TV' ? '<i class=\"fas fa-ticket-alt\"></i> Download Voucher' : '<i class=\"fas fa-print\"></i> Print / Save PDF') + '</button></div>';")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
