#!/usr/bin/env python3
# p470 (HKDL470): approved booking row shows a running-light "Download Voucher" button with a voucher icon
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKDL470' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("if (k === 'res' && !b.tba && b.tbaLineOf) { vb += '<span class=\"ib\" title=\"Price Hold\"",
    "if (k === 'bk' && c === 'approved') { vb = '<button type=\"button\" class=\"ib rl\" data-vw data-dl=\"1\" title=\"Download Voucher\" style=\"--rlb:#0b2a5b;color:#f3d98b;width:auto;height:auto;padding:4px 9px;font-size:10px;font-weight:700;line-height:1.15;gap:5px;text-align:left\"><i class=\"fas fa-ticket-alt\"></i><span>Download<br>Voucher</span></button>'; } /* HKDL470 */\n                if (k === 'res' && !b.tba && b.tbaLineOf) { vb += '<span class=\"ib\" title=\"Price Hold\"")
rep("me.popInv(id, k === 'res' ? 'ur' : ''); /* HKTH344: a hold opens as the UR invoice too */",
    "me.popInv(id, k === 'res' ? 'ur' : ''); /* HKTH344: a hold opens as the UR invoice too */ if ($(this).attr('data-dl')) { me.autoPrint(); }")
rep("        /* HKPH462: the agent adds or replaces the passport photos",
    "        /* HKDL470: Download Voucher opens the voucher and starts its print / Save as PDF window once it has been drawn */\n        autoPrint: function () {\n            var n = 0, t = setInterval(function () { n++; var $p = $('[data-act=\"print\"]:visible').first(); if ($p.length) { clearInterval(t); setTimeout(function () { $p.trigger('click'); }, 1800); } else if (n > 40) { clearInterval(t); } }, 250);\n        },\n        /* HKPH462: the agent adds or replaces the passport photos")
open(p, 'w', encoding='utf-8').write(s); print('patched')
