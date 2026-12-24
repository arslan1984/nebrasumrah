import sys
p=sys.argv[1]; s=open(p).read()
if 'HKRCP248' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
rep("'<div class=\"fh\">Package Details - ' + e(sector) + '</div><table><tr><th>City</th><th>Hotel</th><th>Distance</th><th>Stay</th></tr>' +",
    "'<div class=\"fh\">Package Details</div><table><tr><th></th><th>Hotel</th><th>Stay</th></tr>' + /* HKRCP248 */")
rep("+ '</b></td><td>' + e(dist) + '</td><td>' + n + ' Nights</td></tr>'; };","+ '</b></td><td>' + n + ' Nights</td></tr>'; };")
rep("<div class=\"al\"><div class=\"h\">AIRLINE</div><div class=\"ln lgl\">","<div class=\"al\"><div class=\"ln lgl\">")
rep("<div class=\"ln\">' + e(l.baggage) + ' KG</div>","<div class=\"ln bgl\"><svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" aria-hidden=\"true\"><rect x=\"6\" y=\"6\" width=\"12\" height=\"13\" rx=\"2.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"M10 6V3.5h4V6M9.5 10v5M14.5 10v5M8.5 19v1.8M15.5 19v1.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>' + e(l.baggage) + ' KG</div>")
rep(".hk-rc .fl .lgl{display:flex;align-items:center;height:26px}",".hk-rc .fl .lgl{display:flex;align-items:center;height:46px}.hk-rc .fl .bgl{display:flex;align-items:center;gap:6px}.hk-rc .fl .bgl svg{color:#b8860b;flex:none}")
rep(".hk-rc .fl .al img{max-height:26px;max-width:130px;",".hk-rc .fl .al img{max-height:44px;max-width:170px;")
rep("e(g.makkahHotel) + (g.makkahDistance ? ' (' + e(g.makkahDistance) + ')' : '') + '</div>","e(g.makkahHotel) + '</div>")
rep("e(g.madinahHotel) + (g.madinahDistance ? ' (' + e(g.madinahDistance) + ')' : '') + '</div>","e(g.madinahHotel) + '</div>")
rep("<p>PACKAGES &amp; INVOICES</p>","<p>PACKAGES INCLUDES</p>")
rep("by Nebras Travel &amp; Tours.</div>","by Nebras Al Fawz.</div>")
open(p,'w').write(s); print('patched')
