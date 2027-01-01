#!/usr/bin/env python3
# p472 (HKA4472): one A4 page also for the browser's own print (Ctrl+P), and a safer page height for both ways of printing
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKA4472' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'agentfix':
    rep("W = 733, H = 1040", "W = 733, H = 1000 /* HKA4472 */")
    rep("wr.style.cssText = 'width:' + W + 'px;height:' + Math.ceil(h * z) + 'px;overflow:hidden';",
        "wr.style.cssText = 'width:' + W + 'px;height:' + Math.ceil(h * z) + 'px;overflow:hidden;break-inside:avoid;page-break-after:avoid'; dd.documentElement.style.cssText = 'height:' + Math.ceil(h * z) + 'px;overflow:hidden'; dd.body.style.cssText = 'height:' + Math.ceil(h * z) + 'px;overflow:hidden;margin:0';")
elif mode == 'receipt':
    rep("'@media print{html.hk-pr body>", "'@page{size:A4;margin:8mm}' + /* HKA4472 */\n                '@media print{html.hk-pr body>")
    rep("w.id = 'hk-pc'; w.appendChild(k); document.body.appendChild(w); document.documentElement.classList.add('hk-pr');",
        r'''w.id = 'hk-pc'; w.appendChild(k); w.style.cssText = 'display:block;position:absolute;left:-9999px;top:0;width:733px'; document.body.appendChild(w); document.documentElement.classList.add('hk-pr');
                    try { /* HKA4472: the browser's own print (Ctrl+P) is one A4 page too: 733 x 1000 px, scaled down when longer (not below 55%) */
                        var PW = 733, PH = 1000, zz = 1, hh, wr;
                        k.style.setProperty('width', PW + 'px', 'important'); hh = k.offsetHeight;
                        if (hh > PH) {
                            for (zz = 0.98; zz >= 0.55; zz -= 0.02) { k.style.setProperty('width', (PW / zz) + 'px', 'important'); hh = k.offsetHeight; if (hh * zz <= PH) { break; } }
                            if (zz < 0.55) { zz = 0.55; k.style.setProperty('width', (PW / zz) + 'px', 'important'); hh = k.offsetHeight; }
                            wr = document.createElement('div'); wr.style.cssText = 'width:' + PW + 'px;height:' + Math.ceil(hh * zz) + 'px;overflow:hidden;break-inside:avoid';
                            w.insertBefore(wr, k); wr.appendChild(k); k.style.transformOrigin = '0 0'; k.style.transform = 'scale(' + zz + ')';
                        }
                    } catch (x) {}
                    w.style.cssText = 'width:733px';''')
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
