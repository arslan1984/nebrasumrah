#!/usr/bin/env python3
# p484 (HKDQ484): the PDF libraries must be loaded with the page's AMD define switched off (else they register as modules and html2canvas/jspdf stay undefined)
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKDQ484' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'agentfix':
    rep("var ld = function (u) { return new Promise(function (ok, no) { var t = document.createElement('script'); t.src = u; t.onload = ok; t.onerror = no; document.head.appendChild(t); }); };",
        "var ld = function (u) { /* HKDQ484 */ window.__hkLibP = window.__hkLibP || {}; return window.__hkLibP[u] || (window.__hkLibP[u] = new Promise(function (ok, no) { var d = window.define, t = document.createElement('script'); window.define = undefined; t.src = u; t.onload = function () { window.define = d; ok(); }; t.onerror = function () { window.define = d; no(); }; document.head.appendChild(t); })); };")
    rep("Promise.resolve(window.html2canvas || ld('/client/custom/lib/html2canvas.min.js')).then(function () { return window.jspdf || ld('/client/custom/lib/jspdf.umd.min.js'); })",
        "Promise.resolve(window.html2canvas || ld('/client/custom/lib/html2canvas.min.js')).then(function () { return window.jspdf || ld('/client/custom/lib/jspdf.umd.min.js'); }) /* HKDQ484 */")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
