#!/usr/bin/env python3
# p501 (HKTG501): print and PDF: each heading word (Passengers, Flights, Hotels, Transport) is a gold tab on a plain full-width row, and the airline logo sits in the middle of the Flights row
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKTG501' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'receipt':
    css = ("@media print{.hk-rc.tvd .fh:not(.pki){display:flex!important;align-items:center;width:auto!important;min-height:40px;background:none!important;box-shadow:none!important;padding:0!important;margin-top:10px;border-radius:0!important}"
           ".hk-rc.tvd .fh .ftb{display:inline-block;background:#e6bf5a;box-shadow:inset 0 0 0 1000px #e6bf5a;color:#0b2a5b;padding:4px 16px;border-radius:4px;font-weight:800;font-size:15px}"
           ".hk-rc.tvd .fh .fal{position:absolute!important;left:0!important;right:0!important;top:0!important;bottom:0!important;transform:none!important;margin:0!important;display:flex!important;align-items:center;justify-content:center}"
           ".hk-rc.tvd .fh .fal img{height:36px!important;max-width:210px!important}}")
    rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
        "                '" + css + "' + /* HKTG501 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
else:
    rep("        for (i = 0; i < hbs.length; i++) { hbs[i].parentNode.removeChild(hbs[i]); }\n",
        "        for (i = 0; i < hbs.length; i++) { hbs[i].parentNode.removeChild(hbs[i]); }\n"
        "        Array.prototype.forEach.call(clone.querySelectorAll('.fh:not(.pki)'), function (h) { var n = h.firstChild; if (n && n.nodeType === 3 && String(n.nodeValue).trim()) { var sp = document.createElement('span'); sp.className = 'ftb'; sp.textContent = String(n.nodeValue).trim(); h.replaceChild(sp, n); } }); /* HKTG501: only the heading word is highlighted */\n")
open(p, 'w', encoding='utf-8').write(s); print('patched')
