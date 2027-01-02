#!/usr/bin/env python3
# p493 (HKPR493): flight number centred between sector and Departure; print / PDF made more compact so the page is shrunk less (text stays readable);
# the APPROVED / NOT FOR TRAVELLING stamp no longer lies over the voucher details: it sits in the empty right side of the Package Includes row
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPR493' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
rep("inc.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>'",
    "inc.map(function (x) { return '<span>' + x + '</span>'; }).join('') + (wmTxt ? '<span class=\"stp' + (wmTxt === 'APPROVED' ? ' ap' : '') + '\">' + wmTxt + '</span>' : '') /* HKPR493 */ + '</div>'")
css = (".hk-rc div.fr2 .fn{margin-left:0;text-align:center}.hk-rc .cps .stp{display:none}"
       "@media print{.hk-rc.tvd .bd{padding:12px 22px 14px!important}.hk-rc.tvd .hd{padding-bottom:26px}.hk-rc.tvd .info{padding:8px 14px}.hk-rc.tvd td{padding:4px 10px}.hk-rc.tvd th{padding:5px 10px}"
       ".hk-rc.tvd div.fr2{padding:6px 14px}.hk-rc.tvd .fhd{padding:4px 14px}.hk-rc.tvd .fh:not(.pki){margin-top:8px;padding:4px 14px;font-size:15px}.hk-rc.tvd .fh:not(.pki) .fal img{height:26px}"
       ".hk-rc.tvd .ih{font-size:11px;padding:0}.hk-rc.tvd .ih *{font-size:11px;line-height:1.3;padding-top:2px;padding-bottom:2px}.hk-rc.tvd .ft{font-size:10px;padding:4px 0}"
       ".hk-rc.tvd .hk-wm .wt{display:none!important}.hk-rc.tvd .hk-wm .wl{opacity:.06}.hk-rc.tvd .cps{position:relative;min-height:34px;align-items:center}"
       ".hk-rc.tvd .cps .stp{display:inline-block;position:absolute;right:8px;top:50%;transform:translateY(-50%) rotate(-5deg);border:3px solid #b8862d;color:#b8862d;font:800 18px Arial,Helvetica,sans-serif;letter-spacing:2px;padding:2px 14px;border-radius:8px;white-space:nowrap;background:none}"
       ".hk-rc.tvd .cps .stp.ap{border-color:#1b7a3a;color:#1b7a3a}}")
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '" + css + "' + /* HKPR493 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
