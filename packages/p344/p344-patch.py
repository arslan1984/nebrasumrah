#!/usr/bin/env python3
# p344 (HKTH344): a seats-only hold opens as the UR invoice (no separate hold page); the hold buttons are on the invoice. usage: p344-patch.py <list|receipt|confirm> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKTH344' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'list':
    rep("window.location.hash = (b0.tba && $r.data('st') === 'UR') ? '#CPackageBooking/confirm/id=' + id : '#CPackageBooking/receipt/id=' + id + (k === 'res' ? '&view=ur' : ''); });", "window.location.hash = '#CPackageBooking/receipt/id=' + id + (k === 'res' ? '&view=ur' : ''); /* HKTH344: a hold opens as the UR invoice too */ });")
elif kind == 'confirm':
    rep("{ this.drawHold(); return; } /* HKGS315 */", "{ window.location.replace(window.location.pathname + window.location.search + '#CPackageBooking/receipt/id=' + this.bk.id + '&view=ur'); return; } /* HKGS315 */ /* HKTH344: the hold page is replaced by the UR invoice */")
elif kind == 'receipt':
    rep("var vur = this.vur && fw.stage !== 'UR';", "var vur = this.vur && fw.stage !== 'UR', hold = !!b.tba && /seatHold/.test(String(b.passengers || '')); /* HKTH344 */\n            if (hold && b.tbaClosed && !(parseInt(b.seats, 10) > 0) && !(b.status === 'Expired' || b.status === 'Cancelled')) { fw = {stage: 'UR', status: 'Confirmed'}; }")
    rep("(fw.stage === 'UB' ? 'Umrah Package Booking' : 'Umrah Package Reservation');", "(fw.stage === 'UB' ? 'Umrah Package Booking' : hold ? 'Group Reservation (Seats Only)' : 'Umrah Package Reservation');")
    rep("(nts ? '<div><span>Nights</span>' + nts + '</div>' : '')", "(nts && !hold ? '<div><span>Nights</span>' + nts + '</div>' : '')")
    rep("'</div><div><span>Makkah Hotel</span>' + e(g.makkahHotel) + '</div><div><span>Madinah Hotel</span>' + e(g.madinahHotel) + '</div>' +", "'</div>' + (hold ? '<div><span>Seats Still Held</span>' + (parseInt(b.seats, 10) || 0) + '</div><div><span>Booked From This Hold</span><b data-gb>-</b></div><div><span>Deadline</span>' + e(this.fmtExpiry(b.tbaDeadline || b.holdExpiry)) + '</div>' : '<div><span>Makkah Hotel</span>' + e(g.makkahHotel) + '</div><div><span>Madinah Hotel</span>' + e(g.madinahHotel) + '</div>') +")
    rep("pkgBlock + '<table>' + head + rows + total + '</table>' + (st === 'final'", "(hold ? '' : pkgBlock + '<table>' + head + rows + total + '</table>') + (st === 'final'")
    rep(": isUR ? 'THIS IS A RESERVATION ONLY.", ": hold ? 'SEATS ONLY. THE HOTEL AND ROOMS ARE CHOSEN WHEN THE PASSENGERS ARE BOOKED FROM THIS HOLD. SEATS NOT BOOKED BY THE DEADLINE ARE RELEASED.' : isUR ? 'THIS IS A RESERVATION ONLY.")
    rep("(isUR && b.holdExpiry && !expired ? ' PAYMENT IS DUE", "(isUR && !hold && b.holdExpiry && !expired ? ' PAYMENT IS DUE")
    rep("canConf = isUR && !expired && usr", "canConf = isUR && !hold && !expired && usr")
    rep("(canCancel ? '<button class=\"pb\" data-act=\"cancel\"", "(hold ? '<button class=\"pb\" data-act=\"hhot\" style=\"margin-right:8px;background:#fff;color:#0b2a5b;border:1px solid #c9a646\">&#127976; Held hotels</button>' : '') + (hold && !expired && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? '<button class=\"pb\" data-act=\"hbook\" style=\"margin-right:8px;background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b\">Book passengers from this hold</button>' : '') + (canCancel ? '<button class=\"pb\" data-act=\"cancel\"")
    rep("if (window.hkHoldBox) {", "if (window.hkHoldBox && !hold) {")
    rep("            $r.find('[data-act=\"ub\"]').on('click',", """            if (hold) { /* HKTH344: the hold buttons and the booked count */
                $r.find('[data-act="hbook"]').on('click', function () { window.HKGR = {id: b.id, name: b.name, seats: parseInt(b.seats, 10) || 0, pkg: String(b.packageId), t: Date.now()}; window.HKROOM = null; window.location.hash = '#CPackageBooking/book/id=' + b.packageId; });
                $r.find('[data-act="hhot"]').on('click', function () {
                    var r0 = {}; try { r0 = JSON.parse(b.tbaRates || '{}') || {}; } catch (x) {}
                    var opts = Array.isArray(r0.opts) && r0.opts.length ? r0.opts : [{id: b.packageId, mk: b.packageName || 'Package', md: '', rates: r0}];
                    require(['custom:hk-grlock'], function (L) { L.hotels({opts: opts, name: b.name, lock: b.createdAt, pdf: b.tbaProofId || b.tbaPdf, pick: null}); });
                });
                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 100, select: 'seats,status', where: [{type: 'equals', attribute: 'tbaLineOf', value: b.id}]}).then(function (r) {
                    var n = 0; (r.list || []).forEach(function (x) { if (x.status !== 'Cancelled' && x.status !== 'Expired' && x.status !== 'Voided') { n += parseInt(x.seats, 10) || 0; } });
                    $r.find('[data-gb]').text(n);
                }, function () {});
            }
            $r.find('[data-act="ub"]').on('click',""")
open(path, 'w', encoding='utf-8').write(s + ('\n// HKTH344\n' if kind != 'confirm' else '\n/* HKTH344 */\n'))
print('patched', kind)
