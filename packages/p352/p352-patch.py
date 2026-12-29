#!/usr/bin/env python3
# p352 (HKPV352): View, Confirm and Book passengers open in a large pop-up on the same page (the list stays behind). usage: p352-patch.py <list|receipt> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKPV352' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'list':
    rep("        onRemove: function () { clearInterval(this._t); clearInterval(this._tk); },", """        /* HKPV352: the invoice, the confirm form and the booking form open in a pop-up; the list stays behind */
        popView: function (view, options, title, width, esc) {
            var me = this;
            require(['custom:hk-popview'], function (PV) { PV.open({parent: me, view: view, options: options, title: title, width: width, esc: esc, onDone: function () { me.load(true); }}); });
        },
        popInv: function (id, view) {
            var me = this, b0 = (this.rows || []).filter(function (x) { return x.id === id; })[0] || {}, num = b0.tbaLineOf ? String(b0.name).replace(/-\\d+$/, '') : b0.name;
            this.popView('custom:views/c-package-booking/receipt6', {id: id, view: view, openIn: function (nid) { me.popInv(nid, ''); }}, view === 'ur' ? 'Reservation UR ' + num : 'Booking UB ' + b0.name, '1000px', true);
        },
        onRemove: function () { clearInterval(this._t); clearInterval(this._tk); },""")
    rep("window.location.hash = '#CPackageBooking/receipt/id=' + id + (k === 'res' ? '&view=ur' : ''); /* HKTH344: a hold opens as the UR invoice too */ });", "me.popInv(id, k === 'res' ? 'ur' : ''); /* HKTH344: a hold opens as the UR invoice too */ });")
    rep("window.HKROOM = null; window.location.hash = '#CPackageBooking/book/id=' + b0.packageId; }", "window.HKROOM = null; me.popView('custom:views/c-package-booking/reserve7', {id: b0.packageId}, 'Book passengers from hold UR ' + b0.name, '1280px', false); }")
    rep("else if (a === 'conf') { window.location.hash = '#CPackageBooking/confirm/id=' + id; }", "else if (a === 'conf') { me.popView('custom:views/c-package-booking/confirm7', {id: id}, 'Confirming hold booking \\u00b7 UR ' + (b0.tbaLineOf ? String(b0.name).replace(/-\\d+$/, '') : b0.name), '1280px', false); }")
elif kind == 'receipt':
    rep("$r.find('[data-act=\"ub\"]').on('click', function () { window.location.hash = '#CPackageBooking/receipt/id=' + b.id; });", "$r.find('[data-act=\"ub\"]').on('click', function () { if (self.options.openIn) { self.options.openIn(b.id); } else { window.location.hash = '#CPackageBooking/receipt/id=' + b.id; } }); /* HKPV352 */")
open(path, 'w', encoding='utf-8').write(s + '\n// HKPV352\n')
print('patched', kind)
