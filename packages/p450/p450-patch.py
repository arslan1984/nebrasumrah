#!/usr/bin/env python3
# p450 (HKNX450): the next action of each row gets the running light: Confirm Reservation (green) on Reservations; View on Bookings that wait for the viewer (pending for staff, awaiting corrections for agents)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKNX450' in s: print('already patched'); sys.exit(2)
if 'HKTB439' in s: pass
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("z-index:-1;pointer-events:none;background:#fff3cf}@keyframes hkrlc", "z-index:-1;pointer-events:none;background:var(--rlb,#fff3cf)}.hk-rb .ib.rl[data-a=conf]{--rlb:#1f8f4e}.hk-rb .ib.rl[data-vw]{--rlb:#0b2a5b}@keyframes hkrlc")
rep("ab('conf', 'Confirm Reservation', '', 'fa-check-circle')", "ab('conf', 'Confirm Reservation', 'rl', 'fa-check-circle')")
rep("""var vb = '<button type="button" class="ib" data-vw title="View">""", """var vb = '<button type="button" class="ib' + (k === 'bk' && (function () { var u = me.getUser && me.getUser(), pp = !!(u && u.isPortal && u.isPortal()); return (c === 'pending' && !pp) || (c === 'rejected' && pp); })() ? ' rl' : '') + '" data-vw title="View">""")
s += "\n/* HKNX450 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
