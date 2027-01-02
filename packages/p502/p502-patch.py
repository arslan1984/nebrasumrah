#!/usr/bin/env python3
# p502 (HKTH502): the heading word gets its gold tab in every print route (the tab is a real element made when the document is drawn, and drawn with a border so it prints even without background graphics)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKTH502' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("var $r = this.$el.find('.hk-rcw').html(tabs + card);",
    "var $r = this.$el.find('.hk-rcw').html(tabs + card); $r.find('.fh:not(.pki)').each(function () { var n0 = this.firstChild; if (n0 && n0.nodeType === 3 && $.trim(n0.nodeValue)) { $(n0).replaceWith('<span class=\"ftb\">' + e($.trim(n0.nodeValue)) + '</span>'); } }); /* HKTH502 */")
rep('<div class="fh">Transport</div><table class="trt">', '<div class="fh"><span class="ftb">Transport</span></div><table class="trt">')
css = ("@media print{.hk-rc.tvd .fh .ftb{display:inline-block;padding:0;border:solid #e6bf5a;border-width:5px 16px;background:#e6bf5a;box-shadow:inset 0 0 0 1000px #e6bf5a;border-radius:4px;line-height:1.2;color:#0b2a5b;font-weight:800;font-size:15px}}")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '" + css + "' + /* HKTH502 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
