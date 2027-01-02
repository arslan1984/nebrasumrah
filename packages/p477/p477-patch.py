#!/usr/bin/env python3
# p477 (HKUI477): approved / created UV: header line-up and bold date, bigger airline logo, check-in and check-out in separate columns,
# Instructions and help shown on the compact booking document (it was only added to the older builder), Package Includes not highlighted
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKUI477' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'receipt':
    rep("(fw.stage === 'TV' ? ' tvd' : '')", "(fw.stage === 'TV' || (fw.stage === 'UB' && st !== 'final') ? ' tvd' : '') /* HKUI477 */")
    rep("'</span><span class=\"hd2\">' + (a ? sh(a) + ' - ' + sh(z) : '') + '</span>",
        "'</span><span class=\"hd2\"><i class=\"dl\">Check-in</i>' + (a ? sh(a) : '') + '</span><span class=\"hd2\"><i class=\"dl\">Check-out</i>' + (a ? sh(z) : '') + '</span>")
    rep("'</span><span class=\"hd2\">' + hdt(h.from) + ' - ' + hdt(h.to) + '</span>",
        "'</span><span class=\"hd2\"><i class=\"dl\">Check-in</i>' + hdt(h.from) + '</span><span class=\"hd2\"><i class=\"dl\">Check-out</i>' + hdt(h.to) + '</span>")
    rep("'<div class=\"fh\">Package Includes</div><div class=\"cps\">' + inc.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +\n                    '<div class=\"ft\">",
        "'<div class=\"fh pki\">Package Includes</div><div class=\"cps\">' + inc.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' + (ubDoc && !hold ? '<div class=\"ih\" data-ih>' + self.ihHtml(null) + '</div>' : '') +\n                    '<div class=\"ft\">")
    rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
        "                '.hk-rc .urw{position:relative;display:block}.hk-rc .urd{position:absolute;top:100%;left:0;right:0;margin-top:6px;text-align:center;font-size:13px;font-weight:800;color:#f3d98b;white-space:nowrap}.hk-rc.tvd .hd{padding-bottom:30px}' + /* HKUI477 */\n"
        "                '.hk-rc .fh .fal img{height:34px;max-width:230px}' +\n"
        "                '.hk-rc .hr2 .hd2{flex:0 0 96px;text-align:center}.hk-rc .hd2 .dl{display:block;font-style:normal;font-size:10px;letter-spacing:.4px;color:#7b86a0;text-transform:uppercase}' +\n"
        "                '.hk-rc .fh.pki{background:none;color:#0b2a5b;font-size:13px;letter-spacing:.4px;text-transform:uppercase;border-radius:0;border-bottom:2px solid #0b2a5b;padding:4px 0;margin-top:14px}' +\n"
        "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
