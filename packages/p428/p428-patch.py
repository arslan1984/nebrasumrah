#!/usr/bin/env python3
# p428 (HKTS428): the Transport section lists the same lines as the Travel Voucher (Airport Transfer, Ziarat, Makkah -> Madinah, Jeddah Airport ...)
# usage: p428-patch.py <receipt|ctl> <file>
import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKTS428' in s: print('already patched'); sys.exit(2)
def cut(a_start, a_end, new):
    global s
    i = s.find(a_start)
    if i < 0 or s.count(a_start) != 1: print('ANCHOR start %d: %s' % (s.count(a_start), a_start[:60])); sys.exit(1)
    j = s.find(a_end, i)
    if j < 0: print('ANCHOR end missing: ' + a_end[:60]); sys.exit(1)
    s = s[:i] + new + s[j:]
if kind == 'receipt':
    cut("var trs = '';", "var inc = hold ?",
"""var trs = '';
                if ((b.status === 'Confirmed' || ubDoc || vur) && !hold && legs.length && b.status !== 'Cancelled' && b.status !== 'Expired' && b.status !== 'Voided') { trs = '<div data-trw></div>'; } /* HKTS428: filled from the same lines the travel voucher shows */
                """)
    cut("if ($r.find('tr[data-tl]').length && b.id) {", "if (hold) { /* HKTH344",
"""if ($r.find('[data-trw]').length && b.id) { /* HKTS428 */
                Espo.Ajax.getRequest('CPackageBooking/action/transportView', {id: b.id}).then(function (tv) {
                    var rows = (tv.rows && tv.rows.length) ? tv.rows : (tv.legs || []).map(function (l) { return {date: l.date, type: 'BUS', service: l.key === 'arr' ? 'Airport Transfer' : (l.key === 'dep' ? 'Jeddah Airport' : 'Other'), route: l.route, transporter: l.assigned ? l.transporter : ''}; });
                    if (!rows.length) { return; }
                    $r.find('[data-trw]').replaceWith('<div class="fh">Transport</div><table class="trt"><tr><th>Date</th><th>Type</th><th>Service</th><th>Route</th><th>Transporter</th></tr>' + rows.map(function (x) { return '<tr><td>' + e(x.date ? self.fmtDay(x.date) : '') + '</td><td><b>' + e(x.type || 'BUS') + '</b></td><td>' + e(x.service || '') + '</td><td>' + e(x.route || '') + '</td><td>' + (x.transporter ? e(x.transporter) : '<b style="color:#b45309">PENDING</b>') + '</td></tr>'; }).join('') + '</table>');
                }, function (x) { if (x) { x.errorIsHandled = true; } });
            }
            """)
    s += "\n/* HKTS428 */\n"
elif kind == 'ctl':
    a = "        return ['legs' => $out];"
    if s.count(a) != 1: print('ANCHOR ctl %d' % s.count(a)); sys.exit(1)
    s = s.replace(a, r"""        $rows = [];

        try {
            $rows = \Espo\Custom\Classes\HotelKurki\UrTransport::rows($this->entityManager, $e); /* HKTS428 */
        } catch (\Throwable $x) {
            $rows = [];
        }

        $vend = ['arr' => '', 'dep' => ''];

        foreach ($out as $l) {
            if (isset($vend[$l['key']]) && $l['assigned']) {
                $vend[$l['key']] = (string) $l['transporter'];
            }
        }

        foreach ($rows as $i => $r) {
            if ($r['transporter'] === '') {
                if (preg_match('/^JEDDAH AIRPORT\s*-/i', $r['route'])) {
                    $rows[$i]['transporter'] = $vend['arr'];
                } elseif (preg_match('/-\s*JEDDAH AIRPORT$/i', $r['route'])) {
                    $rows[$i]['transporter'] = $vend['dep'];
                }
            }
        }

        return ['legs' => $out, 'rows' => $rows];""")
    s += "\n// HKTS428\n"
else:
    print('bad kind'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched')
