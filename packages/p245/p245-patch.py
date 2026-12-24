import sys
p=sys.argv[1]; s=open(p).read()
if 'HKBAGC245' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:70]); sys.exit(1)
    s=s.replace(a,b)
SVG="<svg class=\"bgi\" viewBox=\"0 0 24 24\" width=\"19\" height=\"19\" aria-hidden=\"true\"><rect x=\"6\" y=\"6\" width=\"12\" height=\"13\" rx=\"2.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"M10 6V3.5h4V6M9.5 10v5M14.5 10v5M8.5 19v1.8M15.5 19v1.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>"
rep("(bag ? e(bag) + ' KG' : '')","(bag ? '<span class=\"bgp\">" + SVG + "' + e(bag) + ' KG</span>' : '')")
rep(".hk-bk .fr .bg2{font-size:15px;color:#0b2a5b;font-weight:800;background:#f6ecd2;border-radius:99px;padding:3px 12px;white-space:nowrap}",
    ".hk-bk .fr .bg2{background:none;padding:0}.hk-bk .fr .bgp{display:inline-flex;align-items:center;gap:7px;font-size:15px;color:#0b2a5b;font-weight:800;background:#f6ecd2;border-radius:99px;padding:3px 14px 3px 8px;white-space:nowrap}.hk-bk .fr .bgp .bgi{color:#b8860b;flex:none}/* HKBAGC245 */")
open(p,'w').write(s); print('patched')
