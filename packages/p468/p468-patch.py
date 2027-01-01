#!/usr/bin/env python3
# p468 (HKQR468): approved UB = passengers first, then flights, hotels, transport; compact 3-column info box; QR code to the booking; no APPROVED line when printing
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKQR468' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
# 1. compact info box
rep(".hk-rc .info{background:linear-gradient(135deg,#0b2a5b,#16438c);border-radius:12px;padding:14px 22px;color:#fff;border-left:6px solid #d9b25f}",
    ".hk-rc .info{background:linear-gradient(135deg,#0b2a5b,#16438c);border-radius:12px;padding:9px 16px;color:#fff;border-left:6px solid #d9b25f;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 16px;align-items:start}.hk-rc .info.hq{grid-template-columns:repeat(3,minmax(0,1fr)) 84px}")
rep(".hk-rc .info div{display:flex;padding:3px 0;font-size:13px}.hk-rc .info span{width:300px;color:#f3d98b}",
    ".hk-rc .info>div{display:block;padding:0;font-size:12.5px;font-weight:600;min-width:0;overflow-wrap:anywhere}.hk-rc .info>div>span:first-child{display:block;width:auto;font-size:9.5px;font-weight:600;letter-spacing:.5px;text-transform:uppercase;color:#f3d98b;margin-bottom:1px}.hk-rc .info>div.qr{grid-column:4;grid-row:1 / span 2;background:#fff;border-radius:6px;width:76px;height:76px;justify-self:end;overflow:hidden}")
# 2. no APPROVED line when printing
rep("'.hk-rc .nt2{background:#fbf3e2;", "'@media print{.hk-rc .nt2.ok{display:none!important}}' +\n                '.hk-rc .nt2{background:#fbf3e2;")
# 3. QR flag, info class and the QR box
rep("/* HKUB370 */ /* HKAP465 */", "/* HKUB370 */ /* HKAP465 */ var qrOn = ubDoc && fw.stage === 'TV' && !!b.id; /* HKQR468 */")
rep("var info = '<div class=\"info\">' +", "var info = '<div class=\"info' + (qrOn ? ' hq' : '') + '\">' +")
rep("(pn ? up(pn) : em(150)) + '</div>'; })() + '</div>';", "(pn ? up(pn) : em(150)) + '</div>'; })() + (qrOn ? '<div class=\"qr\" data-qr=\"' + e(window.location.origin + window.location.pathname + '#CPackageBooking/receipt/id=' + b.id) + '\"></div>' : '') + '</div>';")
# 4. order for an approved booking: passengers, flights, hotels, transport
a = s.index("'<div class=\"fh\">Flights'")
m = s.index("'<div class=\"fh\">Passengers</div>")
z = s.index("'<div class=\"fh\">Package Includes")
seg1, seg2 = s[a:m], s[m:z]
def tidy(x):
    x = x.rstrip()
    assert x.endswith('+'), x[-20:]
    return x[:-1].rstrip()
new = "(fin0 ? (" + tidy(seg2) + ") + (" + tidy(seg1) + ") : (" + tidy(seg1) + ") + (" + tidy(seg2) + ")) +\n                    "
s = s[:a] + new + s[z:]
# 5. draw the QR
rep("if ($r.find('[data-trw],[data-hw]').length && b.id) { /* HKTS428 */", "if ($r.find('[data-qr]').length) { require(['custom:hk-qr'], function (Q) { $r.find('[data-qr]').each(function () { $(this).html(Q.svg($(this).attr('data-qr'), 76)); }); }); } /* HKQR468 */\n            if ($r.find('[data-trw],[data-hw]').length && b.id) { /* HKTS428 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
