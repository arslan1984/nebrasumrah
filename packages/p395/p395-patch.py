#!/usr/bin/env python3
# p395 (HKTL395): UR ON HOLD pop-up: "Time Limit" / "Note" bold, values bold, running countdown
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKTL395' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("<p style=\"margin:0 0 6px\"><b>Time limit :</b> ' + (function ()", "<p style=\"margin:0 0 6px;font-weight:700\"><b>Time Limit :</b> ' + (function ()")
rep("z(d.getHours()) + ':' + z(d.getMinutes()); })() + '</p>", "z(d.getHours()) + ':' + z(d.getMinutes()); })() + (b.tbaDeadline ? ' &nbsp;<span data-cd style=\"color:#b8862d;font-variant-numeric:tabular-nums\"></span>' : '') + '</p>")
rep("<p style=\"margin:0\"><b>Note:</b> Submit Passports &amp; Choose Package Hotels For UR Confirmation</p>", "<p style=\"margin:0;font-weight:700\"><b>Note :</b> Submit Passports &amp; Choose Package Hotels For UR Confirmation</p>")
rep("function ($o, close) { $o.find('[data-ok]').on('click', function () { close(); window.location.hash = '#CPackageBooking/res/st=hold'; }); }); /* HKGS315 */",
    "function ($o, close) { $o.find('[data-ok]').on('click', function () { close(); window.location.hash = '#CPackageBooking/res/st=hold'; }); /* HKTL395 */ var $cd = $o.find('[data-cd]'), end = b.tbaDeadline ? new Date(String(b.tbaDeadline).replace(' ', 'T') + 'Z').getTime() : 0, tk = function () { if (!$cd.length || !end) { return; } if (!$.contains(document.body, $cd[0])) { clearInterval(iv); return; } var ms = end - Date.now(); if (ms <= 0) { $cd.text('(TIME OVER)'); clearInterval(iv); return; } var t = Math.floor(ms / 1000), z = function (n) { return (n < 10 ? '0' : '') + n; }, dd = Math.floor(t / 86400); $cd.text('(' + (dd ? dd + 'd ' : '') + z(Math.floor(t % 86400 / 3600)) + ':' + z(Math.floor(t % 3600 / 60)) + ':' + z(t % 60) + ' LEFT)'); }, iv = setInterval(tk, 1000); tk(); }); /* HKGS315 */")
s += "\n/* HKTL395 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
