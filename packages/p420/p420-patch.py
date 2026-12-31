#!/usr/bin/env python3
# p420 (HKGL420): a new reservation / a booking just submitted glows in its list (with a NEW tag) for 20 seconds
# usage: p420-patch.py <hklist|reserve|confirm> <file>
import sys, re
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKGL420' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
NW = "(window.HKNEW && String(window.HKNEW.id) === String(b.id) && Date.now() - window.HKNEW.t < 20000)"
if kind == 'hklist':
    css = ("@keyframes hkglow{0%,100%{background:#fffdf5;box-shadow:inset 0 0 0 rgba(217,178,95,0)}50%{background:#fdeeb9;box-shadow:inset 0 0 16px rgba(217,178,95,.95)}}"
           ".hk-rb tr.hknew td{animation:hkglow 1.5s ease-in-out infinite}"
           ".hk-rb .hknb{display:inline-block;margin-top:4px;background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b;font-size:10px;font-weight:800;padding:1px 8px;border-radius:10px;letter-spacing:.5px}"
           "@media (prefers-reduced-motion:reduce){.hk-rb tr.hknew td{animation:none;background:#fdeeb9}}")
    rep('<style id="hk-rb-css">', '<style id="hk-rb-css">' + css)
    rep("return '<tr class=\"r' + (isG ? ' gr' : '')", "var nwf = " + NW + "; return '<tr class=\"r' + (nwf ? ' hknew' : '') + (isG ? ' gr' : '')")
    rep("row.map(function (x) { return '<td>' + x + '</td>'; })", "row.map(function (x, xi) { return '<td>' + x + (xi === 0 && nwf ? '<div><span class=\"hknb\">NEW</span></div>' : '') + '</td>'; })")
    rep("this.$el.find('.hk-rb').html(h);", "this.$el.find('.hk-rb').html(h); if (window.HKNEW) { var rem = 20000 - (Date.now() - window.HKNEW.t); clearTimeout(me._nt); if (rem > 0) { me._nt = setTimeout(function () { me.$el.find('tr.hknew').removeClass('hknew').find('.hknb').remove(); window.HKNEW = null; }, rem); } else { window.HKNEW = null; } } /* HKGL420 */")
elif kind == 'reserve':
    rep("Espo.Ui.success('On hold. UR# ' + b.name);", "Espo.Ui.success('On hold. UR# ' + b.name); if (!self.gr) { window.HKNEW = {id: b.id, t: Date.now()}; } /* HKGL420 */")
    rep("window.location.hash = '#CPackageBooking/res/st=hold'; }); /* HKTL395 */", "window.HKNEW = {id: b.id, t: Date.now()}; window.location.hash = '#CPackageBooking/res/st=hold'; }); /* HKTL395 */")
elif kind == 'confirm':
    pat = re.compile(r"(is now pending review\.'\);)\s*window\.location\.hash = '#CPackageBooking/receipt/id=' \+ self\.bid;")
    if len(pat.findall(s)) != 1: print('ANCHOR confirm'); sys.exit(1)
    s = pat.sub(lambda m: m.group(1) + " window.HKNEW = {id: self.bid, t: Date.now()}; window.location.hash = '#CPackageBooking/bk/st=pending'; /* HKGL420 */", s)
else:
    print('bad kind'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched')
