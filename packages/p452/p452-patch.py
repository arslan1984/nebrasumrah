#!/usr/bin/env python3
# p452 (HKQR452): Family sharing with 5 passengers who take a bed: ask "Do you need a separate Quint room?", only when the package has a Quint price (both its Makkah and Madinah hotels have a Quint room)
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKQR452' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR %d: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("self.share = String($(this).data('v')); close(); self.mk(); self.draw();", "self.share = String($(this).data('v')); close(); self.mk(); self.draw(); if (self.quintAsk()) { setTimeout(function () { self.askQuint(); }, 150); } /* HKQR452 */")
rep("if (!this.tba && this.room === 'Sharing' && !this.share) { this.askShare(); return; }", "if (!this.tba && this.room === 'Sharing' && !this.share) { this.askShare(); return; }\n            if (this.quintAsk()) { this.askQuint(); return; } /* HKQR452 */")
rep("        /* HKTBA279: the seats come from the pop-up", """        /* HKQR452: five passengers in a family room: offer a separate Quint room when the package has one */
        quintBeds: function () { return (this.pax || []).filter(function (x) { return x.type !== 'Infant' && !(x.type === 'Child' && x.childBed === 'Without'); }).length; },
        quintAsk: function () { return !this.tba && !this.gr && this.room === 'Sharing' && this.share === 'Family' && this.quintBeds() === 5 && !!((this.pr || {}).Adult || {}).Quint && this.quintFor !== 5; },
        askQuint: function () {
            var self = this; this.quintFor = 5;
            X.modal('<h3>Quint Room</h3><p>Do you need a separate Quint room for these 5 passengers?</p><div class="hkp-act"><button class="hkp-g" data-n>No, Sharing</button><button class="hkp-b" data-y>Yes, Quint Room</button></div>', function ($o, close) {
                $o.find('[data-n]').on('click', function () { close(); });
                $o.find('[data-y]').on('click', function () { close(); self.room = 'Quint'; self.share = ''; self.mk(); self.draw(); });
            });
        },

        /* HKTBA279: the seats come from the pop-up""")
open(p, 'w', encoding='utf-8').write(s); print('patched')
