#!/usr/bin/env python3
# p339 (HKVU339): a Reservations row opens the reservation (UR) view of the record, a Bookings row opens the booking (UB). usage: p339-patch.py <list|receipt|ctl> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKVU339' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'list':
    rep("""this.$el.find('tr.r').on('click', function () { var $r = $(this); window.location.hash = ($r.data('st') === 'UR' ? '#CPackageBooking/confirm/id=' : '#CPackageBooking/receipt/id=') + $r.data('id'); });""",
        """this.$el.find('tr.r').on('click', function () { var $r = $(this), id = $r.data('id'), b0 = (me.rows || []).filter(function (x) { return x.id === id; })[0] || {}; /* HKVU339: a seats-only hold keeps its hold page; every other row opens the invoice (Reservations: the UR view, Bookings: the UB view) */
                window.location.hash = (b0.tba && $r.data('st') === 'UR') ? '#CPackageBooking/confirm/id=' + id : '#CPackageBooking/receipt/id=' + id + (k === 'res' ? '&view=ur' : ''); });""")
elif kind == 'ctl':
    rep("this.main('custom:views/c-package-booking/receipt6', {id: (options || {}).id});", "this.main('custom:views/c-package-booking/receipt6', {id: (options || {}).id, view: (options || {}).view}); /* HKVU339 */")
elif kind == 'receipt':
    rep("            this.stage = null;\n", "            this.stage = null; this.vur = this.options.view === 'ur'; /* HKVU339 */\n")
    rep("fw = this.flowOf(b), isUR = fw.stage === 'UR';\n",
        """fw = this.flowOf(b), isUR = fw.stage === 'UR';
            /* HKVU339: the reservation view of a record that is already a booking: the same invoice as UR, status Confirmed, with a button to the booking */
            var vur = this.vur && fw.stage !== 'UR';
            if (vur) { st = 'hold'; fw = {stage: 'UR', status: (fw.status === 'Cancelled' || fw.status === 'Expired') ? fw.status : 'Confirmed'}; }
""")
    rep("if (fw.stage === 'UB' && pax.length) {", "if ((fw.stage === 'UB' || vur) && pax.length) {")
    rep("(b.holdExpiry && !expired ? '<small>Expiry Time: '", "(b.holdExpiry && !expired && !vur ? '<small>Expiry Time: '")
    rep("(isUR ? 'THIS IS A RESERVATION ONLY.", "(vur ? 'THIS RESERVATION IS CONFIRMED. IT IS NOW BOOKING UB ' + e(b.name) + '. IT IS NOT A TICKET.' : isUR ? 'THIS IS A RESERVATION ONLY.")
    rep("(isUR ? '<div class=\"tc\"><h5>Notes</h5>", "(isUR || vur ? '<div class=\"tc\"><h5>Notes</h5>")
    rep("'<button class=\"pb\" data-act=\"print\"><i class=\"fas fa-print\"></i> Print / Save PDF</button></div>';", "(vur ? '<button class=\"pb\" data-act=\"ub\" style=\"margin-right:8px;background:#0b2a5b;color:#f3d98b\">Open booking UB ' + e(b.name) + ' &rarr;</button>' : '') + '<button class=\"pb\" data-act=\"print\"><i class=\"fas fa-print\"></i> Print / Save PDF</button></div>';")
    rep("            var $r = this.$el.find('.hk-rcw').html(tabs + card);\n", "            var $r = this.$el.find('.hk-rcw').html(tabs + card);\n            $r.find('[data-act=\"ub\"]').on('click', function () { window.location.hash = '#CPackageBooking/receipt/id=' + b.id; }); /* HKVU339 */\n")
open(path, 'w', encoding='utf-8').write(s + '\n// HKVU339\n')
print('patched', kind)
