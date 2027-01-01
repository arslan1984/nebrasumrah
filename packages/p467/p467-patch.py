#!/usr/bin/env python3
# p467 (HKA4467): the printed / PDF voucher is A4 and all of it fits on one page (scaled down only when it is longer than one page)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKA4467' in s: print('already patched'); sys.exit(2)
a = "        var done = false, go = function () {\n            if (done) { return; }\n            done = true;\n"
b = r'''        var fit = function () { /* HKA4467: A4 with 8 mm margins = 733 x 1040 px; a longer document is scaled down to fit one page (not below 55%) */
            try {
                var dd = fr.contentWindow.document, c = dd.querySelector('.hk-rc'), W = 733, H = 1040, z = 1, h, wr;
                if (!c) { return; }
                fr.style.width = W + 'px';
                c.style.setProperty('width', W + 'px', 'important'); h = c.offsetHeight;
                if (h > H) {
                    for (z = 0.98; z >= 0.55; z -= 0.02) { c.style.setProperty('width', (W / z) + 'px', 'important'); h = c.offsetHeight; if (h * z <= H) { break; } }
                    if (z < 0.55) { z = 0.55; c.style.setProperty('width', (W / z) + 'px', 'important'); h = c.offsetHeight; }
                    wr = dd.createElement('div'); wr.style.cssText = 'width:' + W + 'px;height:' + Math.ceil(h * z) + 'px;overflow:hidden';
                    c.parentNode.insertBefore(wr, c); wr.appendChild(c); c.style.transformOrigin = '0 0'; c.style.transform = 'scale(' + z + ')';
                }
            } catch (e) {}
        };
        var done = false, go = function () {
            if (done) { return; }
            done = true;
            fit();
'''
if s.count(a) != 1: print('ANCHOR %d' % s.count(a)); sys.exit(1)
s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('patched')
