#!/usr/bin/env python3
# p401 (HKFH401): opening the hold screen is faster: the background paging of the package / lot lists is paused until the hold screen is on screen
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKFH401' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("function next() { if (i >= fns.length) { return Promise.resolve(); } var k = i++;", "function next() { if (i >= fns.length) { return Promise.resolve(); } if (window.HKPAUSE && Date.now() < window.HKPAUSE) { return new Promise(function (r) { setTimeout(r, 250); }).then(next); } /* HKFH401 */ var k = i++;")
rep("var tn = 0, tv = setInterval(function () { if (document.querySelector('[data-tbaname]')) { clearInterval(tv);", "window.HKPAUSE = Date.now() + 20000; /* HKFH401 */ var tn = 0, tv = setInterval(function () { if (document.querySelector('[data-tbaname]')) { window.HKPAUSE = 0; clearInterval(tv);")
s += "\n/* HKFH401 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
