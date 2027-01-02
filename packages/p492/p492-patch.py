#!/usr/bin/env python3
# p492 (HKNF492): flights and hotels rows use the same font and size as the Passengers and Transport tables (Segoe UI 13 px; header rows 12 px),
# on screen, in print and in the PDF (cancels the bigger print text of p489)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKNF492' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:90])); sys.exit(1)
    s = s.replace(a, b)
F = '"Segoe UI",Inter,system-ui,-apple-system,Arial,sans-serif'
def block(pre):
    return (pre + 'div.fr2,' + pre + '.fhd{font-family:' + F + '!important}'
            + pre + 'div.fr2 .fdv,' + pre + 'div.fr2 .fn{font-size:13px!important;font-weight:400!important;color:#1f2937!important}'
            + pre + 'div.fr2 b.fc1,' + pre + 'div.fr2 b.fc2,' + pre + 'div.fr2.hr3 .hn3,' + pre + 'div.fr2.hr3 .hc{font-size:13px!important;font-weight:700!important}'
            + pre + '.fhd{font-size:12px!important;font-weight:600!important}' + pre + 'div.fr2.hr3 .nts{font-size:12px!important}')
css = block('.hk-rc ') + '@media print{' + block('.hk-rc.tvd ') + '}'
rep("                '@page{size:A4;margin:8mm}' + /* HKA4472 */",
    "                '" + css + "' + /* HKNF492 */\n                '@page{size:A4;margin:8mm}' + /* HKA4472 */")
open(p, 'w', encoding='utf-8').write(s); print('patched')
