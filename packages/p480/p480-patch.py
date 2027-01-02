#!/usr/bin/env python3
# p480 (HKUP480): printing an approved / created UV: watermark centred on the page (Nebras logo with APPROVED over it, no box), no outer border,
# no borders on the Package Includes chips, and the section headings highlighted behind the name only (not the whole line)
import sys
mode, p = sys.argv[1], sys.argv[2]; s = open(p, encoding='utf-8').read()
if 'HKUP480' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
if mode == 'receipt':
    rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
        "                '@media print{.hk-rc.tvd{position:relative!important;border:0!important}.hk-rc.tvd .bd{position:static!important}.hk-rc.tvd .hk-wm .wt{border:0;padding:0;font-size:64px}.hk-rc.tvd .hk-wm .wl{width:50%;max-width:420px;opacity:.08}.hk-rc.tvd .cps span{border:0;background:none;padding:3px 12px 3px 0}.hk-rc.tvd .fh:not(.pki){display:table;width:auto;padding:4px 16px;border-radius:4px;margin-bottom:6px}.hk-rc.tvd .fh .fal{left:100%;transform:translate(16px,-50%)}}' + /* HKUP480 */\n"
        "                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
else: print('bad'); sys.exit(1)
open(p, 'w', encoding='utf-8').write(s); print('patched ' + mode)
