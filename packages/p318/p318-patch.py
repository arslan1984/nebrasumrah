#!/usr/bin/env python3
# p318 (HKGR318): held rates are marked everywhere. usage: p318-patch.py <reserve|confirm|receipt|list> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKGR318' in s:
    print('already patched'); sys.exit(2)
def rep(old, new, label):
    global s
    if s.count(old) != 1:
        print('ANCHOR %s found %d times' % (label, s.count(old))); sys.exit(1)
    s = s.replace(old, new)
if kind == 'reserve':
    # keep today's prices, and load the lock module before the screen is drawn
    rep("this.pr = P; this.avail = parseInt(pb.seats, 10) || 0; this.grPb = pb; fin();",
        "this.prToday = this.pr; this.pr = P; this.avail = parseInt(pb.seats, 10) || 0; this.grPb = pb; require(['custom:hk-grlock'], function (L) { this.GL = L; fin(); }.bind(this)); /* HKGR318 */", 'load')
    # each price: today's price under the held price
    rep("""+ '<div class="rv-p">' + (k[0] === 'Child' && self.kids.length ? self.kidPr(pk) : (pr ? pk(pr) + ' each' : '<em>no price for this room</em>')) + '</div></div>';""",
        """+ '<div class="rv-p">' + (k[0] === 'Child' && self.kids.length ? self.kidPr(pk) : (pr ? pk(pr) + ' each' : '<em>no price for this room</em>')) + (self.gr && self.prToday && !(k[0] === 'Child' && self.kids.length) && ((self.prToday[k[0]] || {})[self.room] || 0) && ((self.prToday[k[0]] || {})[self.room] || 0) !== pr ? '<br><small style="color:#64748b;font-weight:400">today ' + pk((self.prToday[k[0]] || {})[self.room]) + (((self.prToday[k[0]] || {})[self.room] || 0) > pr ? ' &middot; you save ' + pk(((self.prToday[k[0]] || {})[self.room]) - pr) + ' each' : '') + '</small>' : '') + '</div></div>'; /* HKGR318 */""", 'rows')
    # the lock strip replaces the plain banner; the saving against today goes under the total
    i = s.index("if (this.gr) { $r.find('h4').first().after('<div style=\"background:#fff4d6;")
    j = s.index("/* HKGS315 */", i)
    s = s[:i] + """if (this.gr && this.GL) { /* HKGR318 */
                $r.find('h4').first().after(this.GL.strip(this.gr.name, (this.grPb || {}).createdAt, (parseInt(this.avail, 10) || 0) + ' seats still held', (this.grPb || {}).tbaProofId || (this.grPb || {}).tbaPdf));
                $r.find('[data-grpdf]').on('click', function () { if (window.HKVIEWPDF) { window.HKVIEWPDF($(this).attr('data-grpdf'), 'Package held'); } });
                if (this.prToday) { var hp = this.pr, held = this.total(), tt; this.pr = this.prToday; tt = this.total(); this.pr = hp; if (tt > held) { $r.find('.tot').after('<div style="color:#166534;font-size:12px;font-weight:700;text-align:right">you save PKR ' + Math.round(tt - held).toLocaleString('en-US') + ' against today</div>'); } }
            } """ + s[j:]
elif kind == 'confirm':
    rep("            var $r = this.$el.find('.hk-bk').html(h);\n",
        "            var $r = this.$el.find('.hk-bk').html(h);\n            require(['custom:hk-grlock'], function (L) { L.mark($r, self.bk); }); /* HKGR318 */\n", 'mark')
elif kind == 'receipt':
    rep("            var $r = this.$el.find('.hk-rcw').html(tabs + card);\n",
        "            var $r = this.$el.find('.hk-rcw').html(tabs + card);\n            require(['custom:hk-grlock'], function (L) { L.mark($r, b, {before: '.hk-rc', footer: st === 'final'}); }); /* HKGR318 */\n", 'mark')
elif kind == 'list':
    rep("""tag = isG ? '<span class="gtag"><i class="fas fa-users"></i>GROUP</span>' : '',""",
        """tag = isG ? '<span class="gtag"><i class="fas fa-users"></i>GROUP</span>' + (!b.tba ? '<span class="gtag" style="background:#0b2a5b;color:#f3d98b" title="Booked at the rates locked on the hold day">&#128274; HELD RATES</span>' : '') : '', /* HKGR318 */""", 'tag')
s += "\n/* HKGR318 */\n"
open(path, 'w', encoding='utf-8').write(s)
print('patched', kind)
