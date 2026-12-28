#!/usr/bin/env python3
# p316 (HKGS316): tidy the seats-only hold screen, cancel a hold, back to the Reservation list. usage: p316-patch.py <live|reserve|confirm|receipt> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKGS316' in s:
    print('already patched'); sys.exit(2)
def rep(old, new, label):
    global s
    if s.count(old) != 1:
        print('ANCHOR %s found %d times' % (label, s.count(old))); sys.exit(1)
    s = s.replace(old, new)
if kind == 'live':
    rep(r"""(st.childWith + st.childWo ? ' \u00b7 ' + st.childWith + ' with bed, ' + st.childWo + ' without bed' : '')""", "''", 'kids')
elif kind == 'reserve':
    rep("Passport is required for every passenger you add. The seats keep the rates of today. A PDF of this package and its rates is attached to the group as proof. Seats without a passenger are released at the deadline.",
        "Only seats are held now. A PDF of this package with every room rate is saved as proof, and these rates stay the same for the whole group. Seats not booked by the deadline are released.", 'banner')
    rep("if (this.tba) { $r.find('.rv-s').html('Seats held <b>' + this.pax.length + '</b> &nbsp;(' + e(this.tbaSum()) + ')'); }",
        "if (this.tba) { $r.find('.rv-s').html('Seats held <b>' + this.pax.length + '</b> &nbsp;(' + e(this.tbaSum()) + ')'); $r.find('.tot').hide(); $r.find('.sum .big').text('ALL ROOM TYPES').closest('div').find('small').first().text('Rates'); } /* HKGS316: no price for a seats-only hold */", 'tot')
elif kind == 'confirm':
    rep("(!closed && seats > 0 ? '<button type=\"button\" data-grbook",
        "(!closed ? '<button type=\"button\" data-grcancel class=\"bg\" style=\"cursor:pointer\">Cancel hold</button>' : '') + (!closed && seats > 0 ? '<button type=\"button\" data-grbook", 'cbtn')
    rep("            $r.find('[data-grbook]').on('click', function () {",
        """            $r.find('[data-grcancel]').on('click', function () { /* HKGS316 */
                var go = function () { Espo.Ui.notify('Cancelling...'); Espo.Ajax.postRequest('AgentPortal/CancelBooking', {scope: 'CPackageBooking', id: b.id}).then(function () { Espo.Ui.notify(false); Espo.Ui.success('Group reservation cancelled. The seats are released.'); window.location.hash = '#CPackageBooking/res/st=cancelled'; }, function () { Espo.Ui.notify(false); }); };
                require(['custom:hk-pax3'], function (X) { X.css(); X.modal('<h3>Cancel this group reservation?</h3><p>The seats that are still held are released.</p><div class="hkp-act"><button class="hkp-g" data-c>No</button><button class="hkp-b" data-y>Yes, cancel</button></div>', function ($o, close) { $o.find('[data-c]').on('click', function () { close(); }); $o.find('[data-y]').on('click', function () { close(); go(); }); }); });
            });
            $r.find('[data-grbook]').on('click', function () {""", 'chandler')
elif kind == 'receipt':
    rep("Espo.Ui.success('Reservation cancelled. The seats are back on sale.'); window.location.hash = '#CPackageBooking';",
        "Espo.Ui.success('Reservation cancelled. The seats are back on sale.'); window.location.hash = /\\/portal(\\/|$)/.test(window.location.pathname) ? '#CPackageBooking/res/st=cancelled' : '#CPackageBooking'; /* HKGS316 */", 'rc')
s += "\n/* HKGS316 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched', kind)
