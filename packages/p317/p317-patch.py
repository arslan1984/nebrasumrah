#!/usr/bin/env python3
# p317 (HKGS317): "Book passengers from this hold" opens the passenger screen of the held package directly. usage: p317-patch.py <confirm|reserve> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKGS317' in s:
    print('already patched'); sys.exit(2)
def rep(old, new, label):
    global s
    if s.count(old) != 1:
        print('ANCHOR %s found %d times' % (label, s.count(old))); sys.exit(1)
    s = s.replace(old, new)
if kind == 'confirm':
    rep("window.HKGRPICK = {id: b.id, name: b.name, seats: seats, pkg: b.packageId, t: Date.now()}; window.HKTBAMODE = 0; window.location.hash = '#CPackage/live';",
        "window.HKGR = {id: b.id, name: b.name, seats: seats, pkg: String(b.packageId), t: Date.now()}; window.HKROOM = null; window.location.hash = '#CPackageBooking/book/id=' + b.packageId; /* HKGS317 */", 'btn')
elif kind == 'reserve':
    rep("""$r.find('[data-act="back"]').on('click', function () { if (self.tba) { window.HKTBAMODE = Date.now(); } /* HKTBA278 */ window.location.hash = '#CPackage/live'; });""",
        """$r.find('[data-act="back"]').on('click', function () { if (self.gr) { window.HKGR = null; window.location.hash = '#CPackageBooking/confirm/id=' + self.gr.id; return; } /* HKGS317 */ if (self.tba) { window.HKTBAMODE = Date.now(); } /* HKTBA278 */ window.location.hash = '#CPackage/live'; });""", 'back')
    rep("""var h = '<span class="bk" data-act="back"><i class="fas fa-arrow-left"></i> Back to Umrah Packages</span>""",
        """var h = '<span class="bk" data-act="back"><i class="fas fa-arrow-left"></i> ' + (this.gr ? 'Back to hold UR ' + e(this.gr.name) : 'Back to Umrah Packages') + '</span>""", 'label')
    rep("var go = (self.tba ? '#CPackageBooking/confirm/id=' : '#CPackageBooking/receipt/id=') + b.id;",
        "var go = (self.tba ? '#CPackageBooking/confirm/id=' : '#CPackageBooking/receipt/id=') + b.id; if (self.gr) { go = '#CPackageBooking/confirm/id=' + self.gr.id; Espo.Ui.success('Batch ' + b.name + ' reserved for ' + self.pax.length + ' seats. Open it below to add the passports.'); } /* HKGS317 */", 'go')
s += "\n/* HKGS317 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched', kind)
