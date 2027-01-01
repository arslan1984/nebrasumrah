#!/usr/bin/env python3
# p458 (HKPN458): the UR / UB document info box gets a "PNR" row. It stays empty until the back office has confirmed the booking for travelling (final); then the PNR the flight department saved shows.
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKPN458' in s: print('already patched'); sys.exit(2)
a = "'<div><span>Agent Name</span>' + up(self.agent.name || b.agentName || '') + '</div></div>';"
if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a)); sys.exit(1)
b = "'<div><span>Agent Name</span>' + up(self.agent.name || b.agentName || '') + '</div>' + (function () { /* HKPN458 */ var fin = b.stage === 'TV' || b.flowStatus === 'Confirmed for Travel', pn = ''; if (fin) { try { pn = (((JSON.parse(b.deptData || '{}') || {}).flight) || {}).pnr || ''; } catch (x) { pn = ''; } } return '<div><span>PNR</span>' + (pn ? up(pn) : em(150)) + '</div>'; })() + '</div>';"
s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('patched')
