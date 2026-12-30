#!/usr/bin/env python3
# p381 (HKHS381): Hold Seats screen: nights and pax on two lines, bigger centred airline logo, no Group card, no Change seats / Change flight, glowing gold pax next to "Passengers", "Hold N Seats". usage: p381-patch.py <reserve7.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHS381' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)

# package & room type: nights on one line, the seats on the next
rep("<small>Package &amp; room type</small><b>' + (nts ? nts + ' NIGHTS' : '') + (nts ? ' &middot; ' : '') + e(",
    "<small>Package &amp; room type</small><b>' + (nts ? nts + ' NIGHTS' : '') + '</b><b style=\"display:block;margin-top:2px\">' + e(")

# airline: bigger logo with the name, in the middle of the box
rep("+ pkgCard + '<div><small>Airline'", "+ pkgCard + '<div class=\"alc\"><small>Airline'")
rep(".hk-bk .sum .al{display:flex;align-items:center;gap:8px;margin-top:2px}",
    ".hk-bk .sum .al{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:2px}.hk-bk .sum div.alc{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.hk-bk .sum .al b{font-size:18px}.hk-bk .gp{background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b;border-radius:99px;padding:3px 14px;font-size:13px;font-weight:700;box-shadow:0 0 10px 2px rgba(243,217,139,.85),0 0 22px rgba(217,178,95,.55);white-space:nowrap}")
rep("height:30px;max-width:64px", "height:42px;max-width:96px")

# no Group card on a seats-only hold (the group name is still made automatically)
i = s.index("(this.tba ? '<h4>Group</h4><div class=\"card\">'")
j = s.index("                '<h4>Passengers</h4><div class=\"card\">'")
s = s[:i] + "(this.tba ? (this.tbaName = this._tbaPre ? this.tbaName : this.tbaAuto(), '') : '') + /* HKHS381 */\n" + s[j:]

# no Change seats / Change flight buttons
rep("""return '<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="hkp-g" data-tl-seats="1">Change seats</button><button type="button" class="hkp-g" data-tl-chg="1">Change flight</button></div>'; /* HKHO334 */ /* HKHO331 */""",
    "return ''; /* HKHS381 */")

# the pax next to "Passengers", gold with a glow; the "Seats held" line goes; the button says how many seats it holds
rep("$r.find('.rv-s').html('Seats held <b>' + this.pax.length + '</b> &nbsp;(' + e(this.tbaSum()) + ')');",
    "$r.find('.rv-s').remove(); $r.find('.ft').css({marginTop: 0, paddingTop: 0, borderTop: 0, justifyContent: 'flex-end'}); $r.find('h4').filter(function () { return $(this).text() === 'Passengers'; }).append('<span class=\"gp\">' + e(this.tbaSum()) + '</span><span class=\"gp\">' + this.pax.length + ' PAX</span>'); /* HKHS381 */")
rep("(this.tba ? 'Hold Seats' : 'Reserve')", "(this.tba ? 'Hold ' + this.pax.length + ' Seats' : 'Reserve')")
s += "\n/* HKHS381 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
