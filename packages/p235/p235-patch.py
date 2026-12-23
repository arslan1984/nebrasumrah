import sys
p=sys.argv[1]; s=open(p).read()
if 'HKCHIP235' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:70]); sys.exit(1)
    s=s.replace(a,b)
rep("#hk-pd .hkf2{display:flex;flex-wrap:nowrap;gap:5px;margin-top:6px;overflow-x:auto;scrollbar-width:none}",
    "#hk-pd .hkf2{display:flex;flex-wrap:nowrap;justify-content:center;gap:5px;margin-top:7px;overflow:hidden}/* HKCHIP235 */")
rep("#hk-pd .hkf2 button{flex:0 0 auto;white-space:nowrap;border:1px solid #d9b25f;border-radius:99px;padding:2px 9px;font:700 10.5px Segoe UI,sans-serif;background:transparent;color:#f3d98b;cursor:pointer;letter-spacing:0}",
    "#hk-pd .hkf2 button{flex:0 1 auto;min-width:0;white-space:nowrap;border:1px solid #f6ecd2;border-radius:8px;padding:3px 9px 3px 7px;font:700 10.5px Segoe UI,sans-serif;background:#f6ecd2;color:#0b2a5b;cursor:pointer;letter-spacing:0;transition:background .15s,box-shadow .15s}#hk-pd .hkf2 button:before{content:\\'\\';display:inline-block;width:6px;height:6px;border-radius:50%;border:1.5px solid #c9992f;margin-right:6px;vertical-align:1px;box-sizing:content-box}#hk-pd .hkf2 button:hover{background:#fbf3df}")
rep("#hk-pd .hkf2 button.on{background:#f3d98b;color:#0b2a5b;border-color:#f3d98b}",
    "#hk-pd .hkf2 button.on{background:#e2b857;border-color:#fbe9b0;box-shadow:0 2px 6px rgba(0,0,0,.35)}#hk-pd .hkf2 button.on:before{background:#0b2a5b;border-color:#0b2a5b}")
# header cards back to the original widths
rep('<col style=\\"width:36%\\"><col style=\\"width:36%\\"><col style=\\"width:7%\\"><col style=\\"width:7%\\"><col style=\\"width:7%\\"><col style=\\"width:7%\\">'
    if '\\"width:36%' in s else '<col style="width:36%"><col style="width:36%"><col style="width:7%"><col style="width:7%"><col style="width:7%"><col style="width:7%">',
    '<col style=\\"width:32%\\"><col style=\\"width:32%\\"><col style=\\"width:9%\\"><col style=\\"width:9%\\"><col style=\\"width:9%\\"><col style=\\"width:9%\\">'
    if '\\"width:36%' in s else '<col style="width:32%"><col style="width:32%"><col style="width:9%"><col style="width:9%"><col style="width:9%"><col style="width:9%">')
open(p,'w').write(s); print('patched')
