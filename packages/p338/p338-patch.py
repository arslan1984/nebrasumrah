#!/usr/bin/env python3
# p338 (HKHO338): wider, easier to read hotel pop-up. usage: p338-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKHO338' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("padding:6px 10px;font-size:11px;letter-spacing:.8px", "padding:10px 14px;font-size:12px;letter-spacing:.8px;white-space:nowrap")
rep("padding:6px 10px;border-bottom", "padding:10px 14px;vertical-align:middle;border-bottom")
rep("padding:4px 10px;font-weight:700", "padding:7px 16px;font-size:15px;white-space:nowrap;font-weight:700")
rep("border-collapse:collapse;font-size:13px", "border-collapse:collapse;font-size:14.5px;line-height:1.4")
rep("max-height:55vh", "max-height:62vh")
rep("            $o.find('[data-c]').on('click', function () { close(); });", "            $o.find('.hkp-box').css({maxWidth: '1180px', width: '96vw', padding: '24px 30px'}); /* HKHO338 */\n            $o.find('[data-c]').on('click', function () { close(); });")
open(path, 'w', encoding='utf-8').write(s + '\n// HKHO338\n')
print('patched')
