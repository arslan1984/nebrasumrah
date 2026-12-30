#!/usr/bin/env python3
# p397 (HKGM397): Group Reservation mode on Umrah Packages: Makkah / Madinah hotel filters go grey, "View Options & Prices" reads "Select Flights"
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKGM397' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("    var R = 'client/custom/res/hotels/';\n", """    var R = 'client/custom/res/hotels/';
    function grLook() { /* HKGM397 */
        var on = !!window.HKTBAON && !(window.HKTBAADD && Date.now() - window.HKTBAADD.t < 3600000);
        $('.hk-up .fld').each(function () {
            var t = $(this).find('label').text().toUpperCase(); if (t.indexOf('MAKKAH HOTEL') < 0 && t.indexOf('MADINAH HOTEL') < 0) { return; }
            var $s = $(this).find('select');
            if (on) { if (!$s.data('hkg')) { $s.data('hkg', 1).prop('disabled', true); $(this).css({opacity: 0.45, filter: 'grayscale(1)', pointerEvents: 'none'}); } }
            else if ($s.data('hkg')) { $s.data('hkg', 0).prop('disabled', false); $(this).css({opacity: '', filter: '', pointerEvents: ''}); }
        });
        $('.hk-up .sd').each(function () { var n = this.firstChild; if (n && n.nodeType === 3) { var w = on ? 'Select Flights' : 'View Options & Prices'; if (n.nodeValue !== w) { n.nodeValue = w; } } });
    }
""")
rep("var self = this; this.css(); /* HKNF362 */", "var self = this; this.css(); /* HKNF362 */ /* HKGM397 */ try { var gob = new MutationObserver(grLook); gob.observe(this.$el[0], {childList: true, subtree: true}); var giv = setInterval(function () { if (!$.contains(document.body, self.$el[0])) { clearInterval(giv); gob.disconnect(); return; } grLook(); }, 400); } catch (er) {}")
s += "\n/* HKGM397 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
