#!/usr/bin/env python3
# p478 (HKUT478): UV: check-in / check-out laid out like the flight departure / arrival (same columns, gold bar, full date);
# the four section headings print as solid gold bars; the transporter of an approved UV is Nebras Al Fawz by default
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKUT478' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'receipt':
    rep("var sh = function (t) { return t ? ('0' + t.getUTCDate()).slice(-2) + ' ' + MON[t.getUTCMonth()] : ''; };",
        "var sh = function (t) { return t ? ('0' + t.getUTCDate()).slice(-2) + ' ' + MON[t.getUTCMonth()] : ''; };\n                var fdt = function (t) { return t ? ('0' + t.getUTCDate()).slice(-2) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][t.getUTCMonth()] + ' ' + t.getUTCFullYear() : ''; }; /* HKUT478 */")
    rep("hrs += '<div class=\"hr2\"><span class=\"ct\">' + h[0] + '</span><span class=\"hn\">' + up(h[1]) + (/SIMILAR/i.test(String(h[1])) ? '' : ' / SIMILAR') + '</span><span class=\"hd2\"><i class=\"dl\">Check-in</i>' + (a ? sh(a) : '') + '</span><span class=\"hd2\"><i class=\"dl\">Check-out</i>' + (a ? sh(z) : '') + '</span><span class=\"nts\">' + n + ' nights</span></div>';",
        "hrs += '<div class=\"fr2 hr3\"><span class=\"dd\"><span class=\"hc\">' + h[0] + '</span><span class=\"hn3\">' + up(h[1]) + (/SIMILAR/i.test(String(h[1])) ? '' : ' / SIMILAR') + '</span></span><span class=\"fn\"><span class=\"nts\">' + n + ' nights</span></span><span class=\"fdp\"><span class=\"fdl\">CHECK-IN</span><span class=\"fdv\">' + (a ? fdt(a) : '') + '</span></span><span class=\"fdp\"><span class=\"fdl\">CHECK-OUT</span><span class=\"fdv\">' + (a ? fdt(z) : '') + '</span></span></div>';")
    rep("hdt = function (d) { var q = String(d || '').split('-'); return q.length < 3 ? '' : q[2] + ' ' + MN[+q[1] - 1]; };",
        "hdt = function (d) { var q = String(d || '').split('-'); return q.length < 3 ? '' : q[2] + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+q[1] - 1] + ' ' + q[0]; }; /* HKUT478 */")
    rep("return '<div class=\"hr2\"><span class=\"ct\">' + e(h.city) + '</span><span class=\"hn\">' + e(String(h.name).toUpperCase()) + (/SIMILAR/i.test(String(h.name)) ? '' : ' / SIMILAR') + '</span><span class=\"hd2\"><i class=\"dl\">Check-in</i>' + hdt(h.from) + '</span><span class=\"hd2\"><i class=\"dl\">Check-out</i>' + hdt(h.to) + '</span><span class=\"nts\">' + h.nights + ' nights</span></div>'; ",
        "return '<div class=\"fr2 hr3\"><span class=\"dd\"><span class=\"hc\">' + e(h.city) + '</span><span class=\"hn3\">' + e(String(h.name).toUpperCase()) + (/SIMILAR/i.test(String(h.name)) ? '' : ' / SIMILAR') + '</span></span><span class=\"fn\"><span class=\"nts\">' + h.nights + ' nights</span></span><span class=\"fdp\"><span class=\"fdl\">CHECK-IN</span><span class=\"fdv\">' + hdt(h.from) + '</span></span><span class=\"fdp\"><span class=\"fdl\">CHECK-OUT</span><span class=\"fdv\">' + hdt(h.to) + '</span></span></div>'; ")
    rep("(x.transporter ? e(x.transporter) : '<b style=\"color:#b45309\">PENDING</b>')",
        "(x.transporter ? e(x.transporter) : (b.stage === 'TV' ? '<b style=\"color:#0b2a5b\">NEBRAS AL FAWZ</b>' : '<b style=\"color:#b45309\">PENDING</b>')) /* HKUT478: an approved UV shows Nebras Al Fawz */")
    rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
        "                '.hk-rc .fr2.hr3 .dd{display:flex;flex-direction:column;gap:2px;flex:0 0 198px;min-width:0}.hk-rc .hr3 .hc{font-size:11px;letter-spacing:.4px;color:#7b86a0;text-transform:uppercase}.hk-rc .hr3 .hn3{font-size:13px;font-weight:700;color:#0b2a5b}' + /* HKUT478 */\n"
        "                '@media print{.hk-rc.tvd .fh:not(.pki){background:#e6bf5a!important;box-shadow:inset 0 0 0 1000px #e6bf5a;color:#0b2a5b!important;font-weight:800;border-radius:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}.hk-rc.tvd .hr3 .fdp{border-left:0;padding-left:0}}' +\n"
        "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
elif mode == 'php':
    rep(". $e($t->get('supplierName')) . '</td></tr>';", ". $e($t->get('supplierName') ?: ($uvNo !== '' ? 'NEBRAS AL FAWZ' : '')) . '</td></tr>'; /* HKUT478 */")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
