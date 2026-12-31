#!/usr/bin/env python3
# p424 (HKFT424): flight rows on the UR / UB document: flight number, then departure and arrival each with a short date and the time
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKFT424' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("'</span><span>' + e(l.flightCode || '') + ' ' + e(l.flightNo || '') + ' &bull; ' + e(l.depTime || '') + ' - ' + e(l.arrTime || '') + '</span><span class=\"al2\">'",
    "'</span><span class=\"fn\">' + e(l.flightCode || '') + ' ' + e(l.flightNo || '') + '</span>' + (function () { var d1 = dAdd(l.depDate, 0), d2 = l.arrDate ? dAdd(l.arrDate, 0) : (d1 && l.arrTime && l.depTime && String(l.arrTime) < String(l.depTime) ? dAdd(l.depDate, 1) : d1); /* HKFT424 */ return '<span class=\"ft\"><small>DEP</small> ' + e(sh(d1)) + ' &bull; ' + e(l.depTime || '') + '</span><span class=\"ft\"><small>ARR</small> ' + e(sh(d2)) + ' &bull; ' + e(l.arrTime || '') + '</span>'; }()) + '<span class=\"al2\">'")
rep(".hk-rc .fr2 .al2{flex:0 0 90px;text-align:right}", ".hk-rc .fr2 .al2{flex:0 0 90px;text-align:right}.hk-rc .fr2 .fn{flex:0 0 74px;font-weight:600}.hk-rc .fr2 .ft{flex:0 0 122px;white-space:nowrap}.hk-rc .fr2 .ft small{color:#7b86a0;font-size:10px;font-weight:700;letter-spacing:.4px}")
open(p, 'w', encoding='utf-8').write(s); print('patched')
