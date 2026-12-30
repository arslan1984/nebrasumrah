#!/usr/bin/env python3
# p396 (HKGD396): Group Reservation pop-up in the same format as the "Please confirm" dialog
import sys, re
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKGD396' in s: print('already patched'); sys.exit(2)
i = s.find("$gc = $('<div id=\"hk-tba-card\"")
j = s.find("</div></div>');", i)
if i < 0 or j < 0 or s.count("$gc = $('<div id=\"hk-tba-card\"") != 1: print('ANCHOR not found'); sys.exit(1)
j += len("</div></div>');")
new = ("$gc = $('<div id=\"hk-tba-card\" style=\"position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1050;width:min(480px,92vw);box-sizing:border-box;background:#fff;border:2px solid #d9b25f;border-radius:14px;overflow:hidden;box-shadow:0 20px 60px rgba(8,34,68,.4)\">"
"<div style=\"background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;padding:13px 20px;font-weight:700;font-size:16px;letter-spacing:.3px;border-bottom:4px solid #d9b25f;text-align:center\">Group Reservation</div>"
"<div style=\"padding:20px 26px 6px;text-align:center;color:#0b2a5b;font-size:14.5px;font-weight:600;line-height:1.5\">Choose the Flights and Reserve # of Seats</div>"
"<div style=\"display:flex;justify-content:center;gap:12px;padding:14px 24px 22px\">"
"<button type=\"button\" data-gc style=\"min-width:130px;height:42px;border-radius:21px;background:#fff;border:1.5px solid #c9a646;color:#0b2a5b;font-weight:800;cursor:pointer\">Cancel</button>"
"<button type=\"button\" data-go style=\"min-width:130px;height:42px;border-radius:21px;background:linear-gradient(135deg,#f6dc8c,#d9a93f);border:0;color:#3a2600;font-weight:800;cursor:pointer;box-shadow:0 4px 14px rgba(217,169,63,.45)\">OK</button>"
"</div></div>');")
s = s[:i] + new + s[j:] + "\n/* HKGD396 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
