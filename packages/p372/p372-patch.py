#!/usr/bin/env python3
# p372 (HKPN372): the PNR shows on the reservation / booking document (also at the time of the hold). usage: p372-patch.py <receipt6.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKPN372' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
ROW = "(g.pnr ? '<div><span>PNR</span><b style=\"color:#f3d98b;letter-spacing:1px\">' + e(String(g.pnr).toUpperCase()) + '</b></div>' : '')"
rep("var info = '<div class=\"info\"><div><span>Sector</span>'", "var info = '<div class=\"info\">' + " + ROW + " + '<div><span>Sector</span>'")
rep("'<div class=\"info\">' + (nts && !hold", "'<div class=\"info\">' + " + ROW + " + (nts && !hold")
open(path, 'w', encoding='utf-8').write(s + '\n// HKPN372\n')
print('patched')
