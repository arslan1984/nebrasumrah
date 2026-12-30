#!/usr/bin/env python3
# p386 (HKAO386): Group Reservation: "View Options & Prices" opens the prices and, at the same time, the "How many seats to hold?" pop-up. usage: p386-patch.py <live9.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKAO386' in s:
    print('already patched'); sys.exit(2)
a = "            document.body.style.overflow = 'hidden';\n            $('body').append($m);\n"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
b = a + "            if (window.HKTBAON && !(window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000)) { setTimeout(function () { var $f = $m.find('.bk').first(); if ($f.length && $.contains(document.body, $m[0]) && !$('.hkp-ov').length) { self.tbaAsk($m, $f, closeM); } }, 120); } /* HKAO386: a new group hold asks for the seats as soon as the prices open (it uses the first price; the hotel is chosen later) */\n"
s = s.replace(a, b)
s += "\n/* HKAO386 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
