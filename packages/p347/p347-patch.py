#!/usr/bin/env python3
# p347 (HKAC347): the ACTION column of Reservations holds the row actions (View, Held hotels, Book passengers, Confirm, Cancel); the button style loads on every refresh. usage: p347-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKAC347' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
# the style tag is replaced, so the new rules apply even in a page that already loaded the old ones
rep("if ($('#hk-rb-css').length) { return; }", "$('#hk-rb-css').remove(); /* HKAC347 */")
rep(".hk-rb .vwb:hover{filter:brightness(1.15)}", ".hk-rb .vwb:hover{filter:brightness(1.15)}.hk-rb .acs{display:flex;flex-direction:column;gap:5px;align-items:stretch}.hk-rb .vwb{white-space:nowrap;font-size:12px;padding:5px 10px}.hk-rb .vwb.g{background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b}.hk-rb .vwb.w{background:#fff;color:#0b2a5b}.hk-rb .vwb.r{background:#fff;color:#8a1c1c;border-color:#8a1c1c}")
rep("[9, 10, 28, 11, 11, 11, 10, 10]", "[8, 9, 22, 10, 9, 9, 9, 24]")
rep("[8, 10, 26, 6, 10, 6, 12, 13, 9]", "[8, 10, 26, 6, 10, 6, 12, 13, 9]")
rep("var vb = '<button type=\"button\" class=\"vwb\" data-vw>View</button>'; /* HKVB346 */", """var vb = '<button type="button" class="vwb" data-vw>View</button>'; /* HKVB346 */
                if (k === 'res') { /* HKAC347: the buttons that were on the invoice are on the row */
                    var us = me.getUser && me.getUser(), por = !!(us && us.isPortal && us.isPortal()), adm = !!(us && us.isAdmin && us.isAdmin()), live = !dead(b), ab = function (a, t, c) { return '<button type="button" class="vwb ' + c + '" data-a="' + a + '">' + t + '</button>'; };
                    if (b.tba && /seatHold/.test(String(b.passengers || ''))) {
                        vb += ab('hot', '&#127976; Held hotels', 'w') + (live && !b.tbaClosed && (parseInt(b.seats, 10) || 0) > 0 ? ab('book', 'Book passengers', 'g') : '') + (live && b.status === 'On Hold' && por ? ab('cancel', 'Cancel hold', 'r') : '');
                    } else if (b.stage === 'UR') {
                        vb += (live && (por || adm) ? ab('conf', 'Confirm Reservation', '') : '') + (live && b.status === 'On Hold' && por ? ab('cancel', 'Cancel Reservation', 'r') : '');
                    }
                }
                vb = '<div class="acs">' + vb + '</div>';""")
rep("/* HKTH344: a hold opens as the UR invoice too */ });", """/* HKTH344: a hold opens as the UR invoice too */ });
            this.$el.find('[data-a]').on('click', function () { /* HKAC347 */
                var $b = $(this), a = $b.attr('data-a'), id = $b.closest('tr.r').data('id'), b0 = (me.rows || []).filter(function (x) { return x.id === id; })[0] || {};
                if (a === 'book') { window.HKGR = {id: b0.id, name: b0.name, seats: parseInt(b0.seats, 10) || 0, pkg: String(b0.packageId), t: Date.now()}; window.HKROOM = null; window.location.hash = '#CPackageBooking/book/id=' + b0.packageId; }
                else if (a === 'conf') { window.location.hash = '#CPackageBooking/confirm/id=' + id; }
                else if (a === 'hot') {
                    var r0 = {}; try { r0 = JSON.parse(b0.tbaRates || '{}') || {}; } catch (x) {}
                    var opts = Array.isArray(r0.opts) && r0.opts.length ? r0.opts : [{id: b0.packageId, mk: b0.packageName || 'Package', md: '', rates: r0}];
                    require(['custom:hk-grlock'], function (L) { L.hotels({opts: opts, name: b0.name, lock: b0.createdAt, pdf: b0.tbaProofId || b0.tbaPdf, pick: null}); });
                } else if (a === 'cancel') {
                    require(['custom:hk-pax3'], function (X) { X.css(); X.modal('<h3>' + (b0.tba ? 'Cancel this group reservation?' : 'Cancel this reservation?') + '</h3><p>' + (b0.tba ? 'The seats that are still held are released.' : 'Its seats go back on sale.') + '</p><div class="hkp-act"><button class="hkp-g" data-c>No</button><button class="hkp-b" data-y>Yes, cancel</button></div>', function ($o, close) {
                        $o.find('[data-c]').on('click', function () { close(); });
                        $o.find('[data-y]').on('click', function () { close(); Espo.Ui.notify('Cancelling...'); Espo.Ajax.postRequest('AgentPortal/CancelBooking', {scope: 'CPackageBooking', id: id}).then(function () { Espo.Ui.notify(false); Espo.Ui.success('Cancelled.'); me.load(true); }, function () { Espo.Ui.notify(false); }); });
                    }); });
                }
            });""")
open(path, 'w', encoding='utf-8').write(s + '\n// HKAC347\n')
print('patched')
