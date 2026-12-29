#!/usr/bin/env python3
# p365 (HKPS365): pop-ups show a loading placeholder at once while the record loads. usage: p365-patch.py <hk-popview.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKPS365' in s:
    print('already patched'); sys.exit(2)
a = "        parent.createView(key, cfg.view, opt, function (v) { v.render(); });"
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
b = """        /* HKPS365: the pop-up frame shows a placeholder right away; the record's own screen replaces it when it is ready */
        if (!document.getElementById('hk-ps-css')) { var pst = document.createElement('style'); pst.id = 'hk-ps-css'; pst.textContent = '@keyframes hkps{0%{opacity:.5}50%{opacity:1}100%{opacity:.5}}.hk-ps{animation:hkps 1.1s ease-in-out infinite;min-height:320px}.hk-ps div{background:#e9e1d0;border-radius:10px;margin:0 0 12px}'; document.head.appendChild(pst); }
        $o.find('#hk-pv-host').html('<div class="hk-ps"><div style="height:70px;background:#0b2a5b"></div><div style="height:46px"></div><div style="height:120px;background:#fff;border:1px solid #e3d9c2"></div><div style="height:46px"></div></div>');
""" + a
s = s.replace(a, b)
open(path, 'w', encoding='utf-8').write(s + '\n// HKPS365\n')
print('patched')
