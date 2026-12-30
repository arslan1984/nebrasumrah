#!/usr/bin/env python3
# p383 (HKGP383): Hold Seats screen: only the pax next to "Passengers", adults / children / infants in the card, gold glowing Hold button, airline and rates boxes: label in the corner, value in the middle, smaller logo. usage: p383-patch.py <reserve7.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKGP383' in s:
    print('already patched'); sys.exit(2)
def rep(a, b, n=1):
    global s
    if s.count(a) != n:
        print('ANCHOR found %d times (need %d): %s' % (s.count(a), n, a[:100])); sys.exit(1)
    s = s.replace(a, b)

rep("$r.find('.rv-s').remove(); $r.find('.ft').css({marginTop: 0, paddingTop: 0, borderTop: 0, justifyContent: 'flex-end'}); $r.find('h4').filter(function () { return $(this).text() === 'Passengers'; }).append('<span class=\"gp\">' + e(this.tbaSum()) + '</span><span class=\"gp\">' + this.pax.length + ' PAX</span>'); /* HKHS381 */",
    "var tc = function (t) { return self.pax.filter(function (x) { return x.type === t; }).length; }; $r.find('.rv-s').html('Adults <b>' + tc('Adult') + '</b> &middot; Children <b>' + tc('Child') + '</b> &middot; Infants <b>' + tc('Infant') + '</b>'); $r.find('.ft').css({marginTop: 0, paddingTop: 0, borderTop: 0}); $r.find('h4').filter(function () { return $(this).text() === 'Passengers'; }).append('<span class=\"gp\">' + this.pax.length + ' PAX</span>'); /* HKHS381 HKGP383 */")
rep("<button class=\"bt\" data-act=\"reserve\">'", "<button class=\"bt' + (this.tba ? ' gb' : '') + '\" data-act=\"reserve\">'")
rep(".hk-bk .sum div.alc{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.hk-bk .sum .al b{font-size:18px}",
    ".hk-bk .sum div.alc,.hk-bk .sum div.rtc{display:flex;flex-direction:column}.hk-bk .sum div.alc .al{flex:1;margin-top:0}.hk-bk .sum div.rtc .big{flex:1;display:flex;align-items:center;justify-content:center;text-align:center}.hk-bk .sum .al b{font-size:16px}.hk-bk .bt.gb{background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b;border:1px solid #b8923a;font-weight:700;box-shadow:0 0 10px 2px rgba(243,217,139,.85),0 0 22px rgba(217,178,95,.55)}")
rep("height:42px;max-width:96px", "height:34px;max-width:80px")
rep("<div><small>Price per person</small><b class=\"big\">", "<div class=\"rtc\"><small>Price per person</small><b class=\"big\">")
s += "\n/* HKGP383 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched')
