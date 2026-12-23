import sys
p=sys.argv[1]; s=open(p).read()
if 'HKRV236' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',s.count(a),a[:80]); sys.exit(1)
    s=s.replace(a,b)
# 1 date style  Monday | 28 December 2026
rep("return W[dt.getUTCDay()] + ' ' + (d < 10 ? '0' : '') + d + ' ' + M[mo - 1] + ' ' + y;",
    "return W[dt.getUTCDay()] + ' | ' + (d < 10 ? '0' : '') + d + ' ' + M[mo - 1] + ' ' + y; /* HKRV236 */")
# flight rows: full day and date on one line
rep("<div><small>' + e(dd.w) + '</small><b>' + e(dd.t) + '</b></div><div class=\"bg2\">",
    "<div><small>DATE</small><b>' + e(self.fdate(l.depDate)) + '</b></div><div class=\"bg2\">")
# 2 first card: new name, nights chip leaves
rep("'<div class=\"pk\"><small>Package' + (nts ? '<span class=\"chip\">' + nts + ' NIGHTS</span>' : '') + (visa",
    "'<div class=\"pk\"><small>Sector &amp; Travel Date' + (visa")
# 3 third card: nights instead of available seats
rep("<div><small>Available seats</small><b class=\"big\">' + this.avail + '</b></div>",
    "<div><small>Package nights</small><b class=\"big\">' + (nts ? nts + ' NIGHTS' : '-') + '</b></div>")
# 4 gender removed: one counter per type
rep("[['M', 'Male'], ['F', 'Female']].map(function (g) { return '<div class=\"rv-c\"><small>' + g[1] + '</small><button",
    "[['M', '']].map(function (g) { return '<div class=\"rv-c\"><button")
rep("sex: g}); } }); }); this.pax = a; }","sex: ''}); } }); }); this.pax = a; }")
rep(".rv-r{display:grid;grid-template-columns:minmax(130px,1.2fr) 190px 190px 1fr;",".rv-r{display:grid;grid-template-columns:minmax(130px,1.2fr) 190px 1fr;")
# 5 seats line with the three types
rep("<div class=\"rv-s\">Seats needed <b>' + this.pax.length + '</b> of <b>' + this.avail + '</b> available</div>",
    "<div class=\"rv-s\">Seats needed <b>' + this.pax.length + '</b> &nbsp;(Adults <b>' + this.n.Adult.M + '</b> &middot; Children <b>' + this.n.Child.M + '</b> &middot; Infants <b>' + this.n.Infant.M + '</b>) &nbsp;of <b>' + this.avail + '</b> available</div>")
# 6 header row stays fixed while the page scrolls
rep("$r.find('[data-act=\"back\"]').on('click'",
    "(function () { var nb = $('#navbar'), top = nb.length ? Math.round(nb.outerHeight()) : 44, bg = 'rgb(243,234,211)'; $r.parents().each(function () { var c = $(this).css('background-color'); if (c && c !== 'transparent' && !/rgba\\(.*,\\s*0\\)$/.test(c)) { bg = c; return false; } }); $r.find('.sum').css({position: 'sticky', top: top + 'px', zIndex: 30, background: bg, padding: '6px 0 6px', margin: '0 0 6px'}); }());\n            $r.find('[data-act=\"back\"]').on('click'")
open(p,'w').write(s); print('patched')
