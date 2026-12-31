#!/usr/bin/env python3
# p429 (HKHS429): Hotels on the UR/UB document in three sectors (Makkah, Madinah, Makkah) like the travel voucher
# usage: p429-patch.py <receipt|ctl> <file>   (needs p428 first)
import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKHS429' in s: print('already patched'); sys.exit(2)
if 'HKTS428' not in s: print('p428 is not installed'); sys.exit(1)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'receipt':
    rep("var cur = 0, d0 = legs.length", "hrs = '<div data-hw>'; var cur = 0, d0 = legs.length")
    rep("""'</span><span class="nts">' + n + ' nights</span></div>';
                    });
                }""", """'</span><span class="nts">' + n + ' nights</span></div>';
                    });
                    hrs += '</div>'; /* HKHS429 */
                }""")
    rep("if ($r.find('[data-trw]').length && b.id) { /* HKTS428 */", "if ($r.find('[data-trw],[data-hw]').length && b.id) { /* HKTS428 */")
    rep("                    var rows = (tv.rows && tv.rows.length)", """                    if (tv.hotels && tv.hotels.length && $r.find('[data-hw]').length) { /* HKHS429 */
                        var MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], hdt = function (d) { var q = String(d || '').split('-'); return q.length < 3 ? '' : q[2] + ' ' + MN[+q[1] - 1]; };
                        $r.find('[data-hw]').html(tv.hotels.map(function (h) { return '<div class="hr2"><span class="ct">' + e(h.city) + '</span><span class="hn">' + e(String(h.name).toUpperCase()) + (/SIMILAR/i.test(String(h.name)) ? '' : ' / SIMILAR') + '</span><span class="hd2">' + hdt(h.from) + ' - ' + hdt(h.to) + '</span><span class="nts">' + h.nights + ' nights</span></div>'; }).join(''));
                    }
                    var rows = (tv.rows && tv.rows.length)""")
    rep("                    if (!rows.length) { return; }\n                    $r.find('[data-trw]')", "                    if (!rows.length || !$r.find('[data-trw]').length) { return; }\n                    $r.find('[data-trw]')")
    s += "\n/* HKHS429 */\n"
elif kind == 'ctl':
    rep("return ['legs' => $out, 'rows' => $rows];", """$hot = [];

        try {
            $hot = \\Espo\\Custom\\Classes\\HotelKurki\\UrTransport::hotels($this->entityManager, $e); /* HKHS429 */
        } catch (\\Throwable $x) {
            $hot = [];
        }

        return ['legs' => $out, 'rows' => $rows, 'hotels' => $hot];""")
    s += "\n// HKHS429\n"
else: print('bad kind'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched')
