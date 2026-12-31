#!/usr/bin/env python3
# p454 (HKQG454): Quint pop-up also for booking from a group hold, and also when Family is picked from the Sharing type dropdown.
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKQG454' in s: print('already patched'); sys.exit(2)
if 'HKQB453' not in s: print('p453 not installed'); sys.exit(1)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("quintAsk: function () { return !this.tba && !this.gr && this.room === 'Sharing'", "quintAsk: function () { if (this.quintBeds() !== 5) { this.quintFor = 0; } /* HKQG454 */ return !this.tba && this.room === 'Sharing'")
rep("$r.find('[data-share]').on('change', function () { self.share = String($(this).val() || ''); self.mk(); self.draw(); });", "$r.find('[data-share]').on('change', function () { self.share = String($(this).val() || ''); self.mk(); self.draw(); if (self.quintAsk()) { setTimeout(function () { self.askQuint(); }, 150); } /* HKQG454 */ });")
open(p, 'w', encoding='utf-8').write(s); print('patched')
