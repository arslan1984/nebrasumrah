#!/usr/bin/env python3
# p421 (HKTR421): Transport section (Date / Type / Service / Route / Transporter) on the UR (confirmed) and UB documents, from the Transport Board
# usage: p421-patch.py <receipt|ctl> <file>
import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKTR421' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'receipt':
    rep("var inc = hold ? ['Air tickets'] : ['Air tickets', 'Umrah visa', 'Round trip bus transport', 'Accommodation', 'Ziyarat'];",
"""var trs = '';
                if ((b.status === 'Confirmed' || ubDoc) && !hold && legs.length && b.status !== 'Cancelled' && b.status !== 'Expired' && b.status !== 'Voided') { /* HKTR421: transport, like the travel voucher */
                    var hcs = []; [['MAKKAH', g.makkahHotel], ['MADINAH', g.madinahHotel], ['MAKKAH', g.makkahHotel2]].forEach(function (h) { if (h[1]) { hcs.push(h[0]); } });
                    var rT = function (k, svc, dt, rt) { return '<tr data-tl="' + k + '"><td class="tl-d">' + e(self.fmtDay(dt)) + '</td><td><b>BUS</b></td><td class="tl-s">' + svc + '</td><td class="tl-r">' + e(rt) + '</td><td class="tl-t"><b style="color:#b45309">PENDING</b></td></tr>'; };
                    trs = '<div class="fh">Transport</div><table class="trt"><tr><th>Date</th><th>Type</th><th>Service</th><th>Route</th><th>Transporter</th></tr>' +
                        rT('arr', 'Arrival', legs[0].arrDate || legs[0].depDate, 'JEDDAH AIRPORT \\u2192 ' + (hcs[0] || 'MAKKAH')) + rT('dep', 'Departure', legs[legs.length - 1].depDate, (hcs.length ? hcs[hcs.length - 1] : 'MAKKAH') + ' \\u2192 JEDDAH AIRPORT') + '</table>';
                }
                var inc = hold ? ['Air tickets'] : ['Air tickets', 'Umrah visa', 'Round trip bus transport', 'Accommodation', 'Ziyarat'];""")
    rep("'<div class=\"fh\">Hotels' + (hold ? ' <small style=\"font-weight:400;font-size:12px\">(chosen when booking from the hold)</small>' : '') + '</div>' + hrs +",
        "'<div class=\"fh\">Hotels' + (hold ? ' <small style=\"font-weight:400;font-size:12px\">(chosen when booking from the hold)</small>' : '') + '</div>' + hrs + trs +")
    rep("var $r = this.$el.find('.hk-rcw').html(tabs + card);",
"""var $r = this.$el.find('.hk-rcw').html(tabs + card);
            if ($r.find('tr[data-tl]').length && b.id) { /* HKTR421: what the Transport team assigned on the Transport Board */
                Espo.Ajax.getRequest('CPackageBooking/action/transportView', {id: b.id}).then(function (tv) {
                    (tv.legs || []).forEach(function (l) {
                        var $t = $r.find('tr[data-tl="' + l.key + '"]');
                        if (!$t.length) { if (l.key !== 'ex') { return; } $t = $('<tr data-tl="ex"><td class="tl-d"></td><td><b>BUS</b></td><td class="tl-s">Extra</td><td class="tl-r"></td><td class="tl-t"></td></tr>').appendTo($r.find('table.trt')); }
                        if (l.date) { $t.find('.tl-d').text(self.fmtDay(l.date)); }
                        if (l.route) { $t.find('.tl-r').text(l.route); }
                        $t.find('.tl-t').html(l.assigned ? e(l.transporter || 'ASSIGNED') : '<b style="color:#b45309">PENDING</b>');
                    });
                }, function (x) { if (x) { x.errorIsHandled = true; } });
            }""")
elif kind == 'ctl':
    rep("    private function deptData(Entity $e): array\n    {",
r"""    /** HKTR421: GET CPackageBooking/action/transportView?id=  the transport legs the Transport team assigned, for the UR / UB document */
    public function getActionTransportView(Request $request, Response $response): array
    {
        $id = (string) $request->getQueryParam('id');
        $e = $id !== '' ? $this->entityManager->getEntityById('CPackageBooking', $id) : null;

        if (!$e) {
            throw new NotFound('Reservation not found.');
        }

        $u = $this->user;

        if (!$u->isAdmin() && !($u->getId() && $e->get('createdById') === $u->getId()) && !$this->acl->checkEntityRead($e)) {
            throw new Forbidden();
        }

        $dd = $this->deptData($e);
        $out = [];

        foreach (array_keys(self::TLEG) as $k) {
            $rid = (string) ($dd['transport']['legs'][$k]['reqId'] ?? '');
            $q = $rid !== '' ? $this->entityManager->getEntityById('CTransportRequest', $rid) : null;

            if (!$q || $q->get('status') === 'CANCELLED') {
                continue;
            }

            $st = (string) $q->get('status');
            $tid = (string) $q->get('tripId');
            $trip = $tid !== '' ? $this->entityManager->getEntityById('CTransportTrip', $tid) : null;
            $asg = in_array($st, ['ASSIGNED', 'DONE'], true);
            $out[] = [
                'key' => $k, 'route' => str_replace(' - ', ' → ', (string) $q->get('route')), 'date' => (string) $q->get('travelDate'),
                'assigned' => $asg, 'transporter' => $asg && $trip ? strtoupper(trim((string) ($trip->get('vendorName') ?: ''))) : '',
            ];
        }

        return ['legs' => $out];
    }

    private function deptData(Entity $e): array
    {""")
else:
    print('bad kind'); sys.exit(1)
if kind == 'receipt': s += "\n/* HKTR421 */\n"
else: s += "\n// HKTR421\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
